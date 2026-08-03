import React from 'react';
import { Table, Card, Typography } from 'antd';

const { Text } = Typography;

/**
 * 健康数据列表（只读）
 * 支持按时间排序，无编辑/删除操作
 */
function HealthRecordTable({ dataSource = [], loading }) {
  const columns = [
    {
      title: '记录日期',
      dataIndex: 'record_date',
      key: 'record_date',
      width: 120,
      sorter: (a, b) => (a.record_date || '').localeCompare(b.record_date || ''),
      defaultSortOrder: 'descend',
      render: (v) => v || '—'
    },
    {
      title: '血压 (mmHg)',
      key: 'blood_pressure',
      width: 120,
      render: (_, row) => {
        const s = row.systolic ?? row.blood_pressure?.split('/')[0];
        const d = row.diastolic ?? row.blood_pressure?.split('/')[1];
        if (s != null && d != null) return `${s} / ${d}`;
        return row.blood_pressure || '—';
      }
    },
    {
      title: '血糖 (mmol/L)',
      dataIndex: 'blood_sugar',
      key: 'blood_sugar',
      width: 110,
      render: (v) => v != null ? v : '—'
    },
    {
      title: '心率 (次/分)',
      dataIndex: 'heart_rate',
      key: 'heart_rate',
      width: 100,
      render: (v) => v != null ? v : '—'
    },
    {
      title: '体重 (kg)',
      dataIndex: 'weight',
      key: 'weight',
      width: 90,
      render: (v) => v != null ? v : '—'
    },
    {
      title: '运动时长 (分钟)',
      dataIndex: 'exercise_minutes',
      key: 'exercise_minutes',
      width: 120,
      render: (v, row) => {
        if (v != null) return v;
        if (row.exercise != null) return row.exercise;
        return '—';
      }
    }
  ];

  return (
    <Card title="历史健康数据" extra={<Text type="secondary" style={{ fontSize: 12 }}>仅展示，不可修改或删除</Text>}>
      <Table
        rowKey={(r) => r.id || (r.record_date + String(r.created_at))}
        columns={columns}
        dataSource={dataSource}
        loading={loading}
        pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        size="small"
      />
    </Card>
  );
}

export default HealthRecordTable;
