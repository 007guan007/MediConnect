import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Modal } from 'antd';
import { createOrder, getDepartments, getDoctorsForConsultation } from '../../api/consultation';
import '../../styles/Consultation.css';

const TYPE_OPTIONS = [
  { value: 'ordinary', label: '普通图文问诊' },
  { value: 'revisit', label: '复诊问诊' },
  { value: 'drug_consult', label: '药品咨询问诊' }
];

const CHANNEL_OPTIONS = [
  { value: 'text', label: '图文问诊' },
  { value: 'audio', label: '语音问诊' },
  { value: 'video', label: '视频问诊' }
];

const DURATION_OPTIONS = [
  { value: '', label: '请选择' },
  { value: '1天内', label: '1天内' },
  { value: '3天内', label: '3天内' },
  { value: '1周', label: '约1周' },
  { value: '2周', label: '约2周' },
  { value: '1月以上', label: '1月以上' }
];

function ConsultationNew() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [department, setDepartment] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [introModalVisible, setIntroModalVisible] = useState(false);
  const [form, setForm] = useState({
    consultation_type: 'ordinary',
    channel: 'text',
    is_first_visit: 1,
    has_diagnosis: 0,
    main_symptom: '',
    symptom_duration: '',
    symptom_severity: 3,
    has_trigger: 0,
    has_medication: 0,
    symptom_note: ''
  });

  useEffect(() => {
    getDepartments()
      .then(setDepartments)
      .catch((e) => setError(e.message))
      .finally(() => setLoadingDepts(false));
  }, []);

  useEffect(() => {
    if (!department) {
      setDoctors([]);
      setDoctorId('');
      return;
    }
    setLoadingDoctors(true);
    setDoctorId('');
    getDoctorsForConsultation(department)
      .then(setDoctors)
      .catch((e) => {
        setError(e.message);
        setDoctors([]);
      })
      .finally(() => setLoadingDoctors(false));
  }, [department]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target.checked ? 1 : 0) : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!department) {
      setError('请选择科室');
      return;
    }
    if (!doctorId) {
      setError('请选择医生');
      return;
    }
    if (!form.main_symptom.trim()) {
      setError('请填写主要症状');
      return;
    }
    if (form.symptom_note.length > 1000) {
      setError('补充描述不超过 1000 字');
      return;
    }
    setLoading(true);
    createOrder({
      ...form,
      doctor_id: parseInt(doctorId, 10),
      channel: form.channel || 'text',
      symptom_severity: form.symptom_severity ? parseInt(form.symptom_severity, 10) : null,
      symptom_duration: form.symptom_duration || null
    })
      .then((order) => navigate(`/patient/consultation/${order.id}`))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  const canSubmit = department && doctorId && form.main_symptom.trim();

  return (
    <div className="consultation-wrap">
      <aside className="consultation-side">
        <h2 style={{ margin: '0 0 16px', fontSize: 16 }}>问诊流程</h2>
        <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: '#595959', lineHeight: 2 }}>
          <li><strong style={{ color: '#1890ff' }}>选择科室</strong></li>
          <li><strong style={{ color: '#1890ff' }}>选择医生</strong></li>
          <li>填写症状信息</li>
          <li>在线沟通</li>
          <li>查看诊断建议</li>
        </ol>
        <p style={{ marginTop: 24, fontSize: 13, color: '#8c8c8c' }}>
          <Link to="/patient/consultation" style={{ color: '#1890ff' }}>← 返回问诊列表</Link>
        </p>
      </aside>
      <div className="consultation-main">
        <h1 style={{ margin: '0 0 24px', fontSize: 20 }}>发起问诊</h1>
        {error && <p style={{ margin: '0 0 16px', color: '#ff4d4f', fontSize: 14 }}>{error}</p>}
        <form className="consult-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <label>选择科室 <span className="required">*</span></label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              disabled={loadingDepts}
            >
              <option value="">请选择科室</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            {!loadingDepts && departments.length === 0 && (
              <span style={{ fontSize: 13, color: '#8c8c8c' }}>暂无可用科室</span>
            )}
          </div>
          <div className="form-row">
            <label>选择医生 <span className="required">*</span></label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                disabled={!department || loadingDoctors}
                style={{ flex: 1, minWidth: 200 }}
              >
                <option value="">{loadingDoctors ? '加载中…' : department ? '请选择医生' : '请先选择科室'}</option>
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} {doc.title ? `- ${doc.title}` : ''} {doc.hospital ? `（${doc.hospital}）` : ''}
                  </option>
                ))}
              </select>
              {doctorId && (
                <button
                  type="button"
                  onClick={() => setIntroModalVisible(true)}
                  style={{ padding: '6px 12px', color: '#1890ff', background: 'transparent', border: '1px solid #1890ff', borderRadius: 6, cursor: 'pointer', fontSize: 14 }}
                >
                  查看简介
                </button>
              )}
            </div>
            {department && !loadingDoctors && doctors.length === 0 && (
              <span style={{ fontSize: 13, color: '#8c8c8c' }}>该科室暂无可用医生</span>
            )}
            <Modal
              title={doctors.find((d) => String(d.id) === String(doctorId))?.name ? `${doctors.find((d) => String(d.id) === String(doctorId))?.name} - 医生简介` : '医生简介'}
              open={introModalVisible}
              onCancel={() => setIntroModalVisible(false)}
              footer={null}
            >
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                {doctors.find((d) => String(d.id) === String(doctorId))?.intro || '暂无简介'}
              </div>
            </Modal>
          </div>
          <div className="form-row">
            <label>问诊类型 <span className="required">*</span></label>
            <select name="consultation_type" value={form.consultation_type} onChange={handleChange}>
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>问诊方式 <span className="required">*</span></label>
            <select name="channel" value={form.channel} onChange={handleChange}>
              {CHANNEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>
              <input type="checkbox" name="is_first_visit" checked={!!form.is_first_visit} onChange={handleChange} />
              {' '}是否首次就诊
            </label>
          </div>
          <div className="form-row">
            <label>
              <input type="checkbox" name="has_diagnosis" checked={!!form.has_diagnosis} onChange={handleChange} />
              {' '}是否已有诊断结果
            </label>
          </div>
          <div className="form-row">
            <label>主要症状 <span className="required">*</span></label>
            <input
              name="main_symptom"
              value={form.main_symptom}
              onChange={handleChange}
              placeholder="请简要描述主要症状"
              maxLength={500}
            />
          </div>
          <div className="form-row">
            <label>症状持续时间</label>
            <select name="symptom_duration" value={form.symptom_duration} onChange={handleChange}>
              {DURATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>症状严重程度（1-5）</label>
            <select name="symptom_severity" value={form.symptom_severity} onChange={handleChange}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n} 分</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>
              <input type="checkbox" name="has_trigger" checked={!!form.has_trigger} onChange={handleChange} />
              {' '}是否有诱因
            </label>
          </div>
          <div className="form-row">
            <label>
              <input type="checkbox" name="has_medication" checked={!!form.has_medication} onChange={handleChange} />
              {' '}是否已用药
            </label>
          </div>
          <div className="form-row">
            <label>补充描述（可选，500-1000 字）</label>
            <textarea
              name="symptom_note"
              value={form.symptom_note}
              onChange={handleChange}
              placeholder="请补充症状描述、既往病史等"
              maxLength={1000}
            />
            <div className="hint">{form.symptom_note.length} / 1000</div>
          </div>
          <div className="form-row">
            <button type="submit" className="btn-primary" disabled={loading || !canSubmit}>
              {loading ? '提交中…' : '提交问诊'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ConsultationNew;
