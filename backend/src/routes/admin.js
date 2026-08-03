/**
 * 管理员端 API（对接 MySQL）
 */
const express = require('express');
const { requireAuth, requireAdmin, requireSuperAdmin } = require('../middleware/auth');
const healthRouter = require('./health');
const doctorRouter = require('./doctor');
const medicineRouter = require('./medicine');
const { query, execute } = require('../db');
const { createNotification } = require('./notification');

const router = express.Router();
const getAllRecords = healthRouter.getAllRecords;
const getDoctorAdviceStats = doctorRouter.getDoctorAdviceStats;
const getMedicineListForAdmin = medicineRouter.getMedicineListForAdmin;
const getMedicineById = medicineRouter.getMedicineById;
const createMedicine = medicineRouter.createMedicine;
const updateMedicine = medicineRouter.updateMedicine;
const initSeedMedicines = medicineRouter.initSeedMedicines;
const getAllDrugConsultations = medicineRouter.getAllDrugConsultations;
const getDrugConsultationStats = medicineRouter.getDrugConsultationStats;

const patientLabel = (id) => `患者${id}`;
const doctorLabel = (id) => `医生${id}`;

async function appendLog(module, action, targetType, targetId, operatorId, extra = null) {
  await execute(
    'INSERT INTO operation_logs (user_id, module, action, target_type, target_id, extra, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
    [operatorId, module, action, targetType || null, targetId, extra ? JSON.stringify(extra) : null]
  );
}

async function getMetricsList() {
  const rows = await query('SELECT * FROM health_metrics ORDER BY id');
  return rows.map((m) => ({
    ...m,
    min: m.min,
    max: m.max,
    created_at: m.created_at ? new Date(m.created_at).toISOString() : null
  }));
}

