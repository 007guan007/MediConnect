import React from 'react';
import { Tabs, Typography } from 'antd';
import {
  MedicineBoxOutlined,
  BarChartOutlined,
  SafetyOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import DrugList from './medicine/DrugList';
import DrugConsultStats from './medicine/DrugConsultStats';
import DrugConsultSupervision from './medicine/DrugConsultSupervision';
import OperationLogList from './medicine/OperationLogList';

const { Title, Text } = Typography;

const TAB_ITEMS = [
  {
    key: 'drugs',
    label: (
      <span>
        <MedicineBoxOutlined /> 药品信息管理
      </span>
    ),
    children: <DrugList />
  },
  {
    key: 'stats',
    label: (
      <span>
        <BarChartOutlined /> 药品咨询统计
      </span>
    ),
    children: <DrugConsultStats />
  },
  {
    key: 'supervision',
    label: (
      <span>
        <SafetyOutlined /> 咨询行为监管
      </span>
    ),
    children: <DrugConsultSupervision />
  },
  {
    key: 'logs',
    label: (
      <span>
        <FileTextOutlined /> 操作日志
      </span>
    ),
    children: <OperationLogList />
  }
];

/**
 * 管理员端 - 药品咨询与药品管理入口
 * 药品信息管理、药品咨询统计（脱敏）、咨询行为监管（只读）、操作日志
 */
function AdminMedicine() {
  return (
    <div style={{ padding: 24 }}>
      <Title level={4} style={{ marginBottom: 8 }}>
        药品咨询与药品管理
      </Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        管理员不得提供医疗建议，不得修改医生回复内容。所有统计数据与咨询记录已脱敏，仅供平台管理与合规监管。
      </Text>
      <Tabs defaultActiveKey="drugs" items={TAB_ITEMS} />
    </div>
  );
}

export default AdminMedicine;
