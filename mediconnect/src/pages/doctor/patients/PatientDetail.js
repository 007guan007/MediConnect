import React, { useState, useEffect } from 'react';
import { Drawer, Descriptions, Tabs, Tag, Button, Space, Popconfirm, Spin } from 'antd';
import { UserOutlined, FileTextOutlined, MedicineBoxOutlined, HeartOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { getPatientDetail, getPatientPrescriptions, removePatient } from '../../../api/doctorPatient';
import PatientConsultHistory from './PatientConsultHistory';

const SOURCE_MAP = { consultation: '问诊', manual: '手动添加' };
const PRESC_STATUS = {
  draft: { text: '草稿', color: 'default' },
  pending_review: { text: '待审核', color: 'orange' },
  approved: { text: '已审核', color: 'green' },
  rejected: { text: '已驳回', color: 'red' },
  dispensed: { text: '已发药', color: 'blue' },
  completed: { text: '已完成', color: 'green' },
  cancelled: { text: '已取消', color: 'default' }
};

/**
 * 患者详情 Drawer
 */
function PatientDetail({ patientId, visible, onClose, onRefresh }) {
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !patientId) {
      setDetail(null);
      setPrescriptions([]);
      return;
    }
    setLoading(true);
    Promise.all([getPatientDetail(patientId), getPatientPrescriptions(patientId)])
      .then(([d, pres]) => {
        setDetail(d);
        setPrescriptions(Array.isArray(pres) ? pres : []);
      })
      .catch(() => {
        setDetail(null);
        setPrescriptions([]);
      })
      .finally(() => setLoading(false));
  }, [visible, patientId]);

  const handleRemove = () => {
    removePatient(patientId)
      .then(() => {
        onClose();
        if (typeof onRefresh === 'function') onRefresh();
      })
      .catch(() => {});
  };

  const tabs = [
    {
      key: 'consultation',
      label: (
        <span>
          <FileTextOutlined /> 问诊历史
        </span>
      ),
      children: <PatientConsultHistory patientId={patientId} />
    },
    {
      key: 'prescription',
      label: (
        <span>
          <MedicineBoxOutlined /> 处方记录
        </span>
      ),
      children:
        prescriptions.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: '#999' }}>暂无处方记录</div>
        ) : (
          <div style={{ padding: '0 0 16px 0' }}>
            {prescriptions.map((p) => (
              <div
                key={p.id}
                style={{
                  padding: 12,
                  marginBottom: 8,
                  border: '1px solid #f0f0f0',
                  borderRadius: 4,
                  background: '#fafafa'
                }}
              >
                <div>
                  <strong>{p.prescription_no}</strong>
                  <Tag color={(PRESC_STATUS[p.status] || {}).color} style={{ marginLeft: 8 }}>
                    {(PRESC_STATUS[p.status] || {}).text || p.status}
                  </Tag>
                </div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                  {p.diagnosis && `诊断：${p.diagnosis} · `}
                  {p.created_at && p.created_at.replace('T', ' ').slice(0, 16)}
                </div>
              </div>
            ))}
          </div>
        )
    }
  ];

  return (
    <Drawer
      title="患者详情"
      placement="right"
      width={Math.min(520, window.innerWidth - 48)}
      open={visible}
      onClose={onClose}
      destroyOnHidden
    >
      {loading ? (
        <Spin />
      ) : detail ? (
        <>
          <Descriptions column={1} size="small">
            <Descriptions.Item label="姓名">{detail.name || '—'}</Descriptions.Item>
            <Descriptions.Item label="手机号">{detail.phone || '—'}</Descriptions.Item>
            <Descriptions.Item label="性别">{detail.gender || '—'}</Descriptions.Item>
            <Descriptions.Item label="年龄">{detail.age != null ? detail.age : '—'}</Descriptions.Item>
            <Descriptions.Item label="来源">
              <Tag>{SOURCE_MAP[detail.source] || detail.source}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="身高">{detail.height != null ? `${detail.height}m` : '—'}</Descriptions.Item>
            <Descriptions.Item label="体重">{detail.weight != null ? `${detail.weight}kg` : '—'}</Descriptions.Item>
            <Descriptions.Item label="既往病史">{detail.medical_history || '—'}</Descriptions.Item>
          </Descriptions>
          <Space style={{ marginTop: 16, marginBottom: 16 }}>
            <Button type="primary" onClick={() => navigate('/doctor/health', { state: { patientId } })}>
              <HeartOutlined /> 健康管理
            </Button>
            <Button onClick={() => navigate('/doctor/consultation', { state: { patientId } })}>
              <FileTextOutlined /> 问诊接诊
            </Button>
            {detail.source === 'manual' && (
              <Popconfirm title="确定移除该患者？" onConfirm={handleRemove}>
                <Button danger>移除患者</Button>
              </Popconfirm>
            )}
          </Space>
          <Tabs items={tabs} />
        </>
      ) : (
        <div style={{ color: '#999', textAlign: 'center', padding: 24 }}>加载失败</div>
      )}
    </Drawer>
  );
}

export default PatientDetail;
