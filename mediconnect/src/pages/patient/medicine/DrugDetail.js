import React from 'react';
import { Descriptions, Tag, Alert, Button, Typography } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';

const { Text } = Typography;

/**
 * 药品详情：完整说明、处方药标识、风险提示、发起咨询入口
 */
function DrugDetail({ medicine, onConsult }) {
  if (!medicine) return null;
  const isRx = medicine.is_prescription;

  return (
    <div style={{ overflow: 'hidden', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
      <Alert
        type="warning"
        showIcon
        message="风险提示"
        description="药品信息来源于说明书，仅供参考。用药需遵医嘱，不可替代面诊。请勿自行用药。"
        style={{ marginBottom: 16 }}
      />
      {isRx && (
        <Alert type="error" message="处方药" description="本品为处方药，须凭医师处方购买和使用。" style={{ marginBottom: 16 }} />
      )}
      <Descriptions
        bordered
        column={1}
        size="small"
        style={{ tableLayout: 'fixed', width: '100%', maxWidth: '100%' }}
        styles={{
          label: { width: 90 },
          content: { wordBreak: 'break-word', overflowWrap: 'break-word' }
        }}
      >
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
        药品信息来源于说明书，仅供参考。不生成用药结论，不涉及处方开具。
      </Text>
      {typeof onConsult === 'function' && (
        <Button type="primary" icon={<QuestionCircleOutlined />} style={{ marginTop: 16 }} onClick={() => onConsult(medicine)}>
          针对此药品发起咨询
        </Button>
      )}
    </div>
  );
}

export default DrugDetail;
