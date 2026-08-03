/**
 * 处方管理 API（医生端）
 */
const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const { requireAuth, requireDoctor } = require('../middleware/auth');
const consultationRouter = require('./consultation');
const { query, execute } = require('../db');
const { createNotification } = require('./notification');

const router = express.Router();
const getPatientIdsByDoctor = consultationRouter.getPatientIdsByDoctor;

async function getAllPatientIdsForDoctor(doctorId) {
  const fromConsultations = await getPatientIdsByDoctor(doctorId);
  try {
    const rows = await query('SELECT patient_id FROM doctor_patients WHERE doctor_id = ?', [doctorId]);
    rows.forEach((r) => fromConsultations.push(r.patient_id));
  } catch (e) {
    if (e.code !== 'ER_NO_SUCH_TABLE') throw e;
  }
  return [...new Set(fromConsultations)];
}

async function isAuthorizedDoctorForPatient(doctorId, patientId) {
  const ids = await getAllPatientIdsForDoctor(doctorId);
  return ids.includes(patientId);
}

async function isPrescriptionOwnedByDoctor(doctorId, prescriptionId) {
  const rows = await query('SELECT doctor_id FROM prescriptions WHERE id = ?', [prescriptionId]);
  const r = rows[0];
  return r && r.doctor_id === doctorId;
}

async function generatePrescriptionNo() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `RX${datePart}`;
  try {
    const rows = await query(
      'SELECT prescription_no FROM prescriptions WHERE prescription_no LIKE ? ORDER BY id DESC LIMIT 1',
      [prefix + '%']
    );
    let seq = 1;
    if (rows.length > 0 && rows[0].prescription_no) {
      const last = String(rows[0].prescription_no);
      const lastSeq = parseInt(last.slice(-5), 10) || 0;
      seq = lastSeq + 1;
    }
    return prefix + String(seq).padStart(5, '0');
  } catch (e) {
    if (e.code === 'ER_NO_SUCH_TABLE') return prefix + '00001';
    throw e;
  }
}

const SIGNATURE_DIR = path.join(__dirname, '../../uploads/prescription-signature');
if (!fs.existsSync(SIGNATURE_DIR)) fs.mkdirSync(SIGNATURE_DIR, { recursive: true });

const signatureUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, SIGNATURE_DIR),
    filename: (req, file, cb) => {
      const ext = ['.jpg', '.jpeg', '.png', '.webp'].includes(
        (file.originalname && path.extname(file.originalname) || '').toLowerCase()
      )
        ? (path.extname(file.originalname) || '.png').toLowerCase()
        : '.png';
      cb(null, `sig-${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`);
    }
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    cb(null, /^image\/(jpeg|jpg|png|webp)$/.test(mime));
  }
});

