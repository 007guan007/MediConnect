import React, { useState, useEffect } from 'react';
import { Form, Input, Select, Button, Card, message, Typography } from 'antd';
import { submitHealthAdvice, getHealthAdvice } from '../../../api/doctorHealth';
import FollowUpPlan from './FollowUpPlan';
import dayjs from 'dayjs';

const { TextArea } = Input;

const LIFESTYLE_OPTIONS = [
  { label: '规律作息', value: '规律作息' },
  { label: '适量运动', value: '适量运动' },
  { label: '低盐饮食', value: '低盐饮食' },
  { label: '戒烟限酒', value: '戒烟限酒' },
  { label: '控制体重', value: '控制体重' },
  { label: '定期复查', value: '定期复查' }
];

/**
 * 健康评估与建议 + 随访计划（同一表单提交）
 * 仅医生可编辑，提交到 POST /api/doctor/health-advice
 * 选择患者时自动加载并回填已有数据
 */
function HealthAdviceForm({ patientId, onSuccess }) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [loadingAdvice, setLoadingAdvice] = useState(false);

  useEffect(() => {
    if (!patientId) {
      form.resetFields();
      return;
    }
    form.resetFields();
    setLoadingAdvice(true);
    getHealthAdvice(patientId)
      .then((data) => {
        if (data && (data.assessment_text || (data.lifestyle_advice && data.lifestyle_advice.length) || data.next_followup_date || data.followup_remark)) {
          form.setFieldsValue({
            assessment_text: data.assessment_text || '',
            lifestyle_advice: Array.isArray(data.lifestyle_advice) ? data.lifestyle_advice : [],
            next_followup_date: data.next_followup_date ? dayjs(data.next_followup_date) : null,
            followup_remark: data.followup_remark || ''
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoadingAdvice(false));
  }, [patientId, form]);

  const onFinish = (values) => {
    if (!patientId) {
      message.warning('请先选择患者');
      return;
    }
    const next_followup_date = values.next_followup_date
      ? values.next_followup_date.format('YYYY-MM-DD')
      : null;
    setLoading(true);
    submitHealthAdvice({
      patient_id: patientId,
      assessment_text: values.assessment_text || '',
      lifestyle_advice: values.lifestyle_advice || [],
      next_followup_date,
      followup_remark: values.followup_remark || ''
    })
      .then(() => {
        message.success('已保存');
        if (typeof onSuccess === 'function') onSuccess();
      })
      .catch((err) => message.error(err?.message || '提交失败，请稍后重试'))
      .finally(() => setLoading(false));
  };

  return (
    <Card
      title="健康评估与随访计划"
      extra={loadingAdvice ? <span style={{ fontSize: 12, color: '#8c8c8c' }}>加载中…</span> : null}
      bodyStyle={loadingAdvice ? { opacity: 0.7, pointerEvents: 'none' } : undefined}
    >
      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 16, fontSize: 13 }}>
        为该患者填写健康评估与随访计划，仅供参考，不构成诊断。
      </Typography.Text>
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Form.Item name="assessment_text" label="健康评估说明">
          <TextArea rows={4} placeholder="填写健康评估说明（仅供参考）" />
        </Form.Item>
        <Form.Item name="lifestyle_advice" label="生活方式建议">
          <Select
            mode="multiple"
            placeholder="可多选"
            options={LIFESTYLE_OPTIONS}
            allowClear
            style={{ width: '100%' }}
          />
        </Form.Item>
        <FollowUpPlan />
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            提交
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}

export default HealthAdviceForm;
