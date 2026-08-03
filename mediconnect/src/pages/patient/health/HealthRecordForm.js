import React, { useState, useMemo } from 'react';
import { Form, InputNumber, DatePicker, Button, Card, message, Alert } from 'antd';
import { createHealthRecord } from '../../../api/health';
import dayjs from 'dayjs';
import { HEALTH_REF_RANGE, HEALTH_LIMITS } from '../../../utils/constants';

const layout = { labelCol: { span: 6 }, wrapperCol: { span: 16 } };
const tailLayout = { wrapperCol: { offset: 6, span: 16 } };

function getAbnormalFields(values) {
  if (!values) return [];
  const abnormal = [];
  Object.keys(HEALTH_REF_RANGE).forEach((key) => {
    const v = values[key];
    if (v == null || v === '') return;
    const num = Number(v);
    if (Number.isNaN(num)) return;
    const r = HEALTH_REF_RANGE[key];
    if (num < r.min || num > r.max) abnormal.push(r.label);
  });
  return abnormal;
}

/**
 * 健康数据录入表单
 * 三层校验：1) 范围限制 2) 异常提示 3) 不替代医生判断
 */
function HealthRecordForm({ onSuccess }) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [formValues, setFormValues] = useState({});

  const abnormalFields = useMemo(() => getAbnormalFields(formValues), [formValues]);

  const onFinish = (values) => {
    try {
      const record_date = values.record_date ? values.record_date.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD');
      const body = {
        record_date,
        systolic: values.systolic,
        diastolic: values.diastolic,
        blood_sugar: values.blood_sugar,
        heart_rate: values.heart_rate,
        weight: values.weight,
        exercise_minutes: values.exercise_minutes ?? 0,
        // 允许用户在健康录入时补充身高（单位 cm）
        height_cm: values.height_cm != null ? Number(values.height_cm) : null
      };
      setLoading(true);
      createHealthRecord(body)
        .then(() => {
          message.success('记录已保存，仅供参考');
          form.resetFields();
          setFormValues({});
          if (typeof onSuccess === 'function') onSuccess();
        })
        .catch((err) => {
          const msg = err?.response?.data?.message ?? err?.message ?? '提交失败，请检查网络或稍后重试';
          message.error(msg);
        })
        .finally(() => setLoading(false));
    } catch (err) {
      setLoading(false);
      const msg = err?.message ?? '提交失败，请检查网络或稍后重试';
      message.error(msg);
    }
  };

  return (
    <Card title="健康数据录入" extra={<span style={{ fontSize: 12, color: '#8c8c8c' }}>以下为健康参考信息，不作为诊断依据</span>}>
      <Alert
        type="info"
        showIcon
        message="健康参考信息"
        description="本页数据仅供您个人参考，不进行自动诊断，不生成医疗结论。如有不适请及时就医。"
        style={{ marginBottom: 24 }}
      />
      {abnormalFields.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message="当前数值超出常见参考范围"
          description={`以下指标超出常见参考范围：${abnormalFields.join('、')}。请确认是否输入正确，如有不适请及时就医。您仍可提交记录，系统不做医学判断。`}
          style={{ marginBottom: 24 }}
        />
      )}
      <Form
        form={form}
        {...layout}
        onFinish={onFinish}
        onValuesChange={(_, allValues) => setFormValues(allValues)}
        initialValues={{
          record_date: dayjs(),
          height_cm: null,
          exercise_minutes: 0
        }}
      >
        <Form.Item
          name="height_cm"
          label="身高 (cm)"
          rules={[{ type: 'number', min: HEALTH_LIMITS.height_cm.min, max: HEALTH_LIMITS.height_cm.max, message: `身高范围为 ${HEALTH_LIMITS.height_cm.min}-${HEALTH_LIMITS.height_cm.max} cm` }]}
        >
          <InputNumber
            min={HEALTH_LIMITS.height_cm.min}
            max={HEALTH_LIMITS.height_cm.max}
            step={0.1}
            placeholder="如 170"
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item
          name="record_date"
          label="记录日期"
          rules={[{ required: true, message: '请选择记录日期' }]}
        >
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          name="systolic"
          label="收缩压 (mmHg)"
          rules={[{ required: true, message: '请输入收缩压' }]}
        >
          <InputNumber
            min={HEALTH_LIMITS.systolic.min}
            max={HEALTH_LIMITS.systolic.max}
            placeholder="如 120"
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item
          name="diastolic"
          label="舒张压 (mmHg)"
          rules={[{ required: true, message: '请输入舒张压' }]}
        >
          <InputNumber
            min={HEALTH_LIMITS.diastolic.min}
            max={HEALTH_LIMITS.diastolic.max}
            placeholder="如 80"
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item
          name="blood_sugar"
          label="血糖 (mmol/L)"
          rules={[{ required: true, message: '请输入血糖' }]}
        >
          <InputNumber
            min={HEALTH_LIMITS.blood_sugar.min}
            max={HEALTH_LIMITS.blood_sugar.max}
            step={0.1}
            placeholder="如 5.6"
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item
          name="heart_rate"
          label="心率 (次/分)"
          rules={[{ required: true, message: '请输入心率' }]}
        >
          <InputNumber
            min={HEALTH_LIMITS.heart_rate.min}
            max={HEALTH_LIMITS.heart_rate.max}
            placeholder="如 72"
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item
          name="weight"
          label="体重 (kg)"
          rules={[{ required: true, message: '请输入体重' }]}
        >
          <InputNumber
            min={HEALTH_LIMITS.weight.min}
            max={HEALTH_LIMITS.weight.max}
            step={0.1}
            placeholder="如 65"
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item
          name="exercise_minutes"
          label="运动时长 (分钟)"
          rules={[{ type: 'number', min: 0, message: '运动时长不能为负数' }]}
        >
          <InputNumber
            min={HEALTH_LIMITS.exercise_minutes.min}
            max={HEALTH_LIMITS.exercise_minutes.max}
            placeholder="如 30"
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item {...tailLayout}>
          <Button type="primary" htmlType="submit" loading={loading}>
            提交记录
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}

export default HealthRecordForm;