router.get('/doctor/prescriptions', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const { status, keyword } = req.query;
  try {
    let sql = `SELECT p.id, p.prescription_no, p.patient_id, p.diagnosis, p.status, p.created_at, pt.name AS patient_name
       FROM prescriptions p
       LEFT JOIN patients pt ON pt.id = p.patient_id
       WHERE p.doctor_id = ?`;
    const params = [doctorId];
    if (status && String(status).trim()) {
      sql += ' AND p.status = ?';
      params.push(String(status).trim());
    }
    sql += ' ORDER BY p.created_at DESC';
    const rows = await query(sql, params);
    let list = rows.map((r) => ({
      id: r.id,
      prescription_no: r.prescription_no,
      patient_id: r.patient_id,
      patient_name: r.patient_name || `患者${r.patient_id}`,
      diagnosis: r.diagnosis || '',
      status: r.status,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : null
    }));
    if (keyword && String(keyword).trim()) {
      const kw = String(keyword).trim().toLowerCase();
      list = list.filter(
        (x) =>
          (x.prescription_no || '').toLowerCase().includes(kw) ||
          (x.patient_name || '').toLowerCase().includes(kw) ||
          (x.diagnosis || '').toLowerCase().includes(kw)
      );
    }
    return res.json(list);
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') return res.json([]);
    console.error('prescriptions list err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/doctor/prescriptions/:id', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '无效处方 ID' });
  try {
    const rows = await query(
      `SELECT p.*, pt.name AS patient_name, pt.phone AS patient_phone, pt.gender AS patient_gender, pt.age AS patient_age,
              d.name AS doctor_name
       FROM prescriptions p
       LEFT JOIN patients pt ON pt.id = p.patient_id
       LEFT JOIN doctors d ON d.id = p.doctor_id
       WHERE p.id = ?`,
      [id]
    );
    const p = rows[0];
    if (!p) return res.status(404).json({ message: '处方不存在' });
    if (p.doctor_id !== doctorId) return res.status(403).json({ message: '无权限查看' });

    const items = await query(
      'SELECT * FROM prescription_items WHERE prescription_id = ? ORDER BY sort_order, id',
      [id]
    );

    const prescription = {
      id: p.id,
      prescription_no: p.prescription_no,
      doctor_id: p.doctor_id,
      doctor_name: p.doctor_name || '医生',
      patient_id: p.patient_id,
      patient_name: p.patient_name || `患者${p.patient_id}`,
      patient_phone: p.patient_phone || null,
      patient_gender: p.patient_gender || null,
      patient_age: p.patient_age != null ? p.patient_age : null,
      consultation_id: p.consultation_id,
      diagnosis: p.diagnosis || '',
      status: p.status,
      signature_url: p.signature_url || null,
      signed_at: p.signed_at ? new Date(p.signed_at).toISOString() : null,
      valid_days: p.valid_days || 3,
      remark: p.remark || '',
      created_at: p.created_at ? new Date(p.created_at).toISOString() : null,
      updated_at: p.updated_at ? new Date(p.updated_at).toISOString() : null,
      items: items.map((i) => ({
        id: i.id,
        medicine_id: i.medicine_id,
        medicine_name: i.medicine_name,
        spec: i.spec || '',
        dosage: i.dosage || '',
        frequency: i.frequency || '',
        duration: i.duration || '',
        quantity: i.quantity,
        usage_method: i.usage_method || '',
        remark: i.remark || ''
      }))
    };
    return res.json(prescription);
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') return res.status(404).json({ message: '处方不存在' });
    console.error('prescription detail err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.post('/doctor/prescriptions', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const { patient_id, consultation_id, diagnosis, remark, valid_days, items } = req.body;
  const patientId = patient_id != null ? parseInt(patient_id, 10) : NaN;
  if (Number.isNaN(patientId)) return res.status(400).json({ message: '请选择患者' });
  try {
    const ok = await isAuthorizedDoctorForPatient(doctorId, patientId);
    if (!ok) return res.status(403).json({ message: '仅可为已关联患者开具处方' });

    const prescriptionNo = await generatePrescriptionNo();
    const [result] = await execute(
      `INSERT INTO prescriptions (prescription_no, doctor_id, patient_id, consultation_id, diagnosis, status, valid_days, remark, created_at)
       VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, NOW())`,
      [
        prescriptionNo,
        doctorId,
        patientId,
        consultation_id ? parseInt(consultation_id, 10) || null : null,
        diagnosis || '',
        valid_days != null ? parseInt(valid_days, 10) || 3 : 3,
        remark || ''
      ]
    );
    const prescriptionId = result.insertId;
    const itemList = Array.isArray(items) ? items : [];
    for (let i = 0; i < itemList.length; i++) {
      const it = itemList[i];
      const medicineId = it.medicine_id != null ? parseInt(it.medicine_id, 10) : NaN;
      if (Number.isNaN(medicineId) || !it.medicine_name) continue;
      const medRows = await query('SELECT name, spec FROM medicines WHERE id = ?', [medicineId]);
      const med = medRows[0] || {};
      await execute(
        `INSERT INTO prescription_items (prescription_id, medicine_id, medicine_name, spec, dosage, frequency, duration, quantity, usage_method, remark, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          prescriptionId,
          medicineId,
          it.medicine_name || med.name || '',
          it.spec || med.spec || '',
          it.dosage || '',
          it.frequency || '',
          it.duration || '',
          it.quantity != null ? parseInt(it.quantity, 10) : null,
          it.usage_method || '',
          it.remark || '',
          i
        ]
      );
    }
    const rows = await query('SELECT id, prescription_no, status, created_at FROM prescriptions WHERE id = ?', [
      prescriptionId
    ]);
    const p = rows[0];
    return res.status(201).json({
      message: '已创建',
      prescription: {
        id: p.id,
        prescription_no: p.prescription_no,
        status: p.status,
        created_at: p.created_at ? new Date(p.created_at).toISOString() : null
      }
    });
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: '请先执行 prescriptions_migration.sql 迁移' });
    }
    console.error('create prescription err', err);
    return res.status(500).json({ message: '创建失败' });
  }
});

router.put('/doctor/prescriptions/:id', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '无效处方 ID' });
  const { diagnosis, remark, valid_days, items } = req.body;
  try {
    const owned = await isPrescriptionOwnedByDoctor(doctorId, id);
    if (!owned) return res.status(403).json({ message: '无权限修改' });
    const rows = await query('SELECT status FROM prescriptions WHERE id = ?', [id]);
    const p = rows[0];
    if (!p) return res.status(404).json({ message: '处方不存在' });
    if (p.status !== 'draft' && p.status !== 'rejected') {
      return res.status(400).json({ message: '仅草稿或驳回状态的处方可修改' });
    }

    const updates = [];
    const params = [];
    if (diagnosis !== undefined) {
      updates.push('diagnosis = ?');
      params.push(String(diagnosis || ''));
    }
    if (remark !== undefined) {
      updates.push('remark = ?');
      params.push(String(remark || ''));
    }
    if (valid_days !== undefined) {
      updates.push('valid_days = ?');
      params.push(parseInt(valid_days, 10) || 3);
    }
    if (updates.length > 0) {
      params.push(id);
      await execute(`UPDATE prescriptions SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`, params);
    }

    if (Array.isArray(items)) {
      await execute('DELETE FROM prescription_items WHERE prescription_id = ?', [id]);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const medicineId = it.medicine_id != null ? parseInt(it.medicine_id, 10) : NaN;
        if (Number.isNaN(medicineId) || !it.medicine_name) continue;
        const medRows = await query('SELECT name, spec FROM medicines WHERE id = ?', [medicineId]);
        const med = medRows[0] || {};
        await execute(
          `INSERT INTO prescription_items (prescription_id, medicine_id, medicine_name, spec, dosage, frequency, duration, quantity, usage_method, remark, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            medicineId,
            it.medicine_name || med.name || '',
            it.spec || med.spec || '',
            it.dosage || '',
            it.frequency || '',
            it.duration || '',
            it.quantity != null ? parseInt(it.quantity, 10) : null,
            it.usage_method || '',
            it.remark || '',
            i
          ]
        );
      }
    }

    const updated = await query('SELECT * FROM prescriptions WHERE id = ?', [id]);
    const pres = updated[0];
    return res.json({
      message: '已更新',
      prescription: {
        id: pres.id,
        prescription_no: pres.prescription_no,
        status: pres.status,
        updated_at: pres.updated_at ? new Date(pres.updated_at).toISOString() : null
      }
    });
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') return res.status(500).json({ message: '请先执行 prescriptions_migration.sql 迁移' });
    console.error('update prescription err', err);
    return res.status(500).json({ message: '更新失败' });
  }
});

