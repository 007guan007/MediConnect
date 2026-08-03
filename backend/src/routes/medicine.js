/**
 * 药品与药品咨询 API（对接 MySQL）
 */
const express = require('express');
const { requireAuth, requirePatient, requireDoctor } = require('../middleware/auth');
const consultationRouter = require('./consultation');
const { query, execute } = require('../db');

const router = express.Router();
const getPatientIdsByDoctor = consultationRouter.getPatientIdsByDoctor;

const patientLabel = (patientId) => `患者${patientId}`;

async function getMedicineList(keyword, isPrescription) {
  let sql = 'SELECT * FROM medicines WHERE enabled = 1';
  const params = [];
  if (keyword && String(keyword).trim()) {
    sql += ' AND name LIKE ?';
    params.push('%' + String(keyword).trim() + '%');
  }
  if (isPrescription !== undefined && isPrescription !== null && isPrescription !== '') {
    const v = String(isPrescription);
    if (v === '1' || v === 'true') {
      sql += ' AND is_prescription = 1';
    } else if (v === '0' || v === 'false') {
      sql += ' AND is_prescription = 0';
    }
  }
  sql += ' ORDER BY name';
  const rows = await query(sql, params);
  return rows.map((m) => ({ ...m, created_at: m.created_at ? new Date(m.created_at).toISOString() : null }));
}

async function getMedicineListForAdmin() {
  const rows = await query('SELECT * FROM medicines ORDER BY id');
  return rows.map((m) => ({ ...m, created_at: m.created_at ? new Date(m.created_at).toISOString() : null }));
}

async function getMedicineById(id) {
  const numId = typeof id === 'number' ? id : parseInt(id, 10);
  if (Number.isNaN(numId)) return null;
  const rows = await query('SELECT * FROM medicines WHERE id = ?', [numId]);
  const m = rows[0];
  if (!m) return null;
  return { ...m, created_at: m.created_at ? new Date(m.created_at).toISOString() : null };
}

