import React from 'react';
import { Descriptions, Tag, Alert, Typography } from 'antd';

const { Text } = Typography;

/**
 * 药品详情辅助查看（只读说明书，医生回复前参考）
 * 不进行系统自动分析，不自动用药推荐
 */
function DrugDetailForDoctor({ medicine }) {
  if (!medicine) return null;
  const isRx = medicine.is_prescription;

  return (
    <div>
      <Alert
        type="info"
        showIcon
        message="仅供辅助查看"
        description="药品信息来源于说明书，仅供回复前参考，不进行系统自动分析，不自动用药推荐。"
        style={{ marginBottom: 16 }}
      />
      <Descriptions bordered column={1} size="small">
        <Descriptions.Item label="药品名称">{medicine.name || '—'}</Descriptions.Item>
        <Descriptions.Item label="规格">{medicine.spec || '—'}</Descriptions.Item>
        <Descriptions.Item label="是否处方药">
          {isRx ? <Tag color="orange">处方药</Tag> : <Tag>非处方</Tag>}
        </Descriptions.Item>
        <Descriptions.Item label="功效">{medicine.efficacy || medicine.description || '—'}</Descriptions.Item>
        <Descriptions.Item label="用法用量">{medicine.usage_info || '—'}</Descriptions.Item>
        <Descriptions.Item label="不良反应">{medicine.adverse_effects || '—'}</Descriptions.Item>
        <Descriptions.Item label="禁忌">{medicine.contraindications || '—'}</Descriptions.Item>
        {medicine.manufacturer && <Descriptions.Item label="生产厂家">{medicine.manufacturer}</Descriptions.Item>}
      </Descriptions>
      <Text type="secondary" style={{ display: 'block', marginTop: 12, fontSize: 12 }}>
        不允许修改药品基础信息，仅供辅助判断。
      </Text>
    </div>
  );
}

export default DrugDetailForDoctor;
