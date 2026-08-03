import React from 'react';
import { Card, Empty, Descriptions, Tag, Typography } from 'antd';

const { Text } = Typography;

/**
 * 患者端 - 医生健康评估与建议展示
 * 展示医生在健康管理页面为该患者填写的评估、生活方式建议、随访计划
 */
function HealthAdviceList({ dataSource = [], loading }) {
  if (!Array.isArray(dataSource) || dataSource.length === 0) {
    return (
      <Card title="医生建议与随访">
        <Empty
          description="暂无医生为您填写的健康评估与建议，请先完成问诊后由医生在健康管理中填写"
          style={{ padding: '32px 0' }}
        />
        <Text type="secondary" style={{ fontSize: 12 }}>
          医生评价仅供参考，不构成诊断。如有不适请及时就医。
        </Text>
      </Card>
    );
  }

  return (
    <Card title="医生建议与随访">
      <Text type="secondary" style={{ display: 'block', marginBottom: 16, fontSize: 13 }}>
        以下为接诊医生根据您的健康数据填写的评估与建议，仅供参考，不构成诊断。
      </Text>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {dataSource.map((item, idx) => (
          <Card key={item.id ?? `advice-${idx}`} size="small" type="inner">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="医生">
                {item.doctor_name}
                {(item.department || item.title || item.hospital) && (
                  <span style={{ marginLeft: 8, color: '#8c8c8c', fontSize: 12 }}>
                    {[item.department, item.title, item.hospital].filter(Boolean).join(' · ')}
                  </span>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="更新时间">
                {item.updated_at ? new Date(item.updated_at).toLocaleString('zh-CN') : '—'}
              </Descriptions.Item>
            </Descriptions>
            {item.assessment_text && (
              <div style={{ marginTop: 12 }}>
                <Text strong style={{ fontSize: 13 }}>健康评估：</Text>
                <div style={{ marginTop: 4, color: '#595959', whiteSpace: 'pre-wrap' }}>
                  {item.assessment_text}
                </div>
              </div>
            )}
            {item.lifestyle_advice && item.lifestyle_advice.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <Text strong style={{ fontSize: 13 }}>生活方式建议：</Text>
                <div style={{ marginTop: 4 }}>
                  {item.lifestyle_advice.map((adv, i) => (
                    <Tag key={i} style={{ marginBottom: 4 }}>
                      {adv}
                    </Tag>
                  ))}
                </div>
              </div>
            )}
            {(item.next_followup_date || item.followup_remark) && (
              <div style={{ marginTop: 12 }}>
                <Text strong style={{ fontSize: 13 }}>随访计划：</Text>
                <div style={{ marginTop: 4, color: '#595959' }}>
                  {item.next_followup_date && (
                    <span>下次随访：{item.next_followup_date}</span>
                  )}
                  {item.next_followup_date && item.followup_remark && ' · '}
                  {item.followup_remark}
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
    </Card>
  );
}

export default HealthAdviceList;
