import React from 'react';
import { Table, Card, Descriptions, Tag, Tooltip, Typography } from 'antd';
import { HEALTH_REF } from '../../../utils/constants';

const { Text } = Typography;

function isOutOfRange(key, value) {
  if (value == null) return false;
  const r = HEALTH_REF[key];
  if (!r) return false;
  return value < r.min || value > r.max;
}

/**
 * 患者健康数据总览：基本信息 + 最近若干天健康数据 Table，异常值用 Tag 标记（仅提示）
 */
function PatientHealthOverview({ profile = {}, dataSource = [], loading, days, onDaysChange }) {
  const dayOptions = [
    { label: '7 天', value: 7 },
    { label: '30 天', value: 30 },
    { label: '3 个月', value: 90 },
    { label: '半年', value: 180 },
    { label: '1 年', value: 365 },
    { label: '3 年', value: 1095 }
  ];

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
      width: 130,
      render: (_, row) => {
        const s = row.systolic ?? (row.blood_pressure ? parseInt(row.blood_pressure.split('/')[0], 10) : null);
        const d = row.diastolic ?? (row.blood_pressure ? parseInt(row.blood_pressure.split('/')[1], 10) : null);
        if (s == null && d == null) return row.blood_pressure || '—';
        const sAbn = isOutOfRange('systolic', s);
        const dAbn = isOutOfRange('diastolic', d);
        const tip = '仅供参考，超出常见参考范围';
        return (
          <span>
            {s != null && (sAbn ? <Tooltip title={tip}><Tag color="orange">{s}</Tag></Tooltip> : <span>{s}</span>)}
            {s != null && d != null && ' / '}
            {d != null && (dAbn ? <Tooltip title={tip}><Tag color="orange">{d}</Tag></Tooltip> : <span>{d}</span>)}
            {s == null && d == null && (row.blood_pressure || '—')}
          </span>
        );
      }
    },
    {
      title: '血糖 (mmol/L)',
      dataIndex: 'blood_sugar',
      key: 'blood_sugar',
      width: 110,
      render: (v) => {
        if (v == null) return '—';
        const abn = isOutOfRange('blood_sugar', v);
        return abn ? <Tooltip title="仅供参考，超出常见参考范围"><Tag color="orange">{v}</Tag></Tooltip> : v;
      }
    },
    {
      title: '心率 (次/分)',
      dataIndex: 'heart_rate',
      key: 'heart_rate',
      width: 100,
      render: (v) => {
        if (v == null) return '—';
        const abn = isOutOfRange('heart_rate', v);
        return abn ? <Tooltip title="仅供参考，超出常见参考范围"><Tag color="orange">{v}</Tag></Tooltip> : v;
      }
    },
    {
      title: '体重 (kg)',
      dataIndex: 'weight',
      key: 'weight',
      width: 90,
      render: (v) => (v != null ? v : '—')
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
    <Card
      title="患者健康数据总览"
      extra={
        typeof onDaysChange === 'function' && (
          <span style={{ fontSize: 12 }}>
            <Text type="secondary">最近 </Text>
            {dayOptions.map((opt, idx) => (
              <a
                key={opt.value}
                onClick={() => onDaysChange(opt.value)}
                style={{
                  marginRight: idx < dayOptions.length - 1 ? 8 : 0,
                  fontWeight: days === opt.value ? 600 : 400
                }}
              >
                {opt.label}
              </a>
            ))}
          </span>
        )
      }
    >
      <Descriptions column={3} size="small" style={{ marginBottom: 16 }}>
        <Descriptions.Item label="姓名">{profile.name ?? '—'}</Descriptions.Item>
        <Descriptions.Item label="性别">{profile.gender ?? '—'}</Descriptions.Item>
        <Descriptions.Item label="年龄">{profile.age != null ? profile.age : '—'}</Descriptions.Item>
      </Descriptions>
      <Table
        rowKey={(r) => r.id || (r.record_date + String(r.created_at))}
        columns={columns}
        dataSource={dataSource}
        loading={loading}
        pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
        size="small"
      />
      <Text type="secondary" style={{ fontSize: 12 }}>仅展示，不可修改患者原始记录；异常标记仅供参考，不构成诊断。</Text>
    </Card>
  );
}

export default PatientHealthOverview;
