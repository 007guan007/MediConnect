import React, { useState, useEffect } from 'react';
import { Card, Table, Select, Space } from 'antd';
import { getOperationLogs } from '../../../api/adminMedicine';

const MODULE_OPTIONS = [
  { label: '全部', value: '' },
  { label: '药品', value: 'drug' },
  { label: '药品咨询', value: 'drug_consult' }
];

const ACTION_OPTIONS = [
  { label: '全部', value: '' },
  { label: '新增', value: 'create' },
  { label: '更新', value: 'update' },
  { label: '启用', value: 'enable' },
  { label: '禁用', value: 'disable' }
];

const ACTION_MAP = {
  create: '新增',
  update: '更新',
  enable: '启用',
  disable: '禁用'
};

/**
 * 操作日志：只读列表 + 按模块、操作类型筛选
 */
function OperationLogList() {
  const [data, setData] = useState({ list: [], total: 0, page: 1, pageSize: 20 });
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);

  const load = () => {
    setLoading(true);
    const params = { page, pageSize: 20 };
    if (moduleFilter) params.module = moduleFilter;
    if (actionFilter) params.action = actionFilter;
    getOperationLogs(params)
      .then((res) => setData({
        list: res.list || [],
        total: res.total ?? 0,
        page: res.page ?? 1,
        pageSize: res.pageSize ?? 20
      }))
      .catch(() => setData({ list: [], total: 0, page: 1, pageSize: 20 }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [moduleFilter, actionFilter, page]);

  const columns = [
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 185,
      render: (v) => (v ? v.replace('T', ' ').slice(0, 19) : '—')
    },
    {
      title: '模块',
      dataIndex: 'module',
      key: 'module',
      width: 100,
      render: (v) => (v === 'drug' ? '药品' : v === 'drug_consult' ? '药品咨询' : v || '—')
    },
    {
      title: '操作类型',
      dataIndex: 'action',
      key: 'action',
      width: 90,
      render: (v) => ACTION_MAP[v] || v || '—'
    },
    { title: '目标ID', dataIndex: 'target_id', key: 'target_id', width: 90, render: (v) => v ?? '—' },
    { title: '操作人ID', dataIndex: 'operator_id', key: 'operator_id', width: 100, render: (v) => v ?? '—' }
  ];

  return (
    <Card title="操作日志">
      <Space style={{ marginBottom: 16 }} wrap>
        <span>模块：</span>
        <Select
          value={moduleFilter || undefined}
          onChange={(v) => { setModuleFilter(v || ''); setPage(1); }}
          options={MODULE_OPTIONS}
          style={{ width: 120 }}
        />
        <span>操作类型：</span>
        <Select
          value={actionFilter || undefined}
          onChange={(v) => { setActionFilter(v || ''); setPage(1); }}
          options={ACTION_OPTIONS}
          style={{ width: 100 }}
        />
      </Space>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data.list}
        loading={loading}
        pagination={{
          current: data.page,
          pageSize: data.pageSize,
          total: data.total,
          showTotal: (t) => `共 ${t} 条`,
          onChange: setPage
        }}
        size="small"
      />
    </Card>
  );
}

export default OperationLogList;
