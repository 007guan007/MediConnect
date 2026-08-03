import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Typography, Button, Spin, Image, Empty, Divider
} from 'antd';
import { ArrowLeftOutlined, FileTextOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { getPatientPrescriptionDetail } from '../../../api/patientPrescription';
import { PRESCRIPTION_STATUS_PATIENT } from '../../../utils/constants';
import { formatDateTime } from '../../../utils/format';
import '../../../styles/patient/PrescriptionDetail.css';

const { Title, Text } = Typography;
const BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';

function PrescriptionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getPatientPrescriptionDetail(id)
      .then((data) => setDetail(data))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="pd-loading">
        <Spin size="large" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="pd-loading">
        <Empty description="处方不存在或已删除" />
        <Button type="primary" onClick={() => navigate('/patient/prescriptions')} style={{ marginTop: 16 }}>
          返回处方列表
        </Button>
      </div>
    );
  }

  const doc = detail;
  const cfg = PRESCRIPTION_STATUS_PATIENT[doc.status] || { text: doc.status, color: '#999' };

  return (
    <div className="pd-page">
      {/* 返回 */}
      <button className="pd-back" onClick={() => navigate('/patient/prescriptions')}>
        <ArrowLeftOutlined /> 返回列表
      </button>

      {/* 头部状态条 */}
      <div className="pd-banner" style={{ backgroundColor: cfg.color + '0d' }}>
        <div className="pd-banner-left">
          <span className="pd-banner-icon" style={{ color: cfg.color }}>
            <FileTextOutlined />
          </span>
          <div>
            <div className="pd-banner-no">#{doc.prescription_no}</div>
            <div className="pd-banner-date">
              {doc.created_at ? formatDateTime(doc.created_at) : '—'}
            </div>
          </div>
        </div>
        <div className="pd-banner-status" style={{ backgroundColor: cfg.color + '18', color: cfg.color }}>
          <span className="pd-banner-dot" style={{ backgroundColor: cfg.color }} />
          {cfg.text}
        </div>
      </div>

      <div className="pd-body">
        {/* 医生信息 */}
        <section className="pd-section">
          <div className="pd-section-header">
            <span className="pd-section-icon">👨‍⚕️</span>
            <span className="pd-section-title">医生信息</span>
          </div>
          <div className="pd-info-grid">
            <div className="pd-info-item">
              <span className="pd-info-label">医生</span>
              <span className="pd-info-value">{doc.doctor_name || '—'}</span>
            </div>
            <div className="pd-info-item">
              <span className="pd-info-label">签名时间</span>
              <span className="pd-info-value">
                {doc.signed_at ? formatDateTime(doc.signed_at) : '未签名'}
              </span>
            </div>
            <div className="pd-info-item pd-info-full">
              <span className="pd-info-label">诊断</span>
              <span className="pd-info-value">{doc.diagnosis || '未填写'}</span>
            </div>
            <div className="pd-info-item">
              <span className="pd-info-label">有效期</span>
              <span className="pd-info-value">{doc.valid_days || 3} 天</span>
            </div>
            <div className="pd-info-item">
              <span className="pd-info-label">状态</span>
              <span className="pd-info-value" style={{ color: cfg.color }}>{cfg.text}</span>
            </div>
            {doc.remark && (
              <div className="pd-info-item pd-info-full">
                <span className="pd-info-label">医嘱</span>
                <span className="pd-info-value">{doc.remark}</span>
              </div>
            )}
          </div>
        </section>

        {/* 医生签名 */}
        {doc.signature_url && (
          <section className="pd-section">
            <div className="pd-section-header">
              <span className="pd-section-icon">✍️</span>
              <span className="pd-section-title">医生签名</span>
            </div>
            <Image src={`${BASE}${doc.signature_url}`} alt="签名" width={140} className="pd-signature" />
          </section>
        )}

        {/* 药品明细 */}
        <section className="pd-section">
          <div className="pd-section-header">
            <span className="pd-section-icon">💊</span>
            <span className="pd-section-title">药品明细</span>
            <span className="pd-section-count">{doc.items?.length || 0} 项</span>
          </div>
          <div className="pd-drug-list">
            {(doc.items || []).map((item, idx) => (
              <div key={item.id} className="pd-drug-item">
                <div className="pd-drug-index">{idx + 1}</div>
                <div className="pd-drug-main">
                  <div className="pd-drug-name">{item.medicine_name}</div>
                  <div className="pd-drug-spec">{item.spec}</div>
                  <div className="pd-drug-usage">
                    {[item.dosage, item.frequency, item.duration, item.usage_method].filter(Boolean).join(' · ') || '—'}
                  </div>
                </div>
                <div className="pd-drug-qty">×{item.quantity || 1}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default PrescriptionDetail;