/** 当前管理员信息（含 is_super、avatar_url，用于前端权限判断与展示） */
router.get('/me', requireAuth, requireAdmin, async (req, res) => {
  try {
    const rows = await query('SELECT id, name, is_super, avatar_url FROM admins WHERE id = ? AND status = ?', [req.user.id, 'enabled']);
    if (!rows.length) return res.status(404).json({ message: '管理员不存在' });
    const r = rows[0];
    return res.json({
      id: r.id,
      name: r.name,
      is_super: r.is_super === 1,
      avatar_url: r.avatar_url || null
    });
  } catch (err) {
    console.error('get admin me err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 更新当前管理员信息（昵称、头像 URL） */
router.patch('/me', requireAuth, requireAdmin, async (req, res) => {
  const { name, avatar_url } = req.body;
  const updates = [];
  const params = [];
  if (name !== undefined) {
    updates.push('name = ?');
    params.push(String(name).trim());
  }
  if (avatar_url !== undefined) {
    updates.push('avatar_url = ?');
    params.push(avatar_url === null || avatar_url === '' ? null : String(avatar_url).trim());
  }
  if (updates.length === 0) {
    return res.status(400).json({ message: '无有效更新字段' });
  }
  params.push(req.user.id);
  try {
    await execute(`UPDATE admins SET ${updates.join(', ')} WHERE id = ?`, params);
    const rows = await query('SELECT id, name, is_super, avatar_url FROM admins WHERE id = ?', [req.user.id]);
    const r = rows[0];
    return res.json({
      message: '更新成功',
      user: {
        id: r.id,
        name: r.name,
        is_super: r.is_super === 1,
        avatar_url: r.avatar_url || null
      }
    });
  } catch (err) {
    console.error('patch admin me err', err);
    return res.status(500).json({ message: '更新失败' });
  }
});

router.get('/health-metrics', requireAuth, requireAdmin, async (req, res) => {
  try {
    const list = await getMetricsList();
    return res.json(list);
  } catch (err) {
    console.error('get health-metrics err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.patch('/health-metrics/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { enabled } = req.body;
  if (Number.isNaN(id)) return res.status(404).json({ message: '指标不存在' });
  try {
    const rows = await query('SELECT * FROM health_metrics WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: '指标不存在' });
    await execute('UPDATE health_metrics SET enabled = ? WHERE id = ?', [enabled !== undefined ? (enabled ? 1 : 0) : rows[0].enabled, id]);
    await appendLog('health_metrics', 'update', 'health_metric', id, req.user.id, { enabled: enabled !== undefined ? enabled : rows[0].enabled });
    const updated = await query('SELECT * FROM health_metrics WHERE id = ?', [id]);
    const item = updated[0];
    if (item) item.created_at = item.created_at ? new Date(item.created_at).toISOString() : null;
    return res.json(item);
  } catch (err) {
    console.error('patch health-metric err', err);
    return res.status(500).json({ message: '操作失败' });
  }
});

router.post('/health-metrics', requireAuth, requireAdmin, async (req, res) => {
  const { id, key, name, unit, min, max, enabled } = req.body;
  if (!name || min == null || max == null) {
    return res.status(400).json({ message: '请填写名称、参考下限、参考上限' });
  }
  const numMin = Number(min);
  const numMax = Number(max);
  if (Number.isNaN(numMin) || Number.isNaN(numMax) || numMin >= numMax) {
    return res.status(400).json({ message: '参考区间无效' });
  }
  try {
    if (id != null && Number(id)) {
      const rows = await query('SELECT * FROM health_metrics WHERE id = ?', [Number(id)]);
      if (rows.length) {
        await execute(
          'UPDATE health_metrics SET `key` = ?, name = ?, unit = ?, `min` = ?, `max` = ?, enabled = ? WHERE id = ?',
          [key ?? rows[0].key, name, unit ?? rows[0].unit, numMin, numMax, enabled !== undefined ? (enabled ? 1 : 0) : rows[0].enabled, Number(id)]
        );
        await appendLog('health_metrics', 'update', 'health_metric', Number(id), req.user.id);
        const updated = await query('SELECT * FROM health_metrics WHERE id = ?', [Number(id)]);
        const item = updated[0];
        if (item) item.created_at = item.created_at ? new Date(item.created_at).toISOString() : null;
        return res.json(item);
      }
    }
    const metricKey = key || `metric_${Date.now()}`;
    const [result] = await execute(
      'INSERT INTO health_metrics (`key`, name, unit, `min`, `max`, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
      [metricKey, name, unit || '', numMin, numMax, enabled !== undefined ? (enabled ? 1 : 0) : 1]
    );
    await appendLog('health_metrics', 'create', 'health_metric', result.insertId, req.user.id);
    const inserted = await query('SELECT * FROM health_metrics WHERE id = ?', [result.insertId]);
    const item = inserted[0];
    if (item) item.created_at = item.created_at ? new Date(item.created_at).toISOString() : null;
    return res.status(201).json(item);
  } catch (err) {
    console.error('post health-metric err', err);
    return res.status(500).json({ message: '保存失败' });
  }
});

router.get('/health-stats', requireAuth, requireAdmin, async (req, res) => {
  try {
    const allRecords = await getAllRecords();
    const totalRecords = allRecords.length;
    const metricsList = await getMetricsList();
    const enabledMetrics = metricsList.filter((m) => m.enabled);
    let abnormalCount = 0;
    for (const r of allRecords) {
      let out = false;
      for (const m of enabledMetrics) {
        const v = r[m.key];
        if (v != null && (Number(v) < m.min || Number(v) > m.max)) {
          out = true;
          break;
        }
      }
      if (out) abnormalCount += 1;
    }
    const abnormalRatio = totalRecords > 0 ? ((abnormalCount / totalRecords) * 100).toFixed(1) : 0;
    return res.json({
      totalRecords,
      abnormalCount,
      abnormalRatio: Number(abnormalRatio)
    });
  } catch (err) {
    console.error('health-stats err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/doctor-advice-stats', requireAuth, requireAdmin, async (req, res) => {
  try {
    const list = await getDoctorAdviceStats();
    return res.json(list);
  } catch (err) {
    console.error('doctor-advice-stats err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/drugs', requireAuth, requireAdmin, async (req, res) => {
  try {
    const list = await getMedicineListForAdmin();
    return res.json(list);
  } catch (err) {
    console.error('get drugs err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.post('/drugs', requireAuth, requireAdmin, async (req, res) => {
  try {
    const record = await createMedicine(req.body);
    await appendLog('drug', 'create', 'drug', record.id, req.user.id);
    return res.status(201).json(record);
  } catch (err) {
    return res.status(400).json({ message: err.message || '新增失败' });
  }
});

router.patch('/drugs/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '无效的药品 ID' });
  try {
    const updated = await updateMedicine(id, req.body);
    if (!updated) return res.status(404).json({ message: '药品不存在' });
    const action = req.body.enabled !== undefined ? (req.body.enabled ? 'enable' : 'disable') : 'update';
    await appendLog('drug', action, 'drug', id, req.user.id);
    return res.json(updated);
  } catch (err) {
    console.error('patch drug err', err);
    return res.status(500).json({ message: '操作失败' });
  }
});

router.post('/drugs/init-seed', requireAuth, requireAdmin, async (req, res) => {
  try {
    const result = await initSeedMedicines();
    await appendLog('drug', 'init_seed', 'drug', null, req.user.id, { inserted: result.inserted });
    return res.json(result);
  } catch (err) {
    console.error('init-seed drugs err', err);
    return res.status(500).json({ message: err.message || '初始化失败' });
  }
});

router.post('/drugs/import', requireAuth, requireAdmin, async (req, res) => {
  const { medicines: list } = req.body;
  if (!Array.isArray(list) || list.length === 0) {
    return res.status(400).json({ message: '请上传有效的药品数据' });
  }
  if (list.length > 200) {
    return res.status(400).json({ message: '单次导入不超过 200 条' });
  }
  try {
    let inserted = 0;
    for (const m of list) {
      const name = m.name != null ? String(m.name).trim() : '';
      if (!name) continue;
      try {
        await execute(
          `INSERT INTO medicines (name, spec, description, efficacy, usage_info, adverse_effects, contraindications, is_prescription, manufacturer, enabled, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
          [
            name,
            m.spec != null ? String(m.spec).trim() : '',
            m.description != null ? String(m.description).trim() : '',
            m.efficacy != null ? String(m.efficacy).trim() : '',
            m.usage_info != null ? String(m.usage_info).trim() : '',
            m.adverse_effects != null ? String(m.adverse_effects).trim() : '',
            m.contraindications != null ? String(m.contraindications).trim() : '',
            m.is_prescription === 1 || m.is_prescription === true || m.is_prescription === '1' || String(m.is_prescription).toLowerCase() === '是' ? 1 : 0,
            m.manufacturer != null ? String(m.manufacturer).trim() : ''
          ]
        );
        inserted += 1;
      } catch (e) {
        if (e.code !== 'ER_DUP_ENTRY') console.error('import drug row err', e);
      }
    }
    await appendLog('drug', 'import', 'drug', null, req.user.id, { count: list.length, inserted });
    return res.json({ imported: inserted, total: list.length, message: `成功导入 ${inserted}/${list.length} 条` });
  } catch (err) {
    console.error('import drugs err', err);
    return res.status(500).json({ message: err.message || '导入失败' });
  }
});

router.get('/drug-consultations/stats', requireAuth, requireAdmin, async (req, res) => {
  try {
    const stats = await getDrugConsultationStats();
    return res.json(stats);
  } catch (err) {
    console.error('drug-consultations stats err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/drug-consultations', requireAuth, requireAdmin, async (req, res) => {
  const { status, startDate, endDate } = req.query;
  try {
    let list = await getAllDrugConsultations();
    if (status === 'pending' || status === 'replied') list = list.filter((c) => c.status === status);
    if (startDate && String(startDate).trim()) {
      const start = new Date(String(startDate).trim());
      if (!Number.isNaN(start.getTime())) list = list.filter((c) => new Date(c.created_at) >= start);
    }
    if (endDate && String(endDate).trim()) {
      const end = new Date(String(endDate).trim());
      if (!Number.isNaN(end.getTime())) list = list.filter((c) => new Date(c.created_at) <= end);
    }
    list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const result = list.map((c) => ({
      id: c.id,
      patient_label: patientLabel(c.patient_id),
      doctor_label: c.doctor_id != null ? doctorLabel(c.doctor_id) : null,
      medicine_name: c.medicine_name,
      question: c.question,
      reply: c.reply,
      status: c.status,
      created_at: c.created_at,
      replied_at: c.replied_at
    }));
    return res.json(result);
  } catch (err) {
    console.error('get drug-consultations err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/operation-logs', requireAuth, requireAdmin, async (req, res) => {
  const { module: mod, action, page = 1, pageSize = 20 } = req.query;
  try {
    let whereClause = 'WHERE 1=1';
    const params = [];
    if (mod && String(mod).trim()) {
      whereClause += ' AND module = ?';
      params.push(String(mod).trim());
    }
    if (action && String(action).trim()) {
      whereClause += ' AND action = ?';
      params.push(String(action).trim());
    }
    const countRows = await query('SELECT COUNT(*) AS total FROM operation_logs ' + whereClause, params);
    const total = countRows[0]?.total ?? 0;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const size = Math.min(100, Math.max(1, parseInt(pageSize, 10) || 20));
    const list = await query(
      'SELECT * FROM operation_logs ' + whereClause + ' ORDER BY id DESC LIMIT ? OFFSET ?',
      [...params, size, (pageNum - 1) * size]
    );
    list.forEach((l) => {
      l.created_at = l.created_at ? new Date(l.created_at).toISOString() : null;
    });
    return res.json({
      list,
      total,
      page: pageNum,
      pageSize: size
    });
  } catch (err) {
    console.error('get operation-logs err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 数据统计：概览、趋势、类型占比 */
router.get('/statistics', requireAuth, requireAdmin, async (req, res) => {
  try {
    // 1. 概览
    const userTotalRows = await query(
      "SELECT COUNT(*) AS n FROM patients WHERE status = 'enabled'"
    );
    const doctorTotalRows = await query(
      "SELECT COUNT(*) AS n FROM doctors WHERE status = 'enabled'"
    );
    const orderTotalRows = await query('SELECT COUNT(*) AS n FROM consultations');
    const todayOrdersRows = await query(
      'SELECT COUNT(*) AS n FROM consultations WHERE DATE(created_at) = CURDATE()'
    );
    const userTotalR = userTotalRows[0];
    const doctorTotalR = doctorTotalRows[0];
    const orderTotalR = orderTotalRows[0];
    const todayOrdersR = todayOrdersRows[0];

    // 2. 近 30 天趋势（按日汇总，补全无数据日期为 0）
    const trendRows = await query(
      `SELECT DATE(created_at) AS d, COUNT(*) AS cnt FROM consultations
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY DATE(created_at) ORDER BY d`
    );
    const toYMD = (val) => {
      if (!val) return null;
      if (val instanceof Date) return val.toISOString().slice(0, 10);
      const s = String(val);
      return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
    };
    const trendMap = Object.fromEntries(
      trendRows
        .map((r) => [toYMD(r.d), Number(r.cnt ?? 0)])
        .filter(([d]) => d)
    );
    const trend = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${day}`;
      trend.push({
        date: dateStr.slice(5),
        count: trendMap[dateStr] ?? 0
      });
    }

    // 3. 问诊类型占比（channel: text/audio/video）
    const typeRows = await query(
      'SELECT channel, COUNT(*) AS value FROM consultations GROUP BY channel'
    );
    const typeLabel = { text: '图文', audio: '语音', video: '视频' };
    const typeDistribution = typeRows.map((r) => ({
      type: typeLabel[r.channel] || r.channel,
      value: Number(r.value ?? 0)
    }));

    return res.json({
      overview: {
        userTotal: Number(userTotalR?.n ?? 0),
        doctorTotal: Number(doctorTotalR?.n ?? 0),
        orderTotal: Number(orderTotalR?.n ?? 0),
        todayOrders: Number(todayOrdersR?.n ?? 0)
      },
      trend,
      typeDistribution
    });
  } catch (err) {
    console.error('get admin statistics err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 问诊订单管理：分页、筛选 */
router.get('/orders', requireAuth, requireAdmin, async (req, res) => {
  try {
    const adminRows = await query('SELECT id FROM admins WHERE id = ? AND status = ?', [req.user.id, 'enabled']);
    if (!adminRows.length) {
      return res.status(403).json({ message: '管理员账号无效或已禁用，请重新登录' });
    }
    const { page = 1, pageSize = 10, orderNo, status, channel, startDate, endDate } = req.query;
    let sql =
      `SELECT c.id, c.order_no, c.patient_id, c.doctor_id, c.channel, c.status, c.main_symptom, c.diagnosis,
              c.summary, c.has_prescription, c.created_at, c.ended_at,
              p.name AS patient_name, d.name AS doctor_name
       FROM consultations c
       LEFT JOIN patients p ON c.patient_id = p.id
       LEFT JOIN doctors d ON c.doctor_id = d.id
       WHERE 1=1`;
    const params = [];
    if (orderNo && String(orderNo).trim()) {
      sql += ' AND c.order_no LIKE ?';
      params.push('%' + String(orderNo).trim() + '%');
    }
    if (status && ['pending', 'in_progress', 'finished', 'rejected'].includes(status)) {
      sql += ' AND c.status = ?';
      params.push(status);
    }
    if (channel && ['text', 'audio', 'video'].includes(channel)) {
      sql += ' AND c.channel = ?';
      params.push(channel);
    }
    if (startDate && String(startDate).trim()) {
      sql += ' AND c.created_at >= ?';
      params.push(String(startDate).trim() + ' 00:00:00');
    }
    if (endDate && String(endDate).trim()) {
      sql += ' AND c.created_at <= ?';
      params.push(String(endDate).trim() + ' 23:59:59');
    }
    const wherePart = sql.match(/WHERE 1=1[\s\S]*?(?=ORDER BY|$)/);
    const whereClause = wherePart ? wherePart[0].replace('WHERE 1=1', '').trim() : '';
    const countParams = [...params];
    const countRows = await query(
      'SELECT COUNT(*) AS total FROM consultations c WHERE 1=1' + (whereClause ? ' ' + whereClause : ''),
      countParams
    );
    const total = Number(countRows[0]?.total ?? 0) || 0;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const size = Math.min(100, Math.max(1, parseInt(pageSize, 10) || 10));
    const offset = (pageNum - 1) * size;
    sql += ` ORDER BY c.created_at DESC LIMIT ${size} OFFSET ${offset}`;
    const rows = await query(sql, params);
    const list = rows.map((r) => {
      const summary = r.summary || r.main_symptom || r.diagnosis || '';
      return {
        id: r.id,
        order_no: r.order_no,
        patientName: r.patient_name || '',
        doctorName: r.doctor_name || null,
        type: r.channel,
        status: r.status,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
        summary: summary.length > 100 ? summary.slice(0, 100) + '...' : summary,
        hasPrescription: !!(r.has_prescription === 1 || r.has_prescription === true)
      };
    });
    return res.json({ list, total });
  } catch (err) {
    console.error('get admin orders err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 问诊订单详情 */
router.get('/orders/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '参数无效' });
  try {
    const rows = await query(
      `SELECT c.*, p.name AS patient_name, d.name AS doctor_name
       FROM consultations c
       LEFT JOIN patients p ON c.patient_id = p.id
       LEFT JOIN doctors d ON c.doctor_id = d.id
       WHERE c.id = ?`,
      [id]
    );
    const r = rows[0];
    if (!r) return res.status(404).json({ message: '订单不存在' });
    const summary = r.summary || r.main_symptom || r.diagnosis || '';
    const order = {
      id: r.id,
      order_no: r.order_no,
      patientName: r.patient_name || '',
      doctorName: r.doctor_name || null,
      type: r.channel,
      status: r.status,
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
      ended_at: r.ended_at ? new Date(r.ended_at).toISOString() : null,
      main_symptom: r.main_symptom,
      diagnosis: r.diagnosis,
      medication_advice: r.medication_advice,
      summary: summary,
      hasPrescription: !!(r.has_prescription === 1 || r.has_prescription === true)
    };
    return res.json(order);
  } catch (err) {
    console.error('get admin order detail err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 用户管理：合并 patients / doctors / admins 列表 */
router.get('/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [patients, doctors, admins] = await Promise.all([
      query('SELECT id, username, name, phone, email, status, created_at FROM patients ORDER BY id'),
      query(
        `SELECT d.id, d.username, d.name, d.phone, d.email, d.status, d.created_at,
                dp.department, dp.intro
         FROM doctors d
         LEFT JOIN doctor_profiles dp ON dp.user_id = d.id
         ORDER BY d.id`
      ),
      query('SELECT id, username, name, phone, email, status, is_super, created_at FROM admins ORDER BY id')
    ]);
    const list = [
      ...(patients || []).map((r) => ({ ...r, role: 'patient' })),
      ...(doctors || []).map((r) => ({ ...r, role: 'doctor', department: r.department || null, intro: r.intro || null })),
      ...(admins || []).map((r) => ({ ...r, role: 'admin', is_super: r.is_super === 1 }))
    ].map((r) => ({
      id: r.id,
      username: r.username,
      name: r.name,
      phone: r.phone || null,
      email: r.email || null,
      status: r.status,
      role: r.role,
      is_super: r.is_super,
      department: r.department,
      intro: r.intro,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : null
    }));
    list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    return res.json(list);
  } catch (err) {
    console.error('get users err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 医生资质审核：待审核列表（doctor_profiles status=pending JOIN doctors） */
router.get('/doctor-applications', requireAuth, requireAdmin, async (req, res) => {
  try {
    const rows = await query(
      `SELECT dp.id, dp.user_id AS doctor_id, dp.department, dp.title, dp.hospital, dp.hospital_address,
              dp.license_number, dp.license_image_url, dp.license_image_urls, dp.status, dp.applied_at, dp.audit_remark, dp.intro,
              d.name, d.phone, d.username
       FROM doctor_profiles dp
       JOIN doctors d ON d.id = dp.user_id
       WHERE dp.status = 'pending'
       ORDER BY dp.applied_at DESC`
    );
    const list = rows.map((r) => ({
      id: r.id,
      doctor_id: r.doctor_id,
      name: r.name,
      phone: r.phone,
      username: r.username,
      department: r.department,
      title: r.title,
      hospital: r.hospital,
      hospital_address: r.hospital_address,
      license_number: r.license_number,
      license_image_url: r.license_image_url,
      license_image_urls: r.license_image_urls ? (typeof r.license_image_urls === 'string' ? JSON.parse(r.license_image_urls) : r.license_image_urls) : null,
      status: r.status,
      applied_at: r.applied_at ? new Date(r.applied_at).toISOString() : null,
      audit_remark: r.audit_remark,
      intro: r.intro || null
    }));
    return res.json(list);
  } catch (err) {
    console.error('get doctor-applications err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 医生资质审核：通过/驳回 */
router.patch('/doctor-applications/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { status, audit_remark } = req.body;
  if (Number.isNaN(id)) return res.status(400).json({ message: '参数无效' });
  if (status !== 'approved' && status !== 'rejected') {
    return res.status(400).json({ message: 'status 须为 approved 或 rejected' });
  }
  if (status === 'rejected' && (!audit_remark || !String(audit_remark).trim())) {
    return res.status(400).json({ message: '驳回时请填写审核意见' });
  }
  try {
    const rows = await query('SELECT user_id FROM doctor_profiles WHERE id = ? AND status = ?', [id, 'pending']);
    if (!rows.length) return res.status(404).json({ message: '申请不存在或已处理' });
    const doctorId = rows[0].user_id;
    await execute(
      'UPDATE doctor_profiles SET status = ?, audit_remark = ?, audited_at = NOW(), audited_by = ? WHERE id = ?',
      [status, audit_remark ? String(audit_remark).trim() : null, req.user.id, id]
    );
    if (status === 'approved') {
      await execute('UPDATE doctors SET status = ? WHERE id = ?', ['enabled', doctorId]);
    }
    await appendLog('doctor_application', status === 'approved' ? 'approve' : 'reject', 'doctor_profile', id, req.user.id, { status, audit_remark: audit_remark ? String(audit_remark).trim() : null });
    await createNotification({
      user_id: doctorId,
      role: 'doctor',
      type: 'audit',
      title: status === 'approved' ? '资质审核已通过' : '资质审核未通过',
      content: status === 'approved'
        ? '您的医生资质审核已通过，现在可以开始接诊了'
        : `您的医生资质审核未通过，原因：${audit_remark || '未通过'}`,
      related_id: id
    });
    return res.json({ message: status === 'approved' ? '已通过' : '已驳回' });
  } catch (err) {
    console.error('patch doctor-application err', err);
    return res.status(500).json({ message: '操作失败' });
  }
});

/** 管理员申请审核：待审核列表（仅终极管理员） */
router.get('/admin-applications', requireAuth, requireAdmin, requireSuperAdmin, async (req, res) => {
  try {
    const rows = await query(
      "SELECT id, username, name, phone, status, created_at FROM admins WHERE status = 'pending' ORDER BY created_at DESC"
    );
    const list = rows.map((r) => ({
      ...r,
      applied_at: r.created_at ? new Date(r.created_at).toISOString() : null,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : null
    }));
    return res.json(list);
  } catch (err) {
    console.error('get admin-applications err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 管理员申请审核：通过/驳回（仅终极管理员） */
router.patch('/admin-applications/:id', requireAuth, requireAdmin, requireSuperAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { status } = req.body;
  if (Number.isNaN(id)) return res.status(400).json({ message: '参数无效' });
  if (status !== 'enabled' && status !== 'disabled') {
    return res.status(400).json({ message: 'status 须为 enabled 或 disabled' });
  }
  if (id === req.user.id) {
    return res.status(400).json({ message: '不能审核自己的申请' });
  }
  try {
    const rows = await query('SELECT id FROM admins WHERE id = ? AND status = ?', [id, 'pending']);
    if (!rows.length) return res.status(404).json({ message: '申请不存在或已处理' });
    await execute('UPDATE admins SET status = ? WHERE id = ?', [status, id]);
    await appendLog('admin_application', status === 'enabled' ? 'approve' : 'reject', 'admin', id, req.user.id, { status });
    await createNotification({
      user_id: id,
      role: 'admin',
      type: 'audit',
      title: status === 'enabled' ? '管理员申请已通过' : '管理员申请未通过',
      content: status === 'enabled' ? '您的管理员申请已通过，现在可以登录管理后台' : '您的管理员申请未通过',
      related_id: id
    });
    return res.json({ message: status === 'enabled' ? '已通过' : '已驳回' });
  } catch (err) {
    console.error('patch admin-application err', err);
    return res.status(500).json({ message: '操作失败' });
  }
});

/** 用户管理：启用/禁用（按角色更新对应表；管理管理员时仅终极管理员可操作） */
const USER_TABLE = { patient: 'patients', doctor: 'doctors', admin: 'admins' };
router.patch('/users/:role/:id', requireAuth, requireAdmin, async (req, res) => {
  const role = req.params.role;
  const id = parseInt(req.params.id, 10);
  const { status } = req.body;
  const table = USER_TABLE[role];
  if (!table || Number.isNaN(id)) {
    return res.status(400).json({ message: '参数无效' });
  }
  if (status !== 'enabled' && status !== 'disabled') {
    return res.status(400).json({ message: '状态须为 enabled 或 disabled' });
  }
  try {
    if (role === 'admin') {
      const superRows = await query('SELECT is_super FROM admins WHERE id = ? AND status = ?', [req.user.id, 'enabled']);
      if (!superRows.length || !superRows[0].is_super) {
        return res.status(403).json({ message: '仅终极管理员可管理其他管理员' });
      }
      const targetRows = await query('SELECT is_super FROM admins WHERE id = ?', [id]);
      if (targetRows.length && targetRows[0].is_super) {
        return res.status(400).json({ message: '不可禁用终极管理员' });
      }
    }
    const rows = await query(`SELECT id FROM ${table} WHERE id = ?`, [id]);
    if (!rows.length) return res.status(404).json({ message: '用户不存在' });
    await execute(`UPDATE ${table} SET status = ? WHERE id = ?`, [status, id]);
    await appendLog('user', status === 'enabled' ? 'enable' : 'disable', role, id, req.user.id, { role, status });
    return res.json({ message: status === 'enabled' ? '已启用' : '已禁用' });
  } catch (err) {
    console.error('patch user status err', err);
    return res.status(500).json({ message: '操作失败' });
  }
});

module.exports = router;
