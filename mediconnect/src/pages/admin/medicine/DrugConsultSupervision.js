import React, { useState, useEffect } from 'react';
import { Card, Table, Select, DatePicker, Space, Tag, Alert } from 'antd';
import { getDrugConsultList } from '../../../api/adminMedicine';
import { DRUG_CONSULT_STATUS } from '../../../utils/constants';
import { formatTimestamp } from '../../../utils/format';

const { RangePicker } = DatePicker;

const STATUS_OPTIONS = [
  { label: '全部', value: '' },
  { label: '未回复', value: 'pending' },
  { label: '已回复', value: 'replied' }
];

/**
 * 咨询行为监管：只读列表 + 按时间、状态筛选
 */
function DrugConsultSupervision() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateRange, setDateRange] = useState(null);

  const load = () => {
    setLoading(true);
    const params = {};
    if (statusFilter) params.status = statusFilter;
    if (dateRange && dateRange[0]) params.startDate = dateRange[0].format('YYYY-MM-DD');
    if (dateRange && dateRange[1]) params.endDate = dateRange[1].format('YYYY-MM-DD');
    getDrugConsultList(params)
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter, dateRange]);

  const columns = [
    {
      title: '咨询时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 165,
      render: (v) => (v ? formatTimestamp(v) : '—')
    },
    { title: '患者', dataIndex: 'patient_label', key: 'patient_label', width: 90, render: (v) => v || '—' },
    { title: '药品名称', dataIndex: 'medicine_name', key: 'medicine_name', width: 130, ellipsis: true },
    {
      title: '咨询问题',
      dataIndex: 'question',
      key: 'question',
      ellipsis: true,
      render: (v) => (v ? (v.length > 50 ? v.slice(0, 50) + '…' : v) : '—')
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (v) => {
        const s = DRUG_CONSULT_STATUS[v] || { text: v, color: 'default' };
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '回复时间',
      dataIndex: 'replied_at',
      key: 'replied_at',
      width: 165,
      render: (v) => (v ? formatTimestamp(v) : '—')
    }
  ];

  return (
    <Card title="咨询记录（只读监管）">
      <Alert
        type="info"
        showIcon
        message="仅供监管，不可编辑"
        description="咨询记录已脱敏，管理员不得修改医生回复内容或提供医疗建议。"
        style={{ marginBottom: 16 }}
      />
      <Space style={{ marginBottom: 16 }} wrap>
        <span>状态：</span>
        <Select
          value={statusFilter || undefined}
          onChange={(v) => setStatusFilter(v || '')}
          options={STATUS_OPTIONS}
          style={{ width: 100 }}
        />
        <span>时间范围：</span>
        <RangePicker value={dateRange} onChange={setDateRange} />
      </Space>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={list}
        loading={loading}
        pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条` }}
        size="small"
      />
    </Card>
  );
}

export default DrugConsultSupervision;
