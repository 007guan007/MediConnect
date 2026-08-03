import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Checkbox, message, Collapse, Typography } from 'antd';
import { submitDrugConsultationReply, getDoctorDrugConsultation } from '../../../api/doctorMedicine';

const { TextArea } = Input;
const { Text } = Typography;

/**
 * 药品咨询回复弹窗：回复文本 + “建议线下就医”复选框，提交到 POST /api/doctor/drug-consultations/reply
 * 展示当前咨询药品的简要说明（功效、用法、禁忌），辅助医生回复
 */
function DrugConsultReplyModal({ visible, consultation, onClose, onSuccess }) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (visible && consultation?.id) {
      setDetailLoading(true);
      setDetail(null);
      getDoctorDrugConsultation(consultation.id)
        .then((data) => setDetail(data))
        .catch(() => setDetail(null))
        .finally(() => setDetailLoading(false));
    }
  }, [visible, consultation?.id]);

  const handleSubmit = () => {
    if (!consultation || !consultation.id) {
      message.warning('请选择咨询');
      return;
    }
    form.validateFields().then((values) => {
      setLoading(true);
      submitDrugConsultationReply({
        id: consultation.id,
        reply: values.reply.trim(),
        suggest_offline: values.suggest_offline === true
      })
        .then(() => {
          message.success('已回复');
          form.resetFields();
          onClose();
          if (typeof onSuccess === 'function') onSuccess();
        })
        .catch((err) => message.error(err.message || '提交失败'))
        .finally(() => setLoading(false));
    });
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  const medicine = detail?.medicine;

  return (
    <Modal
      title="回复药品咨询"
      open={visible}
      onOk={handleSubmit}
      onCancel={handleCancel}
      confirmLoading={loading}
      destroyOnHidden
      okText="提交回复"
      width={640}
    >
      {consultation && (
        <div style={{ marginBottom: 16 }}>
          <p><strong>患者：</strong>{consultation.patient_label || `患者${consultation.patient_id}`}</p>
          <p><strong>药品：</strong>{consultation.medicine_name}</p>
          <p><strong>咨询内容：</strong></p>
          <div style={{ background: '#fafafa', padding: 12, marginTop: 4 }}>{consultation.question}</div>
        </div>
      )}
      {detailLoading ? (
        <Text type="secondary">加载药品参考信息…</Text>
      ) : medicine && (
        <Collapse
          size="small"
          items={[
            {
              key: '1',
              label: '药品参考（功效、用法、禁忌）',
              children: (
                <div style={{ fontSize: 13 }}>
                  {medicine.efficacy && <p><strong>功效：</strong>{medicine.efficacy}</p>}
                  {medicine.usage_info && <p><strong>用法用量：</strong>{medicine.usage_info}</p>}
                  {medicine.contraindications && <p><strong>禁忌：</strong>{medicine.contraindications}</p>}
                  {medicine.adverse_effects && <p><strong>不良反应：</strong>{medicine.adverse_effects}</p>}
                </div>
              )
            }
          ]}
          style={{ marginBottom: 16 }}
        />
      )}
      <Form form={form} layout="vertical" initialValues={{ suggest_offline: false }}>
        <Form.Item
          name="reply"
          label="回复内容"
          rules={[{ required: true, message: '请填写回复内容' }, { max: 2000, message: '不超过 2000 字' }]}
        >
          <TextArea rows={5} placeholder="请填写专业回复（不进行自动用药推荐）" maxLength={2000} showCount />
        </Form.Item>
        <Form.Item name="suggest_offline" valuePropName="checked">
          <Checkbox>建议线下就医</Checkbox>
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default DrugConsultReplyModal;