router.delete('/doctor/prescriptions/:id', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '无效处方 ID' });
  try {
    const owned = await isPrescriptionOwnedByDoctor(doctorId, id);
    if (!owned) return res.status(403).json({ message: '无权限删除' });
    const rows = await query('SELECT status FROM prescriptions WHERE id = ?', [id]);
    const p = rows[0];
    if (!p) return res.status(404).json({ message: '处方不存在' });
    if (p.status !== 'draft') return res.status(400).json({ message: '仅草稿处方可删除' });
    await execute('DELETE FROM prescriptions WHERE id = ?', [id]);
    return res.json({ message: '已删除' });
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') return res.status(500).json({ message: '请先执行 prescriptions_migration.sql 迁移' });
    console.error('delete prescription err', err);
    return res.status(500).json({ message: '删除失败' });
  }
});

router.post(
  '/doctor/prescriptions/:id/sign',
  requireAuth,
  requireDoctor,
  signatureUpload.single('signature'),
  async (req, res) => {
    const doctorId = req.user.id;
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ message: '无效处方 ID' });
    if (!req.file) return res.status(400).json({ message: '请上传签名图片' });
    try {
      const owned = await isPrescriptionOwnedByDoctor(doctorId, id);
      if (!owned) return res.status(403).json({ message: '无权限' });
      const rows = await query('SELECT status FROM prescriptions WHERE id = ?', [id]);
      const p = rows[0];
      if (!p) return res.status(404).json({ message: '处方不存在' });
      if (p.status !== 'draft' && p.status !== 'rejected') {
        return res.status(400).json({ message: '仅草稿或驳回状态的处方可签名' });
      }
      const signatureUrl = `/uploads/prescription-signature/${req.file.filename}`;
      await execute(
        'UPDATE prescriptions SET signature_url = ?, signed_at = NOW(), updated_at = NOW() WHERE id = ?',
        [signatureUrl, id]
      );
      return res.json({
        message: '签名已保存',
        signature_url: signatureUrl
      });
    } catch (err) {
      console.error('prescription sign err', err);
      return res.status(500).json({ message: '签名失败' });
    }
  }
);

