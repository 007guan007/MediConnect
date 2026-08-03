/**
 * 患者端处方 API：查看自己的处方列表和详情
 */
const express = require('express');
const { requireAuth, requirePatient } = require('../middleware/auth');
const { query, execute } = require('../db');

const router = express.Router();

/** 患者处方列表 */
router.get('/patient/prescriptions', requireAuth, requirePatient, async (req, res) => {
  const patientId = req.user.id;
  const { page = 1, page_size = 20, status } = req.query;
  const offset = (Math.max(1, parseInt(page)) - 1) * Math.max(1, parseInt(page_size));
  const limit = Math.max(1, parseInt(page_size));

  try {
    let countSql = "SELECT COUNT(*) AS total FROM prescriptions WHERE patient_id = ? AND status != 'draft'";
    let listSql = `SELECT p.id, p.prescription_no, p.diagnosis, p.status, p.valid_days,
                          p.remark, p.created_at, p.signed_at,
                          d.name AS doctor_name
                   FROM prescriptions p
                   JOIN doctors d ON d.id = p.doctor_id
                   WHERE p.patient_id = ? AND p.status != 'draft'`;
    const params = [patientId];

    if (status && ['pending_review', 'approved', 'rejected', 'dispensed', 'completed', 'cancelled'].includes(status)) {
      countSql += ' AND p.status = ?';
      listSql += ' AND p.status = ?';
      params.push(status);
    }

    listSql += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';

    const [countRows] = await execute(countSql, params);
    const total = countRows[0]?.total || 0;
    const rows = await query(listSql, [...params, limit, offset]);

    const list = rows.map((r) => ({
      id: r.id,
      prescription_no: r.prescription_no,
      diagnosis: r.diagnosis,
      status: r.status,
      valid_days: r.valid_days,
      remark: r.remark,
      doctor_name: r.doctor_name,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : null,
      signed_at: r.signed_at ? new Date(r.signed_at).toISOString() : null,
    }));

    return res.json({ list, total, page: Math.max(1, parseInt(page)), page_size: limit });
  } catch (err) {
    console.error('patient prescriptions list err:', err.message);
    return res.status(500).json({ message: '获取处方列表失败' });
  }
});

/** 患者处方详情 */
router.get('/patient/prescriptions/:id', requireAuth, requirePatient, async (req, res) => {
  const patientId = req.user.id;
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '参数无效' });

  try {
    const rows = await query(
      `SELECT p.*, d.name AS doctor_name
       FROM prescriptions p
       JOIN doctors d ON d.id = p.doctor_id
       WHERE p.id = ? AND p.patient_id = ?`,
      [id, patientId]
    );
    if (!rows.length) return res.status(404).json({ message: '处方不存在' });
    if (rows[0].status === 'draft') return res.status(404).json({ message: '处方不存在' });

    const p = rows[0];
    const items = await query(
      'SELECT * FROM prescription_items WHERE prescription_id = ? ORDER BY sort_order, id',
      [id]
    );

    const prescription = {
      id: p.id,
      prescription_no: p.prescription_no,
      patient_id: p.patient_id,
      doctor_id: p.doctor_id,
      doctor_name: p.doctor_name,
      consultation_id: p.consultation_id,
      diagnosis: p.diagnosis,
      status: p.status,
      valid_days: p.valid_days,
      remark: p.remark,
      signature_url: p.signature_url || null,
      items: items.map((item) => ({
        id: item.id,
        medicine_id: item.medicine_id,
        medicine_name: item.medicine_name,
        spec: item.spec,
        dosage: item.dosage,
        frequency: item.frequency,
        duration: item.duration,
        quantity: item.quantity,
        usage_method: item.usage_method,
        remark: item.remark,
      })),
      created_at: p.created_at ? new Date(p.created_at).toISOString() : null,
      signed_at: p.signed_at ? new Date(p.signed_at).toISOString() : null,
      updated_at: p.updated_at ? new Date(p.updated_at).toISOString() : null,
    };

    return res.json(prescription);
  } catch (err) {
    console.error('patient prescription detail err:', err.message);
    return res.status(500).json({ message: '获取处方详情失败' });
  }
});

module.exports = router;
