import React, { useState, useEffect } from 'react';
import { List, Tag, Empty, Spin } from 'antd';
import { FileTextOutlined } from '@ant-design/icons';
import { getPatientConsultations } from '../../../api/doctorPatient';
import { CONSULT_STATUS_TAG, CONSULT_TYPE } from '../../../utils/constants';
import { formatTimestamp } from '../../../utils/format';

/**
 * 患者问诊历史
 */
function PatientConsultHistory({ patientId }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!patientId) {
      setList([]);
      return;
    }
    setLoading(true);
    getPatientConsultations(patientId)
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [patientId]);

  if (loading) return <Spin />;
  if (list.length === 0) return <Empty description="暂无问诊记录" />;

  return (
    <List
      size="small"
      dataSource={list}
      renderItem={(item) => (
        <List.Item>
          <div style={{ width: '100%' }}>
            <span>
              <FileTextOutlined style={{ marginRight: 8 }} />
              {item.order_no} · {CONSULT_TYPE[item.consultation_type] || item.consultation_type}
              <Tag color={(CONSULT_STATUS_TAG[item.status] || {}).color} style={{ marginLeft: 8 }}>
                {(CONSULT_STATUS_TAG[item.status] || {}).text || item.status}
              </Tag>
            </span>
            <div style={{ color: '#666', fontSize: 12, marginTop: 4 }}>
              {item.main_symptom && `症状：${item.main_symptom}`}
              {item.diagnosis && ` · 诊断：${item.diagnosis}`}
              {item.created_at && ` · ${formatTimestamp(item.created_at)}`}
            </div>
          </div>
        </List.Item>
      )}
    />
  );
}

export default PatientConsultHistory;
