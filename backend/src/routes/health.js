/**
 * 健康管理 API（患者端）
 * 需先执行 health_migration.sql 为 health_records 增加 record_date, systolic, diastolic, heart_rate, weight, exercise_minutes
 */
const express = require('express');
const { requireAuth, requirePatient } = require('../middleware/auth');
const { query, execute } = require('../db');

const router = express.Router();

async function getRecords(userId) {
  const rows = await query(
    'SELECT * FROM health_records WHERE patient_id = ? ORDER BY record_date DESC, created_at DESC',
    [userId]
  );
  return rows.map((r) => ({
    ...r,
    record_date: r.record_date ? (r.record_date instanceof Date ? r.record_date.toISOString().slice(0, 10) : String(r.record_date).slice(0, 10)) : null,
    created_at: r.created_at ? new Date(r.created_at).toISOString() : null
  }));
}

async function getProfile(userId) {
  const rows = await query('SELECT * FROM patient_health_profile WHERE patient_id = ?', [userId]);
  const row = rows[0];
  if (!row) return { height: null, medical_history: '', weight: null };
  return {
    height: row.height,
    medical_history: row.medical_history || '',
    weight: row.weight ?? null
  };
}

router.post('/health-records', requireAuth, requirePatient, async (req, res) => {
  const {
    record_date,
    systolic,
    diastolic,
    blood_sugar,
    heart_rate,
    weight,
    exercise_minutes,
    // 身高录入（单位：cm；后端会换算为 m 写入 patient_health_profile.height）
    height_cm
  } = req.body;

  const recDate = record_date || new Date().toISOString().slice(0, 10);
  const bloodPressure =
    systolic != null && diastolic != null ? `${systolic}/${diastolic}` : null;

  try {
    const [result] = await execute(
      `INSERT INTO health_records (
        patient_id, record_date, systolic, diastolic, blood_pressure,
        blood_sugar, heart_rate, weight, exercise_minutes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        req.user.id,
        recDate,
        systolic != null ? Number(systolic) : null,
        diastolic != null ? Number(diastolic) : null,
        bloodPressure,
        blood_sugar != null ? Number(blood_sugar) : null,
        heart_rate != null ? Number(heart_rate) : null,
        weight != null ? Number(weight) : null,
        exercise_minutes != null ? Number(exercise_minutes) : 0
      ]
    );

    // 若用户在健康录入中补充了身高（cm），同步写入档案概览使用的 patient_health_profile.height（m）
    // 备注：不把身高写入 health_records，避免每条记录重复维护身高历史。
    const heightCmNum = height_cm != null ? Number(height_cm) : null;
    if (heightCmNum != null && !Number.isNaN(heightCmNum)) {
      // 合理范围约束：80cm~250cm
      if (heightCmNum < 80 || heightCmNum > 250) {
        return res.status(400).json({ message: '身高范围无效（单位：cm）' });
      }
      const heightM = heightCmNum / 100;
      try {
        const [updateRes] = await execute(
          'UPDATE patient_health_profile SET height = ? WHERE patient_id = ?',
          [heightM, req.user.id]
        );
        if (updateRes && updateRes.affectedRows === 0) {
          await execute(
            'INSERT INTO patient_health_profile (patient_id, height) VALUES (?, ?)',
            [req.user.id, heightM]
          );
        }
      } catch (e) {
        // 健康记录已经成功入库时，如果档案写入失败，返回 500 会让用户感知“整单失败”
        // 因此这里选择抛出，让前端提示并便于排查（也可改为忽略档案写入错误）。
        throw e;
      }
    }

    const rows = await query('SELECT * FROM health_records WHERE id = ?', [result.insertId]);
    const record = rows[0];
    if (record) {
      record.record_date = record.record_date
        ? (record.record_date instanceof Date
            ? record.record_date.toISOString().slice(0, 10)
            : String(record.record_date).slice(0, 10))
        : null;
      record.created_at = record.created_at ? new Date(record.created_at).toISOString() : null;
    }
    return res.status(201).json(record);
  } catch (err) {
    console.error('create health record err', err);
    return res.status(500).json({ message: '保存失败' });
  }
});

router.get('/health-records', requireAuth, async (req, res) => {
  const { days } = req.query;
  try {
    let sql = 'SELECT * FROM health_records WHERE patient_id = ? ORDER BY record_date DESC, created_at DESC';
    const params = [req.user.id];
    if (days) {
      const d = parseInt(days, 10);
      if (d > 0) {
        sql = 'SELECT * FROM health_records WHERE patient_id = ? AND (record_date >= ? OR (record_date IS NULL AND created_at >= ?)) ORDER BY record_date DESC, created_at DESC';
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - d);
        const cutoffStr = cutoff.toISOString().slice(0, 10);
        params.push(cutoffStr, cutoffStr);
      }
    }
    const list = await query(sql, params);
    list.forEach((r) => {
      r.record_date = r.record_date
        ? (r.record_date instanceof Date
            ? r.record_date.toISOString().slice(0, 10)
            : String(r.record_date).slice(0, 10))
        : null;
      r.created_at = r.created_at ? new Date(r.created_at).toISOString() : null;
    });
    return res.json(list);
  } catch (err) {
    console.error('list health records err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/patient/profile', requireAuth, requirePatient, async (req, res) => {
  try {
    const profile = await getProfile(req.user.id);
    const records = await getRecords(req.user.id);
    const latest = records.length > 0 ? records[0] : null;
    return res.json({
      height: profile.height,
      medical_history: profile.medical_history || '',
      weight: latest?.weight ?? profile.weight
    });
  } catch (err) {
    console.error('get profile err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/patient/health-advice', requireAuth, requirePatient, async (req, res) => {
  const patientId = req.user.id;
  try {
    const rows = await query(
      `SELECT a.id, d.name AS doctor_name, dp.department, dp.title, dp.hospital,
              a.assessment_text, a.lifestyle_advice, a.next_followup_date, a.followup_remark, a.created_at, a.updated_at
       FROM doctor_health_advice a
       LEFT JOIN doctors d ON d.id = a.doctor_id
       LEFT JOIN doctor_profiles dp ON dp.user_id = a.doctor_id
       WHERE a.patient_id = ?
       ORDER BY a.created_at DESC`,
      [patientId]
    );
    const list = rows.map((r) => {
      let lifestyle_advice = r.lifestyle_advice;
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
      return {
        id: r.id,
        doctor_name: r.doctor_name || '医生',
        department: r.department || null,
        title: r.title || null,
        hospital: r.hospital || null,
        assessment_text: r.assessment_text || '',
        lifestyle_advice,
        next_followup_date: r.next_followup_date ? String(r.next_followup_date).slice(0, 10) : null,
        followup_remark: r.followup_remark || '',
        updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : null
      };
    });
    return res.json(list);
  } catch (err) {
    console.error('get patient health-advice err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.getRecords = getRecords;
router.getProfile = getProfile;

async function getAllRecords() {
  const rows = await query('SELECT * FROM health_records ORDER BY created_at DESC');
  return rows.map((r) => ({
    ...r,
    record_date: r.record_date
      ? (r.record_date instanceof Date
          ? r.record_date.toISOString().slice(0, 10)
          : String(r.record_date).slice(0, 10))
      : null,
    created_at: r.created_at ? new Date(r.created_at).toISOString() : null
  }));
}
router.getAllRecords = getAllRecords;

module.exports = router;