async function createMedicine(body) {
  const name = body.name != null ? String(body.name).trim() : '';
  if (!name) throw new Error('药品名称不能为空');
  const [result] = await execute(
    `INSERT INTO medicines (name, spec, description, efficacy, usage_info, adverse_effects, contraindications, is_prescription, manufacturer, enabled, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
    [
      name,
      body.spec != null ? String(body.spec) : '',
      body.efficacy != null ? String(body.efficacy) : body.description || '',
      body.efficacy != null ? String(body.efficacy) : '',
      body.usage_info != null ? String(body.usage_info) : '',
      body.adverse_effects != null ? String(body.adverse_effects) : '',
      body.contraindications != null ? String(body.contraindications) : '',
      body.is_prescription !== undefined && body.is_prescription !== null ? (Number(body.is_prescription) ? 1 : 0) : 0,
      body.manufacturer != null ? String(body.manufacturer) : ''
    ]
  );
  return getMedicineById(result.insertId);
}

async function updateMedicine(id, body) {
  const numId = typeof id === 'number' ? id : parseInt(id, 10);
  if (Number.isNaN(numId)) return null;
  const existing = await getMedicineById(numId);
  if (!existing) return null;

  const updates = [];
  const params = [];
  if (body.name !== undefined) { updates.push('name = ?'); params.push(String(body.name).trim() || existing.name); }
  if (body.spec !== undefined) { updates.push('spec = ?'); params.push(String(body.spec)); }
  if (body.efficacy !== undefined) { updates.push('efficacy = ?'); params.push(String(body.efficacy)); }
  if (body.description !== undefined) { updates.push('description = ?'); params.push(String(body.description)); }
  if (body.usage_info !== undefined) { updates.push('usage_info = ?'); params.push(String(body.usage_info)); }
  if (body.adverse_effects !== undefined) { updates.push('adverse_effects = ?'); params.push(String(body.adverse_effects)); }
  if (body.contraindications !== undefined) { updates.push('contraindications = ?'); params.push(String(body.contraindications)); }
  if (body.is_prescription !== undefined) { updates.push('is_prescription = ?'); params.push(Number(body.is_prescription) ? 1 : 0); }
  if (body.manufacturer !== undefined) { updates.push('manufacturer = ?'); params.push(String(body.manufacturer)); }
  if (body.enabled !== undefined) { updates.push('enabled = ?'); params.push(body.enabled ? 1 : 0); }

  if (updates.length === 0) return existing;
  params.push(numId);
  await execute('UPDATE medicines SET ' + updates.join(', ') + ', updated_at = NOW() WHERE id = ?', params);
  return getMedicineById(numId);
}

async function getAllDrugConsultations() {
  const rows = await query('SELECT * FROM drug_consultations ORDER BY created_at DESC');
  return rows.map((c) => ({
    ...c,
    created_at: c.created_at ? new Date(c.created_at).toISOString() : null,
    replied_at: c.replied_at ? new Date(c.replied_at).toISOString() : null
  }));
}

async function getDrugConsultationStats() {
  const all = await query('SELECT id, status, created_at, replied_at FROM drug_consultations');
  const total = all.length;
  const replied = all.filter((c) => c.status === 'replied' && c.replied_at && c.created_at);
  const repliedCount = replied.length;
  const replyRate = total > 0 ? Math.round((repliedCount / total) * 10000) / 100 : 0;
  let avgResponseTimeMinutes = 0;
  if (replied.length > 0) {
    const totalMs = replied.reduce((sum, c) => {
      const ms = new Date(c.replied_at).getTime() - new Date(c.created_at).getTime();
      return sum + ms;
    }, 0);
    avgResponseTimeMinutes = Math.round((totalMs / replied.length) / 60000 * 100) / 100;
  }
  return { total, repliedCount, replyRate, avgResponseTimeMinutes };
}

router.get('/medicines', async (req, res) => {
  try {
    const { keyword, is_prescription: isPrescription } = req.query;
    const list = await getMedicineList(keyword, isPrescription);
    return res.json(list);
  } catch (err) {
    console.error('list medicines err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/medicines/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '药品不存在' });
  try {
    const medicine = await getMedicineById(id);
    if (!medicine) return res.status(404).json({ message: '药品不存在' });
    return res.json(medicine);
  } catch (err) {
    console.error('get medicine err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.post('/drug-consultations', requireAuth, requirePatient, async (req, res) => {
  const { medicine_id, question } = req.body;
  const medicineId = medicine_id != null ? parseInt(medicine_id, 10) : NaN;
  if (Number.isNaN(medicineId)) return res.status(400).json({ message: '请选择有效药品' });
  if (!question || !String(question).trim()) return res.status(400).json({ message: '请填写咨询内容' });

  try {
    const medRows = await query('SELECT id, name, enabled FROM medicines WHERE id = ?', [medicineId]);
    const medicine = medRows[0];
    if (!medicine) return res.status(400).json({ message: '请选择有效药品' });
    if (medicine.enabled === 0) return res.status(400).json({ message: '该药品已下架' });

    const [result] = await execute(
      'INSERT INTO drug_consultations (patient_id, medicine_id, medicine_name, question, status, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [req.user.id, medicineId, medicine.name, String(question).trim().slice(0, 2000), 'pending']
    );
    const rows = await query('SELECT * FROM drug_consultations WHERE id = ?', [result.insertId]);
    const record = rows[0];
    if (record) record.created_at = record.created_at ? new Date(record.created_at).toISOString() : null;
    return res.status(201).json(record);
  } catch (err) {
    console.error('create drug consultation err', err);
    return res.status(500).json({ message: '提交失败' });
  }
});

router.get('/drug-consultations', requireAuth, async (req, res) => {
  try {
    const rows = await query(
      'SELECT * FROM drug_consultations WHERE patient_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    rows.forEach((c) => {
      c.created_at = c.created_at ? new Date(c.created_at).toISOString() : null;
      c.replied_at = c.replied_at ? new Date(c.replied_at).toISOString() : null;
    });
    return res.json(rows);
  } catch (err) {
    console.error('list drug consultations err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/drug-consultations/:id', requireAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '咨询不存在' });
  try {
    const rows = await query('SELECT * FROM drug_consultations WHERE id = ?', [id]);
    const record = rows[0];
    if (!record) return res.status(404).json({ message: '咨询不存在' });
    if (record.patient_id !== req.user.id) return res.status(403).json({ message: '无权限查看' });
    record.created_at = record.created_at ? new Date(record.created_at).toISOString() : null;
    record.replied_at = record.replied_at ? new Date(record.replied_at).toISOString() : null;
    return res.json(record);
  } catch (err) {
    console.error('get drug consultation err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

async function isAuthorizedForDoctor(doctorId, patientId) {
  const ids = await getPatientIdsByDoctor(doctorId);
  return ids.includes(patientId);
}

router.get('/doctor/drug-consultations', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const { status } = req.query;
  try {
    const patientIds = await getPatientIdsByDoctor(doctorId);
    if (patientIds.length === 0) return res.json([]);
    const placeholders = patientIds.map(() => '?').join(',');
    let sql = 'SELECT * FROM drug_consultations WHERE patient_id IN (' + placeholders + ')';
    const params = [...patientIds];
    if (status === 'pending' || status === 'replied') {
      sql += ' AND status = ?';
      params.push(status);
    }
    sql += ' ORDER BY created_at DESC';
    const rows = await query(sql, params);
    const result = rows.map((c) => ({
      ...c,
      patient_label: patientLabel(c.patient_id),
      created_at: c.created_at ? new Date(c.created_at).toISOString() : null,
      replied_at: c.replied_at ? new Date(c.replied_at).toISOString() : null
    }));
    return res.json(result);
  } catch (err) {
    console.error('doctor list drug consultations err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.get('/doctor/drug-consultations/:id', requireAuth, requireDoctor, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '咨询不存在' });
  try {
    const rows = await query('SELECT * FROM drug_consultations WHERE id = ?', [id]);
    const record = rows[0];
    if (!record) return res.status(404).json({ message: '咨询不存在' });
    const ok = await isAuthorizedForDoctor(req.user.id, record.patient_id);
    if (!ok) return res.status(403).json({ message: '仅可查看已接诊患者的咨询' });
    const medicine = await getMedicineById(record.medicine_id);
    record.patient_label = patientLabel(record.patient_id);
    record.medicine = medicine;
    record.created_at = record.created_at ? new Date(record.created_at).toISOString() : null;
    record.replied_at = record.replied_at ? new Date(record.replied_at).toISOString() : null;
    return res.json(record);
  } catch (err) {
    console.error('doctor get drug consultation err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.post('/doctor/drug-consultations/reply', requireAuth, requireDoctor, async (req, res) => {
  const doctorId = req.user.id;
  const { id: consultId, reply: replyText, suggest_offline } = req.body;
  const id = consultId != null ? parseInt(consultId, 10) : NaN;
  if (Number.isNaN(id)) return res.status(404).json({ message: '咨询不存在' });

  try {
    const rows = await query('SELECT * FROM drug_consultations WHERE id = ?', [id]);
    const record = rows[0];
    if (!record) return res.status(404).json({ message: '咨询不存在' });
    const ok = await isAuthorizedForDoctor(doctorId, record.patient_id);
    if (!ok) return res.status(403).json({ message: '仅可回复已接诊患者的咨询' });
    if (record.status !== 'pending') return res.status(400).json({ message: '该咨询已回复' });
    if (!replyText || !String(replyText).trim()) return res.status(400).json({ message: '请填写回复内容' });

    await execute(
      'UPDATE drug_consultations SET reply = ?, status = ?, replied_at = NOW(), doctor_id = ?, suggest_offline = ? WHERE id = ?',
      [String(replyText).trim().slice(0, 2000), 'replied', doctorId, suggest_offline ? 1 : 0, id]
    );
    const updated = await query('SELECT * FROM drug_consultations WHERE id = ?', [id]);
    const out = updated[0];
    out.created_at = out.created_at ? new Date(out.created_at).toISOString() : null;
    out.replied_at = out.replied_at ? new Date(out.replied_at).toISOString() : null;
    return res.json(out);
  } catch (err) {
    console.error('reply drug consultation err', err);
    return res.status(500).json({ message: '回复失败' });
  }
});

const SEED_MEDICINES = [
  { name: '阿莫西林胶囊', spec: '0.25g*24粒', description: '广谱青霉素类抗菌药', efficacy: '用于敏感菌所致感染，如呼吸道、泌尿生殖道、皮肤软组织感染等', usage_info: '口服，一次0.5g，每6~8小时1次', adverse_effects: '恶心、呕吐、腹泻、皮疹等', contraindications: '青霉素过敏者禁用', is_prescription: 1, manufacturer: '某制药有限公司' },
  { name: '布洛芬缓释胶囊', spec: '0.3g*20粒', description: '非甾体抗炎药', efficacy: '用于缓解轻至中度疼痛及发热，如头痛、关节痛、痛经等', usage_info: '口服，一次1粒，一日2次', adverse_effects: '胃肠道不适、头晕等', contraindications: '对本品过敏者、孕妇及哺乳期妇女禁用', is_prescription: 0, manufacturer: '某药业有限公司' },
  { name: '对乙酰氨基酚片', spec: '0.5g*24片', description: '解热镇痛药', efficacy: '用于普通感冒或流感引起的发热，以及缓解轻至中度疼痛', usage_info: '口服，一次1片，若持续发热可间隔4~6小时重复用药', adverse_effects: '偶见恶心、皮疹', contraindications: '严重肝肾功能不全者禁用', is_prescription: 0, manufacturer: '某医药集团' },
  { name: '头孢克肟分散片', spec: '0.1g*6片', description: '第三代头孢菌素', efficacy: '用于敏感菌所致的急性支气管炎、肺炎、泌尿系统感染等', usage_info: '口服，成人一次0.1~0.2g，一日2次', adverse_effects: '腹泻、恶心、皮疹等', contraindications: '对头孢菌素类过敏者禁用', is_prescription: 1, manufacturer: '某制药股份有限公司' },
  { name: '奥美拉唑肠溶胶囊', spec: '20mg*14粒', description: '质子泵抑制剂', efficacy: '用于胃酸过多引起的烧心和反酸症状的短期缓解', usage_info: '口服，一次20mg，一日1次', adverse_effects: '头痛、腹泻、腹痛等', contraindications: '对本品过敏者禁用', is_prescription: 0, manufacturer: '某药业有限公司' },
  { name: '氯雷他定片', spec: '10mg*6片', description: '抗组胺药', efficacy: '用于缓解过敏性鼻炎及慢性荨麻疹相关症状', usage_info: '口服，成人及12岁以上儿童一次10mg，一日1次', adverse_effects: '乏力、头痛、口干等', contraindications: '对本品过敏者禁用', is_prescription: 0, manufacturer: '某制药有限公司' },
  { name: '盐酸氨溴索口服溶液', spec: '100ml:0.6g', description: '祛痰药', efficacy: '用于急慢性支气管炎、支气管哮喘等引起的痰液粘稠、咳痰困难', usage_info: '口服，成人一次10ml，一日3次', adverse_effects: '偶见恶心、胃部不适', contraindications: '对本品过敏者禁用', is_prescription: 0, manufacturer: '某医药有限公司' },
  { name: '蒙脱石散', spec: '3g*10袋', description: '止泻药', efficacy: '用于成人及儿童急、慢性腹泻', usage_info: '口服，成人一次1袋，一日3次', adverse_effects: '偶见便秘', contraindications: '对本品过敏者禁用', is_prescription: 0, manufacturer: '某制药股份有限公司' }
];

async function initSeedMedicines() {
  const existing = await query('SELECT id FROM medicines LIMIT 1');
  if (existing && existing.length > 0) {
    return { inserted: 0, message: '已有药品数据，跳过初始化' };
  }
  let inserted = 0;
  for (const m of SEED_MEDICINES) {
    await execute(
      `INSERT INTO medicines (name, spec, description, efficacy, usage_info, adverse_effects, contraindications, is_prescription, manufacturer, enabled, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
      [m.name, m.spec || '', m.description || '', m.efficacy || '', m.usage_info || '', m.adverse_effects || '', m.contraindications || '', m.is_prescription ? 1 : 0, m.manufacturer || '']
    );
    inserted += 1;
  }
  return { inserted, message: `已初始化 ${inserted} 条示例药品` };
}

router.getMedicineListForAdmin = getMedicineListForAdmin;
router.getMedicineById = getMedicineById;
router.createMedicine = createMedicine;
router.updateMedicine = updateMedicine;
router.getAllDrugConsultations = getAllDrugConsultations;
router.getDrugConsultationStats = getDrugConsultationStats;
router.initSeedMedicines = initSeedMedicines;
module.exports = router;
