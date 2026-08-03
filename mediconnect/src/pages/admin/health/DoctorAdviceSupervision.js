import React, { useState, useEffect } from 'react';
import { Card, Table, Typography, Alert } from 'antd';
import { getDoctorAdviceStats } from '../../../api/adminHealth';

const { Text } = Typography;

/**
 * 医生行为监管：健康建议数量与时间统计，不展示具体医疗内容
 */
function DoctorAdviceSupervision() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getDoctorAdviceStats()
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    {
      title: '医生标识',
      dataIndex: 'doctor_label',
      key: 'doctor_label',
      render: (v) => v || '—'
    },
    {
      title: '填写健康建议数量',
      dataIndex: 'advice_count',
      key: 'advice_count',
      width: 160,
      render: (v) => v ?? 0
    },
    {
      title: '最近填写时间',
      dataIndex: 'last_filled_at',
      key: 'last_filled_at',
      width: 180,
      render: (v) => (v ? v.replace('T', ' ').slice(0, 19) : '—')
    }
  ];

  return (
    <Card title="医生行为监管">
      <Alert
        type="info"
        showIcon
        message="仅做数量与时间统计"
        description="不展示具体医疗内容，不涉及患者信息，仅用于平台管理与合规监管。"
        style={{ marginBottom: 16 }}
      />
      <Table
        rowKey={(r) => r.doctor_id}
        columns={columns}
        dataSource={list}
        loading={loading}
        pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条` }}
        size="small"
      />
      <Text type="secondary" style={{ fontSize: 12 }}>
        数据已脱敏，仅用于平台管理与合规监管。
      </Text>
    </Card>
  );
}

export default DoctorAdviceSupervision;
