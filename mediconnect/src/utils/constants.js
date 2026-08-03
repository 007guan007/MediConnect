/** 问诊状态（纯文本） */
export const CONSULT_STATUS = {
  pending: '待接诊',
  in_progress: '问诊中',
  finished: '已结束',
  rejected: '已拒绝',
};

/** 问诊状态（带颜色标签，用于 Ant Design Tag） */
export const CONSULT_STATUS_TAG = {
  pending: { text: '待接诊', color: 'orange' },
  in_progress: { text: '进行中', color: 'blue' },
  finished: { text: '已完成', color: 'green' },
  rejected: { text: '已拒绝', color: 'default' },
};

/** 问诊业务类型 */
export const CONSULT_TYPE = {
  ordinary: '普通图文',
  revisit: '复诊',
  drug_consult: '药品咨询',
};

/** 问诊渠道类型（管理员用） */
export const CHANNEL_TYPE = {
  text: '图文',
  audio: '语音',
  video: '视频',
};

/** 健康指标参考区间 */
export const HEALTH_REF = {
  systolic: { min: 90, max: 140 },
  diastolic: { min: 60, max: 90 },
  blood_sugar: { min: 3.9, max: 6.1 },
  heart_rate: { min: 60, max: 100 },
};

/** 健康指标参考区间（带 label，用于表单提示） */
export const HEALTH_REF_RANGE = {
  systolic: { min: 90, max: 140, label: '收缩压' },
  diastolic: { min: 60, max: 90, label: '舒张压' },
  blood_sugar: { min: 3.9, max: 6.1, label: '血糖' },
  heart_rate: { min: 60, max: 100, label: '心率' },
};

/** 健康记录输入边界 */
export const HEALTH_LIMITS = {
  systolic: { min: 60, max: 250 },
  diastolic: { min: 40, max: 150 },
  blood_sugar: { min: 2, max: 30 },
  heart_rate: { min: 40, max: 200 },
  weight: { min: 20, max: 300 },
  height_cm: { min: 80, max: 250 },
  exercise_minutes: { min: 0, max: 1440 },
};

/** 图表时间范围选项 */
export const RANGE_OPTIONS = [
  { label: '最近 7 天', value: '7' },
  { label: '最近 30 天', value: '30' },
  { label: '最近 3 个月', value: '3M' },
  { label: '最近半年', value: '6M' },
  { label: '最近一年', value: '1Y' },
  { label: '最近 3 年', value: '3Y' },
];

/** 药品咨询状态（医生/管理员视角） */
export const DRUG_CONSULT_STATUS = {
  pending: { text: '未回复', color: 'orange' },
  replied: { text: '已回复', color: 'green' },
};

/** 药品咨询状态（患者视角） */
export const DRUG_CONSULT_STATUS_PATIENT = {
  pending: { text: '待回复', color: 'orange' },
  replied: { text: '已回复', color: 'green' },
};

/** 处方状态（医生端，Ant Design 颜色名） */
export const PRESCRIPTION_STATUS_DOCTOR = {
  draft: { text: '草稿', color: 'default' },
  pending_review: { text: '待审核', color: 'orange' },
  approved: { text: '已审核', color: 'green' },
  rejected: { text: '已驳回', color: 'red' },
  dispensed: { text: '已发药', color: 'blue' },
  completed: { text: '已完成', color: 'green' },
  cancelled: { text: '已取消', color: 'default' },
};

/** 处方状态（患者端，hex 颜色） */
export const PRESCRIPTION_STATUS_PATIENT = {
  draft: { text: '草稿', color: '#999' },
  pending_review: { text: '待审核', color: '#fa8c16' },
  approved: { text: '已审核', color: '#52c41a' },
  rejected: { text: '已驳回', color: '#ff4d4f' },
  dispensed: { text: '已发药', color: '#1890ff' },
  completed: { text: '已完成', color: '#52c41a' },
  cancelled: { text: '已取消', color: '#999' },
};

/** 医生工作状态 */
export const WORK_STATUS = {
  busy: '接诊中',
  idle: '空闲',
  offline: '离线',
};
