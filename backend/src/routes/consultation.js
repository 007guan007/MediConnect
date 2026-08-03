const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const { requireAuth, requirePatient, requireDoctor } = require('../middleware/auth');
const { query, execute } = require('../db');
const { createNotification } = require('./notification');

const router = express.Router();

// 问诊图片/视频上传配置
const UPLOAD_DIR = path.join(__dirname, '../../uploads/consultation');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = (file.originalname && path.extname(file.originalname)) || '';
    const safeExt = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp4', '.webm', '.mov'].includes(ext.toLowerCase())
      ? ext.toLowerCase()
      : '.bin';
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    const allowed = /^image\/(jpeg|jpg|png|gif|webp)$|^video\/(mp4|webm|quicktime|x-msvideo)$/.test(mime);
    cb(null, !!allowed);
  }
});

/** 可接诊科室列表（患者选医生用） */
router.get('/departments', requireAuth, requirePatient, async (req, res) => {
  try {
    const rows = await query(
      `SELECT DISTINCT dp.department FROM doctor_profiles dp
       JOIN doctors d ON d.id = dp.user_id
       WHERE dp.status = 'approved' AND d.status = 'enabled'
         AND dp.department IS NOT NULL AND dp.department != ''
       ORDER BY dp.department`
    );
    return res.json(rows.map((r) => r.department));
  } catch (err) {
    console.error('get departments err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 可接诊医生列表（患者选医生用，可选按科室筛选） */
router.get('/doctors', requireAuth, requirePatient, async (req, res) => {
  const { department } = req.query;
  try {
    let sql =
      `SELECT d.id, d.name, dp.department, dp.title, dp.hospital, dp.intro
       FROM doctors d
       JOIN doctor_profiles dp ON dp.user_id = d.id
       WHERE dp.status = 'approved' AND d.status = 'enabled'`;
    const params = [];
    if (department && String(department).trim()) {
      sql += ' AND dp.department = ?';
      params.push(String(department).trim());
    }
    sql += ' ORDER BY dp.department, d.name';
    const rows = await query(sql, params);
    return res.json(
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        department: r.department || '',
        title: r.title || '',
        hospital: r.hospital || '',
        intro: r.intro || null
      }))
    );
  } catch (err) {
    console.error('get doctors err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

async function generateOrderNo() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `ORD${datePart}`;
  const rows = await query(
    'SELECT order_no FROM consultations WHERE order_no LIKE ? ORDER BY id DESC LIMIT 1',
    [prefix + '%']
  );
  let seq = 1;
  if (rows.length > 0 && rows[0].order_no) {
    const last = String(rows[0].order_no);
    const lastSeq = parseInt(last.slice(-5), 10) || 0;
    seq = lastSeq + 1;
  }
  return prefix + String(seq).padStart(5, '0');
}

router.post('/orders', requireAuth, requirePatient, async (req, res) => {
  const {
    doctor_id,
    consultation_type,
    channel,
    is_first_visit,
    has_diagnosis,
    main_symptom,
    symptom_duration,
    symptom_severity,
    has_trigger,
    has_medication,
    symptom_note,
    attachments
  } = req.body;

  const doctorId = doctor_id != null ? parseInt(doctor_id, 10) : null;
  if (!doctorId || Number.isNaN(doctorId)) {
    return res.status(400).json({ message: '请选择接诊医生' });
  }
  if (!main_symptom) {
    return res.status(400).json({ message: '请填写主要症状' });
  }

  const channelVal = channel === 'audio' || channel === 'video' ? channel : 'text';

  try {
    const docRows = await query(
      `SELECT d.id FROM doctors d
       JOIN doctor_profiles dp ON dp.user_id = d.id
       WHERE d.id = ? AND d.status = 'enabled' AND dp.status = 'approved'`,
      [doctorId]
    );
    if (!docRows.length) {
      return res.status(400).json({ message: '所选医生不可接诊，请重新选择' });
    }

    const order_no = await generateOrderNo();
    const [result] = await execute(
      `INSERT INTO consultations (
        order_no, patient_id, doctor_id, status, consultation_type,
        is_first_visit, has_diagnosis, main_symptom, symptom_duration, symptom_severity,
        has_trigger, has_medication, symptom_note, attachments,
        channel
      ) VALUES (?, ?, ?, 'in_progress', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order_no,
        req.user.id,
        doctorId,
        consultation_type || 'ordinary',
        is_first_visit !== undefined ? is_first_visit : 1,
        has_diagnosis !== undefined ? has_diagnosis : 0,
        main_symptom,
        symptom_duration || null,
        symptom_severity ?? null,
        has_trigger ?? null,
        has_medication ?? null,
        symptom_note || null,
        attachments ? JSON.stringify(attachments) : null,
        channelVal
      ]
    );
    const rows = await query('SELECT * FROM consultations WHERE id = ?', [result.insertId]);
    const order = rows[0];
    if (order && order.created_at) order.created_at = new Date(order.created_at).toISOString();
    if (order && order.updated_at) order.updated_at = order.updated_at ? new Date(order.updated_at).toISOString() : null;
    return res.status(201).json(order);
  } catch (err) {
    console.error('create order err', err);
    return res.status(500).json({ message: '创建订单失败' });
  }
});

router.get('/orders', requireAuth, async (req, res) => {
  const { status } = req.query;
  try {
    let sql = 'SELECT * FROM consultations WHERE 1=1';
    const params = [];
    if (req.user.role === 'patient') {
      sql += ' AND patient_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'doctor') {
      sql += ' AND doctor_id = ?';
      params.push(req.user.id);
    }
    if (status && req.user.role !== 'doctor') {
      sql += ' AND status = ?';
      params.push(status);
    }
    sql += ' ORDER BY created_at DESC';
    const list = await query(sql, params);
    list.forEach((o) => {
      if (o.created_at) o.created_at = new Date(o.created_at).toISOString();
      if (o.ended_at) o.ended_at = new Date(o.ended_at).toISOString();
      if (o.updated_at) o.updated_at = o.updated_at ? new Date(o.updated_at).toISOString() : null;
    });
    return res.json(list);
  } catch (err) {
    console.error('list orders err', err);
    return res.status(500).json({ message: '获取列表失败' });
  }
});

async function getPatientIdsByDoctor(doctorId) {
  const rows = await query(
    'SELECT DISTINCT patient_id FROM consultations WHERE doctor_id IS NOT NULL AND doctor_id = ?',
    [doctorId]
  );
  return rows.map((r) => r.patient_id);
}
router.getPatientIdsByDoctor = getPatientIdsByDoctor;

// 阿里云 RTC 鉴权接口已移除，如需添加其他音视频服务请在此实现新的 token 接口

// 声网(Agora) RTC Token 生成接口
// GET /api/consultation/orders/:orderId/agora-token
// 返回 { token, channel, uid, appId }
const { RtcTokenBuilder, RtcRole } = require('agora-access-token');
router.get('/orders/:orderId/agora-token', requireAuth, async (req, res) => {
  const orderId = parseInt(req.params.orderId, 10);
  if (Number.isNaN(orderId)) return res.status(400).json({ message: '订单不存在' });
  try {
    const rows = await query('SELECT * FROM consultations WHERE id = ?', [orderId]);
    const order = rows[0];
    if (!order) return res.status(404).json({ message: '订单不存在' });

    const isPatient = order.patient_id === req.user.id;
    const isDoctor = order.doctor_id === req.user.id;
    if (!isPatient && !isDoctor && req.user.role !== 'admin') {
      return res.status(403).json({ message: '无权限获取 token' });
    }

    // only allow token for in_progress or pending orders
    if (order.status !== 'in_progress' && order.status !== 'pending') {
      return res.status(400).json({ message: '问诊不在可通话状态' });
    }

    const appId = process.env.AGORA_APP_ID;
    const appCertificate = process.env.AGORA_APP_CERTIFICATE;
    if (!appId || !appCertificate) {
      console.error('Agora config missing. AGORA_APP_ID present:', !!appId, 'AGORA_APP_CERTIFICATE present:', !!appCertificate);
      return res.status(500).json({ message: '声网未配置，请联系管理员' });
    }

    const channel = String(orderId);
    const uid = Number(req.user.id) || 0;
    const role = RtcRole.PUBLISHER;
    const expireSeconds = 60 * 60; // 1 hour
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpire = currentTimestamp + expireSeconds;

    const token = RtcTokenBuilder.buildTokenWithUid(appId, appCertificate, channel, uid, role, privilegeExpire);
    return res.json({ token, channel, uid, appId });
  } catch (err) {
    console.error('agora token err', err);
    return res.status(500).json({ message: '获取 token 失败' });
  }
});

router.get('/orders/:orderId', requireAuth, async (req, res) => {
  const orderId = parseInt(req.params.orderId, 10);
  if (Number.isNaN(orderId)) return res.status(400).json({ message: '订单不存在' });
  try {
    const rows = await query('SELECT * FROM consultations WHERE id = ?', [orderId]);
    const order = rows[0];
    if (!order) return res.status(404).json({ message: '订单不存在' });

    const isPatient = order.patient_id === req.user.id;
    const isDoctor = order.doctor_id === req.user.id;
    if (!isPatient && !isDoctor && req.user.role !== 'admin') {
      return res.status(403).json({ message: '无权限查看' });
    }
    if (order.created_at) order.created_at = new Date(order.created_at).toISOString();
    if (order.ended_at) order.ended_at = order.ended_at ? new Date(order.ended_at).toISOString() : null;
    if (order.updated_at) order.updated_at = order.updated_at ? new Date(order.updated_at).toISOString() : null;
    return res.json(order);
  } catch (err) {
    console.error('get order err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.patch('/orders/:orderId', requireAuth, async (req, res) => {
  const orderId = parseInt(req.params.orderId, 10);
  if (Number.isNaN(orderId)) return res.status(400).json({ message: '订单不存在' });
  const { status, reject_reason, diagnosis, medication_advice, lifestyle_advice, need_offline } = req.body;

  try {
    const rows = await query('SELECT * FROM consultations WHERE id = ?', [orderId]);
    const order = rows[0];
    if (!order) return res.status(404).json({ message: '订单不存在' });

    if (req.user.role !== 'doctor') {
      return res.status(403).json({ message: '仅医生可接诊/拒绝/结束' });
    }

    if (status === 'in_progress') {
      if (order.status !== 'pending') return res.status(400).json({ message: '订单状态不允许接诊' });
      await execute('UPDATE consultations SET doctor_id = ?, status = ?, updated_at = NOW() WHERE id = ?', [
        req.user.id,
        'in_progress',
        orderId
      ]);
      const docRow = await query('SELECT name FROM doctors WHERE id = ?', [req.user.id]);
      const docName = docRow[0]?.name || '医生';
      await createNotification({
        user_id: order.patient_id,
        role: 'patient',
        type: 'consultation',
        title: '医生已接诊',
        content: `${docName} 已接诊您的问诊（#${order.order_no}），请前往问诊室查看`,
        related_id: orderId
      });
    } else if (status === 'rejected') {
      if (order.doctor_id !== req.user.id) {
        return res.status(403).json({ message: '仅该问诊的接诊医生可拒绝' });
      }
      if (order.status === 'finished' || order.status === 'rejected') {
        return res.status(400).json({ message: '订单已结束，无法拒绝' });
      }
      await execute(
        'INSERT INTO consultation_rejections (order_id, doctor_id, reject_reason) VALUES (?, ?, ?)',
        [orderId, req.user.id, reject_reason || '']
      );
      await execute(
        'UPDATE consultations SET status = ?, reject_reason = ?, updated_at = NOW() WHERE id = ?',
        ['rejected', reject_reason ? String(reject_reason).trim() : null, orderId]
      );
      await createNotification({
        user_id: order.patient_id,
        role: 'patient',
        type: 'consultation',
        title: '问诊被拒绝',
        content: `您的问诊（#${order.order_no}）已被医生拒绝${reject_reason ? '，原因：' + reject_reason : ''}`,
        related_id: orderId
      });
    } else if (status === 'finished') {
      if (order.doctor_id !== req.user.id || order.status !== 'in_progress') {
        return res.status(400).json({ message: '仅接诊医生可结束问诊' });
      }
      await execute(
        'UPDATE consultations SET status = ?, ended_at = NOW(), diagnosis = ?, medication_advice = ?, lifestyle_advice = ?, need_offline = ?, updated_at = NOW() WHERE id = ?',
        [
          'finished',
          diagnosis ?? order.diagnosis,
          medication_advice ?? order.medication_advice,
          lifestyle_advice ?? order.lifestyle_advice,
          need_offline !== undefined ? need_offline : order.need_offline,
          orderId
        ]
      );
      await createNotification({
        user_id: order.patient_id,
        role: 'patient',
        type: 'consultation',
        title: '问诊已完成',
        content: `您的问诊（#${order.order_no}）已完成，请查看诊断建议`,
        related_id: orderId
      });
    } else {
      return res.status(400).json({ message: '无效操作' });
    }

    const updated = await query('SELECT * FROM consultations WHERE id = ?', [orderId]);
    const out = updated[0];
    if (out.created_at) out.created_at = new Date(out.created_at).toISOString();
    if (out.ended_at) out.ended_at = out.ended_at ? new Date(out.ended_at).toISOString() : null;
    if (out.updated_at) out.updated_at = out.updated_at ? new Date(out.updated_at).toISOString() : null;
    return res.json(out);
  } catch (err) {
    console.error('patch order err', err);
    return res.status(500).json({ message: '操作失败' });
  }
});

// 上传问诊图片或视频（需有订单权限）
router.post('/orders/:orderId/upload', requireAuth, upload.single('file'), async (req, res) => {
  const orderId = parseInt(req.params.orderId, 10);
  if (Number.isNaN(orderId)) return res.status(400).json({ message: '订单不存在' });
  if (!req.file) return res.status(400).json({ message: '请选择图片或视频文件' });

  try {
    const orderRows = await query('SELECT * FROM consultations WHERE id = ?', [orderId]);
    const order = orderRows[0];
    if (!order) return res.status(404).json({ message: '订单不存在' });
    if (order.status === 'finished' || order.status === 'rejected') {
      return res.status(400).json({ message: '问诊已结束，无法上传' });
    }
    const isPatient = order.patient_id === req.user.id;
    const isDoctor = order.doctor_id === req.user.id;
    if (!isPatient && !isDoctor) return res.status(403).json({ message: '无权限' });

    const url = `/uploads/consultation/${req.file.filename}`;
    return res.json({ url, filename: req.file.filename });
  } catch (err) {
    console.error('upload err', err);
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
    }
    return res.status(500).json({ message: '上传失败' });
  }
});

router.get('/orders/:orderId/messages', requireAuth, async (req, res) => {
  const orderId = parseInt(req.params.orderId, 10);
  if (Number.isNaN(orderId)) return res.status(400).json({ message: '订单不存在' });
  try {
    const orderRows = await query('SELECT * FROM consultations WHERE id = ?', [orderId]);
    const order = orderRows[0];
    if (!order) return res.status(404).json({ message: '订单不存在' });

    const isPatient = order.patient_id === req.user.id;
    const isDoctor = order.doctor_id === req.user.id;
    if (!isPatient && !isDoctor) return res.status(403).json({ message: '无权限' });

    const list = await query(
      'SELECT * FROM consultation_messages WHERE order_id = ? ORDER BY created_at ASC',
      [orderId]
    );
    list.forEach((m) => {
      if (m.created_at) m.created_at = new Date(m.created_at).toISOString();
    });
    return res.json(list);
  } catch (err) {
    console.error('list messages err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.post('/orders/:orderId/messages', requireAuth, async (req, res) => {
  const orderId = parseInt(req.params.orderId, 10);
  if (Number.isNaN(orderId)) return res.status(400).json({ message: '订单不存在' });
  const { content_type, content } = req.body;
  if (!content) return res.status(400).json({ message: '消息内容不能为空' });

  try {
    const orderRows = await query('SELECT * FROM consultations WHERE id = ?', [orderId]);
    const order = orderRows[0];
    if (!order) return res.status(404).json({ message: '订单不存在' });

    if (order.status === 'finished' || order.status === 'rejected') {
      return res.status(400).json({ message: '问诊已结束，无法发送消息' });
    }

    const isPatient = order.patient_id === req.user.id;
    const isDoctor = order.doctor_id === req.user.id;
    if (!isPatient && !isDoctor) return res.status(403).json({ message: '无权限' });

    const sender_role = req.user.role;
    const otherUserId = sender_role === 'patient' ? order.doctor_id : order.patient_id;
    const otherRole = sender_role === 'patient' ? 'doctor' : 'patient';
    if (otherUserId) {
      const senderRow = await query(
        sender_role === 'patient' ? 'SELECT name FROM patients WHERE id = ?' : 'SELECT name FROM doctors WHERE id = ?',
        [req.user.id]
      );
      const senderName = senderRow[0]?.name || (sender_role === 'patient' ? '患者' : '医生');
      const contentPreview = String(content || '').slice(0, 50);
      await createNotification({
        user_id: otherUserId,
        role: otherRole,
        type: 'consultation',
        title: '新问诊消息',
        content: `${senderName}：${contentPreview}`,
        related_id: orderId
      });
    }
    const [result] = await execute(
      'INSERT INTO consultation_messages (order_id, sender_role, content_type, content) VALUES (?, ?, ?, ?)',
      [orderId, sender_role, content_type || 'text', String(content).slice(0, 2000)]
    );
    const rows = await query('SELECT * FROM consultation_messages WHERE id = ?', [result.insertId]);
    const msg = rows[0];
    if (msg && msg.created_at) msg.created_at = new Date(msg.created_at).toISOString();
    return res.status(201).json(msg);
  } catch (err) {
    console.error('post message err', err);
    return res.status(500).json({ message: '发送失败' });
  }
});

module.exports = router;