router.post('/doctor/prescriptions/:id/submit', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '无效处方 ID' });
  try {
    const owned = await isPrescriptionOwnedByDoctor(doctorId, id);
    if (!owned) return res.status(403).json({ message: '无权限' });
    const rows = await query('SELECT status, signature_url FROM prescriptions WHERE id = ?', [id]);
    const p = rows[0];
    if (!p) return res.status(404).json({ message: '处方不存在' });
    if (p.status !== 'draft' && p.status !== 'rejected') {
      return res.status(400).json({ message: '该处方无法提交' });
    }
    const itemRows = await query('SELECT id FROM prescription_items WHERE prescription_id = ?', [id]);
    if (itemRows.length === 0) return res.status(400).json({ message: '请至少添加一种药品' });
    if (!p.signature_url) return res.status(400).json({ message: '请先完成电子签名' });

    await execute(
      "UPDATE prescriptions SET status = 'approved', updated_at = NOW() WHERE id = ?",
      [id]
    );
    const prescRow = await query('SELECT patient_id, prescription_no FROM prescriptions WHERE id = ?', [id]);
    if (prescRow.length) {
      await createNotification({
        user_id: prescRow[0].patient_id,
        role: 'patient',
        type: 'prescription',
        title: '新处方已开具',
        content: `医生已为您开具处方（#${prescRow[0].prescription_no}），请查收并按时服药`,
        related_id: id
      });
    }
    return res.json({
      message: '已提交（简化模式：签名即审核通过）',
      status: 'approved'
    });
  } catch (err) {
    console.error('prescription submit err', err);
    return res.status(500).json({ message: '提交失败' });
  }
});

router.post('/doctor/prescriptions/:id/cancel', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '无效处方 ID' });
  try {
    const owned = await isPrescriptionOwnedByDoctor(doctorId, id);
    if (!owned) return res.status(403).json({ message: '无权限' });
    const rows = await query('SELECT status FROM prescriptions WHERE id = ?', [id]);
    const p = rows[0];
    if (!p) return res.status(404).json({ message: '处方不存在' });
    if (p.status === 'completed' || p.status === 'cancelled') {
      return res.status(400).json({ message: '该处方无法取消' });
    }
    await execute("UPDATE prescriptions SET status = 'cancelled', updated_at = NOW() WHERE id = ?", [id]);
    return res.json({ message: '已取消' });
  } catch (err) {
    console.error('prescription cancel err', err);
    return res.status(500).json({ message: '取消失败' });
  }
});

router.get('/doctor/prescriptions/:id/pdf', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '无效处方 ID' });
  try {
    const owned = await isPrescriptionOwnedByDoctor(doctorId, id);
    if (!owned) return res.status(403).json({ message: '无权限' });
    const rows = await query(
      `SELECT p.*, pt.name AS patient_name, pt.phone AS patient_phone, pt.gender AS patient_gender, pt.age AS patient_age,
              d.name AS doctor_name
       FROM prescriptions p
       LEFT JOIN patients pt ON pt.id = p.patient_id
       LEFT JOIN doctors d ON d.id = p.doctor_id
       WHERE p.id = ?`,
      [id]
    );
    const p = rows[0];
    if (!p) return res.status(404).json({ message: '处方不存在' });
    const items = await query(
      'SELECT * FROM prescription_items WHERE prescription_id = ? ORDER BY sort_order, id',
      [id]
    );

    const baseUrl = `${req.protocol || 'http'}://${req.get('host') || process.env.PUBLIC_HOST || '8.138.40.228:4000'}`;
    const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>处方 ${p.prescription_no}</title>
<style>body{font-family:SimSun,serif;padding:20px;max-width:800px;margin:0 auto}
table{width:100%;border-collapse:collapse;margin:16px 0}
th,td{border:1px solid #333;padding:8px;text-align:left}
th{background:#f5f5f5}
.sig{max-width:120px;max-height:60px}
h2{text-align:center}
.info{margin:12px 0}
</style></head><body>
<h2>电子处方笺</h2>
<div class="info">处方编号：${p.prescription_no || ''} &nbsp; 开具日期：${p.created_at ? new Date(p.created_at).toISOString().slice(0, 10) : ''}</div>
<div class="info">患者：${p.patient_name || ''} &nbsp; 性别：${p.patient_gender || ''} &nbsp; 年龄：${p.patient_age != null ? p.patient_age : ''} &nbsp; 联系电话：${p.patient_phone || ''}</div>
<div class="info">诊断：${p.diagnosis || ''}</div>
<table><thead><tr><th>序号</th><th>药品名称</th><th>规格</th><th>用法用量</th><th>数量</th></tr></thead><tbody>
${items
  .map(
    (it, idx) =>
      `<tr><td>${idx + 1}</td><td>${it.medicine_name || ''}</td><td>${it.spec || ''}</td><td>${it.dosage || ''} ${it.frequency || ''} ${it.duration || ''} ${it.usage_method || ''}</td><td>${it.quantity != null ? it.quantity : ''}</td></tr>`
  )
  .join('')}
</tbody></table>
<div class="info">医嘱：${p.remark || ''}</div>
<div class="info">有效期：${p.valid_days || 3} 天</div>
<div class="info">医生签名：${p.signature_url ? `<img class="sig" src="${baseUrl}${p.signature_url}" alt="签名"/>` : ''}</div>
</body></html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `inline; filename="prescription-${p.prescription_no}.html"`);
    return res.send(html);
  } catch (err) {
    console.error('prescription pdf err', err);
    return res.status(500).json({ message: '导出失败' });
  }
});

module.exports = router;
