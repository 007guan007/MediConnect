/**
 * 医生端 API：健康管理相关（对接 MySQL）
 */
const express = require('express');
const { requireAuth, requireDoctor } = require('../middleware/auth');
const consultationRouter = require('./consultation');
const healthRouter = require('./health');
const { query, execute } = require('../db');

const router = express.Router();
const getPatientIdsByDoctor = consultationRouter.getPatientIdsByDoctor;
const getRecords = healthRouter.getRecords;
const getProfile = healthRouter.getProfile;

async function getPatientInfo(patientId) {
  const rows = await query('SELECT id, name, phone, gender, age FROM patients WHERE id = ?', [patientId]);
  const row = rows[0];
  if (!row) return { id: patientId, name: `患者${patientId}`, phone: null, gender: null, age: null };
  return {
    id: row.id,
    name: row.name || `患者${patientId}`,
    phone: row.phone || null,
    gender: row.gender || null,
    age: row.age != null ? row.age : null
  };
}

async function getPatientIdsFromDoctorPatients(doctorId) {
  try {
    const rows = await query(
      'SELECT patient_id, source FROM doctor_patients WHERE doctor_id = ?',
      [doctorId]
    );
    return rows;
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') return [];
    throw err;
  }
}

async function getAllPatientIdsForDoctor(doctorId) {
  const fromConsultations = await getPatientIdsByDoctor(doctorId);
  const fromDoctorPatients = await getPatientIdsFromDoctorPatients(doctorId);
  const manualIds = fromDoctorPatients.filter((r) => r.source === 'manual').map((r) => r.patient_id);
  const consultationIds = new Set(fromConsultations);
  manualIds.forEach((id) => consultationIds.add(id));
  return Array.from(consultationIds);
}

async function getPatientSource(doctorId, patientId) {
  const rows = await getPatientIdsFromDoctorPatients(doctorId);
  const manual = rows.find((r) => r.patient_id === patientId && r.source === 'manual');
  if (manual) return 'manual';
  return 'consultation';
}

async function isAuthorizedDoctorForPatient(doctorId, patientId) {
  const ids = await getAllPatientIdsForDoctor(doctorId);
  return ids.includes(patientId);
}

