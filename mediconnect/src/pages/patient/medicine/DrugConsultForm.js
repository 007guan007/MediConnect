import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, message } from 'antd';
import { createDrugConsultation, getMedicines } from '../../../api/medicine';

const { TextArea } = Input;

/**
 * 针对某药品发起咨询：Form + TextArea，POST /api/drug-consultations
 * 支持从详情页传入 medicine，或表单内选择药品
 */
function DrugConsultForm({ visible, medicine, onClose, onSuccess }) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [medicineOptions, setMedicineOptions] = useState([]);
  const needSelectMedicine = !medicine || !medicine.id;

  useEffect(() => {
    if (visible && needSelectMedicine) {
      getMedicines()
        .then((data) => setMedicineOptions(Array.isArray(data) ? data : []))
        .catch(() => setMedicineOptions([]));
    }
  }, [visible, needSelectMedicine]);

  const handleSubmit = () => {
    const selectedId = medicine?.id ?? form.getFieldValue('medicine_id');
    if (!selectedId) {
      message.warning('请先选择药品');
      return;
    }
    form.validateFields().then((values) => {
      const q = values.question?.trim?.();
      if (!q) {
        message.warning('请填写咨询内容');
        return;
      }
      setLoading(true);
      createDrugConsultation({
        medicine_id: selectedId,
        question: q
      })
        .then(() => {
          message.success('已提交，请等待医生回复');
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

  return (
    <Modal
      title="药品咨询"
      open={visible}
      onOk={handleSubmit}
      onCancel={handleCancel}
      confirmLoading={loading}
      destroyOnHidden
      okText="提交"
      width={520}
    >
      {medicine && medicine.id ? (
        <p style={{ marginBottom: 12 }}>
          <strong>当前药品：</strong>{medicine.name}
        </p>
      ) : null}
      <Form form={form} layout="vertical" initialValues={{ medicine_id: undefined }}>
        {needSelectMedicine && (
          <Form.Item
            name="medicine_id"
            label="选择药品"
            rules={[{ required: true, message: '请选择要咨询的药品' }]}
          >
            <Select
              placeholder="请选择药品"
              showSearch
              optionFilterProp="label"
              options={medicineOptions.map((m) => ({ value: m.id, label: `${m.name}${m.spec ? ' ' + m.spec : ''}` }))}
            />
          </Form.Item>
        )}
        <Form.Item
          name="question"
          label="咨询内容"
          rules={[{ required: true, message: '请填写咨询内容' }, { max: 2000, message: '不超过 2000 字' }]}
        >
          <TextArea rows={5} placeholder="请描述您的疑问（仅供参考，不生成用药结论）" maxLength={2000} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default DrugConsultForm;
