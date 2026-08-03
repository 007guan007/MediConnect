import React, { useState } from 'react';
import { Modal, Form, Input, message } from 'antd';
import { addPatientByPhone } from '../../../api/doctorPatient';

/**
 * 手动添加患者弹窗（通过手机号关联）
 */
function PatientAddModal({ visible, onClose, onSuccess }) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleOk = () => {
    form.validateFields().then((values) => {
      setLoading(true);
      addPatientByPhone(values.phone)
        .then((res) => {
          message.success(res.message || '已添加');
          form.resetFields();
          onClose();
          if (typeof onSuccess === 'function') onSuccess(res);
        })
        .catch((err) => message.error(err.message || '添加失败'))
        .finally(() => setLoading(false));
    });
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      title="添加患者"
      open={visible}
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={loading}
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="phone"
          label="患者手机号"
          rules={[{ required: true, message: '请输入患者手机号' }]}
        >
          <Input placeholder="请输入已注册患者的手机号" maxLength={20} />
        </Form.Item>
        <p style={{ color: '#666', fontSize: 12 }}>
          仅可关联已注册的患者，若患者未注册请提示其先完成注册。
        </p>
      </Form>
    </Modal>
  );
}

export default PatientAddModal;