/** 当前登录医生信息（姓名、账号、科室、性别等），用于前端展示；账号在 doctors 表，资质在 doctor_profiles 表 */
router.get('/doctor/me', requireAuth, requireDoctor, async (req, res) => {
  const userId = req.user.id;
  try {
    const doctorRows = await query(
      'SELECT id, username, name, phone, email, avatar_url, gender, age FROM doctors WHERE id = ?',
      [userId]
    );
    const doctor = doctorRows[0];
    if (!doctor) return res.status(404).json({ message: '用户不存在' });
    const profileRows = await query(
      'SELECT department, title, hospital, intro FROM doctor_profiles WHERE user_id = ?',
      [userId]
    );
    const profile = profileRows[0] || {};
    return res.json({
      id: doctor.id,
      username: doctor.username,
      name: doctor.name || doctor.username,
      phone: doctor.phone || null,
      email: doctor.email || null,
      avatar_url: doctor.avatar_url || null,
      gender: doctor.gender || null,
      age: doctor.age != null ? doctor.age : null,
      department: profile.department || null,
      title: profile.title || null,
      hospital: profile.hospital || null,
      intro: profile.intro || null
    });
  } catch (err) {
    console.error('doctor me err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 更新当前医生信息（昵称、电话、邮箱、性别、密码、所属科室） */
router.patch('/doctor/me', requireAuth, requireDoctor, async (req, res) => {
  const userId = req.user.id;
  const { name, phone, email, avatar_url, gender, age, department, intro, current_password, new_password } = req.body;
  try {
    const doctorRows = await query('SELECT id, password FROM doctors WHERE id = ?', [userId]);
    if (!doctorRows.length) return res.status(404).json({ message: '用户不存在' });
    const current = doctorRows[0];

    if (new_password != null && String(new_password).trim() !== '') {
      if (!current_password || current.password !== String(current_password)) {
        return res.status(400).json({ message: '当前密码错误' });
      }
      if (String(new_password).length < 6) {
        return res.status(400).json({ message: '新密码至少 6 位' });
      }
    }

    const updates = [];
    const params = [];
    if (name !== undefined) {
      updates.push('name = ?');
      params.push(String(name).trim());
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      params.push(String(phone).trim());
    }
    if (email !== undefined) {
      updates.push('email = ?');
      params.push(email === null || email === '' ? null : String(email).trim());
    }
    if (gender !== undefined) {
      updates.push('gender = ?');
      params.push(gender === null || gender === '' ? null : String(gender).trim());
    }
    if (avatar_url !== undefined) {
      updates.push('avatar_url = ?');
      params.push(avatar_url === null || avatar_url === '' ? null : String(avatar_url).trim());
    }
    if (age !== undefined) {
      const ageNum = age === null || age === '' ? null : parseInt(age, 10);
      if (ageNum !== null && (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 150)) {
        return res.status(400).json({ message: '年龄须为 0-150 之间的整数' });
      }
      updates.push('age = ?');
      params.push(ageNum);
    }
    if (new_password != null && String(new_password).trim() !== '') {
      updates.push('password = ?');
      params.push(String(new_password));
    }
    if (updates.length > 0) {
      params.push(userId);
      await execute(`UPDATE doctors SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    if (department !== undefined) {
      const profileRows = await query('SELECT id FROM doctor_profiles WHERE user_id = ?', [userId]);
      const deptVal = department === null || department === '' ? null : String(department).trim();
      if (profileRows.length > 0) {
        await execute('UPDATE doctor_profiles SET department = ? WHERE user_id = ?', [deptVal, userId]);
      } else {
        await execute(
          'INSERT INTO doctor_profiles (user_id, department, status) VALUES (?, ?, ?)',
          [userId, deptVal, 'pending']
        );
      }
    }

    if (intro !== undefined) {
      const profileRows = await query('SELECT id FROM doctor_profiles WHERE user_id = ?', [userId]);
      const introVal = intro === null || intro === '' ? null : String(intro).trim().slice(0, 2000);
      if (profileRows.length > 0) {
        await execute('UPDATE doctor_profiles SET intro = ? WHERE user_id = ?', [introVal, userId]);
      } else {
        await execute(
          'INSERT INTO doctor_profiles (user_id, department, intro, status) VALUES (?, ?, ?, ?)',
          [userId, null, introVal, 'pending']
        );
      }
    }

    const docRows = await query(
      'SELECT id, username, name, phone, email, avatar_url, gender, age FROM doctors WHERE id = ?',
      [userId]
    );
    const profRows = await query(
      'SELECT department, title, hospital, intro FROM doctor_profiles WHERE user_id = ?',
      [userId]
    );
    const doc = docRows[0];
    const prof = profRows[0] || {};
    return res.json({
      message: '更新成功',
      user: {
        id: doc.id,
        username: doc.username,
        name: doc.name || doc.username,
        phone: doc.phone || null,
        email: doc.email || null,
        avatar_url: doc.avatar_url || null,
        gender: doc.gender || null,
        age: doc.age != null ? doc.age : null,
        department: prof.department || null,
        title: prof.title || null,
        hospital: prof.hospital || null,
        intro: prof.intro || null
      }
    });
  } catch (err) {
    console.error('patch doctor me err', err);
    return res.status(500).json({ message: '更新失败' });
  }
});

router.get('/doctor/patients', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const { keyword, source } = req.query;
  try {
    const patientIds = await getAllPatientIdsForDoctor(doctorId);
    const fromDoctorPatients = await getPatientIdsFromDoctorPatients(doctorId);
    const manualSet = new Set(
      fromDoctorPatients.filter((r) => r.source === 'manual').map((r) => r.patient_id)
    );
    const list = [];
    for (const id of patientIds) {
      const patientSource = manualSet.has(id) ? 'manual' : 'consultation';
      if (source && patientSource !== source) continue;
      const info = await getPatientInfo(id);
      if (keyword) {
        const kw = String(keyword).trim().toLowerCase();
        if (kw && !(info.name || '').toLowerCase().includes(kw) && !(info.phone || '').includes(kw)) continue;
      }
      list.push({ id: info.id, ...info, source: patientSource });
    }
    list.sort((a, b) => (b.id - a.id));
    return res.json(list);
  } catch (err) {
    console.error('doctor patients list err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/doctor/patients/:patientId', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const patientId = parseInt(req.params.patientId, 10);
  if (Number.isNaN(patientId)) return res.status(400).json({ message: '无效患者 ID' });
  try {
    const ok = await isAuthorizedDoctorForPatient(doctorId, patientId);
    if (!ok) return res.status(403).json({ message: '仅可查看已关联患者' });
    const info = await getPatientInfo(patientId);
    const profile = await getProfile(patientId);
    const records = await getRecords(patientId);
    const latest = records.length > 0 ? records[0] : null;
    const patientSource = await getPatientSource(doctorId, patientId);
    return res.json({
      ...info,
      source: patientSource,
      height: profile.height,
      medical_history: profile.medical_history || '',
      weight: latest?.weight ?? profile.weight
    });
  } catch (err) {
    console.error('doctor patient detail err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.post('/doctor/patients', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const { phone } = req.body;
  const phoneStr = phone != null ? String(phone).trim() : '';
  if (!phoneStr) return res.status(400).json({ message: '请输入患者手机号' });
  try {
    const rows = await query('SELECT id, name, phone FROM patients WHERE phone = ?', [phoneStr]);
    const patient = rows[0];
    if (!patient) return res.status(404).json({ message: '未找到该手机号对应的患者，请患者先注册账号' });
    const patientId = patient.id;
    const existing = await query(
      'SELECT id FROM doctor_patients WHERE doctor_id = ? AND patient_id = ?',
      [doctorId, patientId]
    );
    if (existing.length > 0) return res.status(400).json({ message: '该患者已关联' });
    const consultationCheck = await getPatientIdsByDoctor(doctorId);
    if (consultationCheck.includes(patientId)) {
      return res.status(400).json({ message: '该患者已通过问诊关联' });
    }
    await execute(
      'INSERT INTO doctor_patients (doctor_id, patient_id, source) VALUES (?, ?, ?)',
      [doctorId, patientId, 'manual']
    );
    const info = await getPatientInfo(patientId);
    return res.status(201).json({ message: '已添加', patient: { ...info, source: 'manual' } });
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: '请先执行 doctor_patients_migration.sql 迁移' });
    }
    console.error('doctor add patient err', err);
    return res.status(500).json({ message: '添加失败' });
  }
});

router.delete('/doctor/patients/:patientId', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const patientId = parseInt(req.params.patientId, 10);
  if (Number.isNaN(patientId)) return res.status(400).json({ message: '无效患者 ID' });
  try {
    const rows = await query(
      'SELECT id FROM doctor_patients WHERE doctor_id = ? AND patient_id = ? AND source = ?',
      [doctorId, patientId, 'manual']
    );
    if (rows.length === 0) {
      return res.status(400).json({ message: '仅可移除手动添加的患者，问诊患者无法移除' });
    }
    await execute('DELETE FROM doctor_patients WHERE doctor_id = ? AND patient_id = ? AND source = ?', [
      doctorId,
      patientId,
      'manual'
    ]);
    return res.json({ message: '已移除' });
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: '请先执行 doctor_patients_migration.sql 迁移' });
    }
    console.error('doctor remove patient err', err);
    return res.status(500).json({ message: '移除失败' });
  }
});

router.get('/doctor/patients/:patientId/consultations', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const patientId = parseInt(req.params.patientId, 10);
  if (Number.isNaN(patientId)) return res.status(400).json({ message: '无效患者 ID' });
  try {
    const ok = await isAuthorizedDoctorForPatient(doctorId, patientId);
    if (!ok) return res.status(403).json({ message: '仅可查看已关联患者' });
    const rows = await query(
      `SELECT id, order_no, consultation_type, main_symptom, status, diagnosis, has_prescription, created_at, ended_at
       FROM consultations WHERE doctor_id = ? AND patient_id = ? ORDER BY created_at DESC`,
      [doctorId, patientId]
    );
    const list = rows.map((r) => ({
      id: r.id,
      order_no: r.order_no,
      consultation_type: r.consultation_type || 'ordinary',
      main_symptom: r.main_symptom || '',
      status: r.status,
      diagnosis: r.diagnosis || '',
      has_prescription: !!r.has_prescription,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : null,
      ended_at: r.ended_at ? new Date(r.ended_at).toISOString() : null
    }));
    return res.json(list);
  } catch (err) {
    console.error('doctor patient consultations err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/doctor/patients/:patientId/prescriptions', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const patientId = parseInt(req.params.patientId, 10);
  if (Number.isNaN(patientId)) return res.status(400).json({ message: '无效患者 ID' });
  try {
    const ok = await isAuthorizedDoctorForPatient(doctorId, patientId);
    if (!ok) return res.status(403).json({ message: '仅可查看已关联患者' });
    try {
      const rows = await query(
        `SELECT id, prescription_no, diagnosis, status, created_at
         FROM prescriptions WHERE doctor_id = ? AND patient_id = ? ORDER BY created_at DESC`,
        [doctorId, patientId]
      );
      const list = rows.map((r) => ({
        id: r.id,
        prescription_no: r.prescription_no,
        diagnosis: r.diagnosis || '',
        status: r.status,
        created_at: r.created_at ? new Date(r.created_at).toISOString() : null
      }));
      return res.json(list);
    } catch (tblErr) {
      if (tblErr.code === 'ER_NO_SUCH_TABLE') return res.json([]);
      throw tblErr;
    }
  } catch (err) {
    console.error('doctor patient prescriptions err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/doctor/patients/:patientId/profile', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const patientId = parseInt(req.params.patientId, 10);
  if (Number.isNaN(patientId)) return res.status(400).json({ message: '无效患者 ID' });
  try {
    const ok = await isAuthorizedDoctorForPatient(doctorId, patientId);
    if (!ok) return res.status(403).json({ message: '仅可查看已接诊患者' });
    const profile = await getProfile(patientId);
    const records = await getRecords(patientId);
    const latest = records.length > 0 ? records[0] : null;
    const info = await getPatientInfo(patientId);
    return res.json({
      ...info,
      height: profile.height,
      medical_history: profile.medical_history || '',
      weight: latest?.weight ?? profile.weight
    });
  } catch (err) {
    console.error('doctor patient profile err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/doctor/patients/:patientId/health-records', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const patientId = parseInt(req.params.patientId, 10);
  const { days } = req.query;
  if (Number.isNaN(patientId)) return res.status(400).json({ message: '无效患者 ID' });
  try {
    const ok = await isAuthorizedDoctorForPatient(doctorId, patientId);
    if (!ok) return res.status(403).json({ message: '仅可查看已接诊患者' });
    let list = await getRecords(patientId);
    if (days) {
      const d = parseInt(days, 10);
      if (d > 0) {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - d);
        const cutoffStr = cutoff.toISOString().slice(0, 10);
        list = list.filter((r) => (r.record_date || (r.created_at || '').slice(0, 10)) >= cutoffStr);
      }
    }
    return res.json(list);
  } catch (err) {
    console.error('doctor patient health-records err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/doctor/patients/:patientId/health-advice', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const patientId = parseInt(req.params.patientId, 10);
  if (Number.isNaN(patientId)) return res.status(400).json({ message: '无效患者 ID' });
  try {
    const ok = await isAuthorizedDoctorForPatient(doctorId, patientId);
    if (!ok) return res.status(403).json({ message: '仅可查看已接诊患者' });
    const rows = await query(
      'SELECT assessment_text, lifestyle_advice, next_followup_date, followup_remark, updated_at FROM doctor_health_advice WHERE doctor_id = ? AND patient_id = ? ORDER BY updated_at DESC LIMIT 1',
      [doctorId, patientId]
    );
    if (!rows || rows.length === 0) {
      return res.json({ assessment_text: '', lifestyle_advice: [], next_followup_date: null, followup_remark: '', updated_at: null });
    }
    const row = rows[0];
    let lifestyle_advice = row.lifestyle_advice;
    if (typeof lifestyle_advice === 'string') {
      try {
        const parsed = JSON.parse(lifestyle_advice);
        lifestyle_advice = Array.isArray(parsed) ? parsed : (parsed ? [parsed] : []);
      } catch {
        lifestyle_advice = lifestyle_advice ? [lifestyle_advice] : [];
      }
    } else if (!Array.isArray(lifestyle_advice)) {
      lifestyle_advice = [];
    }
    return res.json({
      assessment_text: row.assessment_text || '',
      lifestyle_advice,
      next_followup_date: row.next_followup_date ? String(row.next_followup_date).slice(0, 10) : null,
      followup_remark: row.followup_remark || '',
      updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null
    });
  } catch (err) {
    console.error('doctor health-advice get err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.post('/doctor/health-advice', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const { patient_id, assessment_text, lifestyle_advice, next_followup_date, followup_remark } = req.body;
  const patientId = patient_id != null ? parseInt(patient_id, 10) : NaN;
  if (Number.isNaN(patientId)) return res.status(400).json({ message: '请选择患者' });
  try {
    const ok = await isAuthorizedDoctorForPatient(doctorId, patientId);
    if (!ok) return res.status(403).json({ message: '仅可为已接诊患者填写建议' });

    const lifestyleStr = Array.isArray(lifestyle_advice) ? JSON.stringify(lifestyle_advice) : (lifestyle_advice != null ? String(lifestyle_advice) : '');
    const [result] = await execute(
      `INSERT INTO doctor_health_advice (doctor_id, patient_id, assessment_text, lifestyle_advice, next_followup_date, followup_remark, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [doctorId, patientId, assessment_text || '', lifestyleStr, next_followup_date || null, followup_remark || '']
    );
    const rows = await query('SELECT created_at FROM doctor_health_advice WHERE id = ?', [result.insertId]);
    const created_at = rows[0]?.created_at ? new Date(rows[0].created_at).toISOString() : new Date().toISOString();
    return res.json({ message: '已保存', updated_at: created_at });
  } catch (err) {
    console.error('doctor health-advice err', err);
    return res.status(500).json({ message: '保存失败' });
  }
});

async function getDoctorAdviceStats() {
  const rows = await query(
    'SELECT doctor_id, COUNT(*) AS advice_count, MAX(updated_at) AS last_filled_at FROM doctor_health_advice GROUP BY doctor_id'
  );
  return rows.map((r) => ({
    doctor_id: r.doctor_id,
    doctor_label: `医生${r.doctor_id}`,
    advice_count: r.advice_count,
    last_filled_at: r.last_filled_at ? new Date(r.last_filled_at).toISOString() : null
  }));
}
router.getDoctorAdviceStats = getDoctorAdviceStats;

module.exports = router;
