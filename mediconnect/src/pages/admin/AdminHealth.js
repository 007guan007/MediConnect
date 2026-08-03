import React from 'react';
import { Tabs, Typography } from 'antd';
import { SettingOutlined, BarChartOutlined, TeamOutlined } from '@ant-design/icons';
import HealthMetricsConfig from './health/HealthMetricsConfig';
import HealthStatsPanel from './health/HealthStatsPanel';
import DoctorAdviceSupervision from './health/DoctorAdviceSupervision';

const { Title, Text } = Typography;

const TAB_ITEMS = [
  {
    key: 'metrics',
    label: (
      <span>
        <SettingOutlined /> 健康指标配置
      </span>
    ),
    children: <HealthMetricsConfig />
  },
  {
    key: 'stats',
    label: (
      <span>
        <BarChartOutlined /> 健康数据统计
      </span>
    ),
    children: <HealthStatsPanel />
  },
  {
    key: 'supervision',
    label: (
      <span>
        <TeamOutlined /> 医生行为监管
      </span>
    ),
    children: <DoctorAdviceSupervision />
  }
];

/**
 * 管理员端 - 健康管理页入口
 * 健康指标配置、健康数据统计（脱敏）、医生行为监管
 */
function AdminHealth() {
  return (
    <div style={{ padding: 24 }}>
      <Title level={4} style={{ marginBottom: 8 }}>
        健康管理
      </Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        管理员不得查看具体患者健康数据；所有数据已脱敏，仅用于平台管理与合规监管。
      </Text>
      <Tabs defaultActiveKey="metrics" items={TAB_ITEMS} />
    </div>
  );
}

export default AdminHealth;
