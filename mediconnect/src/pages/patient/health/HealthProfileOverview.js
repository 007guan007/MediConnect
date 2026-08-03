import React from 'react';
import { Card, Descriptions, Typography, Alert } from 'antd';

const { Text } = Typography;

/**
 * 健康档案概览（只读）
 * 身高、体重、BMI、既往病史；BMI 自动计算，仅作参考
 */
function HealthProfileOverview({ profile = {}, latestWeight }) {
  const height = profile.height != null ? Number(profile.height) : null;
  const weight = latestWeight != null ? Number(latestWeight) : (profile.weight != null ? Number(profile.weight) : null);
  const bmi = height != null && height > 0 && weight != null && weight > 0
    ? (weight / (height * height)).toFixed(1)
    : null;
  const medicalHistory = profile.medical_history ?? '';

  return (
    <Card title="健康档案概览">
      <Alert
        type="info"
        showIcon
        message="健康参考信息"
        description="以下内容仅供个人参考，BMI 由身高与体重计算得出，不构成医学诊断。"
        style={{ marginBottom: 16 }}
      />
      <Descriptions column={1} bordered size="small">
        <Descriptions.Item label="身高 (m)">
          {height != null ? height : '—'}
        </Descriptions.Item>
        <Descriptions.Item label="体重 (kg)">
          {weight != null ? weight : '—'}
        </Descriptions.Item>
        <Descriptions.Item label="BMI">
          {bmi != null ? `${bmi}（仅供参考）` : '—'}
        </Descriptions.Item>
        <Descriptions.Item label="既往病史">
          {medicalHistory ? <Text>{medicalHistory}</Text> : '—'}
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
}

export default HealthProfileOverview;
