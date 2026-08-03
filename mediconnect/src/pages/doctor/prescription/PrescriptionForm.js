import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Form, Select, Input, InputNumber, Button, message, Tabs } from 'antd';
import { getPatientList } from '../../../api/doctorPatient';
import {
  getPrescriptionDetail,
  createPrescription,
  updatePrescription,
  signPrescription,
  submitPrescription
} from '../../../api/prescription';
import PrescriptionItemForm from './PrescriptionItemForm';
import PrescriptionSignature from './PrescriptionSignature';

const { TextArea } = Input;

function dataURLtoBlob(dataurl) {
  const arr = dataurl.split(',');
  const mime = (arr[0].match(/:(.*?);/) || [])[1] || 'image/png';
  const bstr = atob(arr[1] || '');
  const n = bstr.length;
  const u8arr = new Uint8Array(n);
  for (let i = 0; i < n; i++) u8arr[i] = bstr.charCodeAt(i);
  return new Blob([u8arr], { type: mime });
}

/**
 * 开具/编辑处方表单
 */
function PrescriptionForm({ prescriptionId, patientId, visible, onClose, onSuccess }) {
  const [form] = Form.useForm();
  const [patientList, setPatientList] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signing, setSigning] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [signatureDone, setSignatureDone] = useState(false);

  const isEdit = !!prescriptionId;

  useEffect(() => {
    if (visible) {
      getPatientList()
        .then((data) => setPatientList(Array.isArray(data) ? data : []))
        .catch(() => setPatientList([]));
    }
  }, [visible]);

  useEffect(() => {
    if (visible && prescriptionId) {
      setLoading(true);
      getPrescriptionDetail(prescriptionId)
        .then((d) => {
          setCurrentId(d.id);
          form.setFieldsValue({
            patient_id: d.patient_id,
            diagnosis: d.diagnosis,
            remark: d.remark,
            valid_days: d.valid_days ?? 3
          });
          setItems((d.items || []).map((it) => ({ ...it, medicine_id: it.medicine_id })));
          setSignatureDone(!!d.signature_url);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else if (visible && patientId) {
      form.setFieldsValue({ patient_id: patientId });
      setItems([]);
      setCurrentId(null);
      setSignatureDone(false);
    } else if (visible) {
      form.resetFields();
      setItems([]);
      setCurrentId(null);
      setSignatureDone(false);
    }
  }, [visible, prescriptionId, patientId]);

  const handleSave = (andSubmit = false) => {
    form.validateFields().then((values) => {
      if (items.length === 0) {
        message.warning('请至少添加一种药品');
        return;
      }
      setSubmitting(true);
      const body = {
        patient_id: values.patient_id,
        diagnosis: values.diagnosis,
        remark: values.remark,
        valid_days: values.valid_days ?? 3,
        items: items.filter((it) => it.medicine_id && it.medicine_name)
      };
      const promise = isEdit && currentId ? updatePrescription(currentId, body) : createPrescription(body);
      promise
        .then((res) => {
          const id = res.prescription?.id || currentId;
          setCurrentId(id);
          if (andSubmit) {
            if (!signatureDone) {
              message.warning('请先完成电子签名');
              setSubmitting(false);
              return;
            }
            submitPrescription(id)
              .then(() => {
                message.success('已提交');
                onClose();
                if (typeof onSuccess === 'function') onSuccess();
              })
              .catch((err) => message.error(err.message))
              .finally(() => setSubmitting(false));
          } else {
            message.success(isEdit ? '已更新' : '已创建');
            if (!andSubmit) {
              setSubmitting(false);
            }
          }
        })
        .catch((err) => {
          message.error(err.message || '保存失败');
          setSubmitting(false);
        });
    });
  };

  const handleSign = useCallback(
    (dataUrl) => {
      if (!currentId) {
        message.warning('请先保存处方');
        return;
      }
      const blob = dataURLtoBlob(dataUrl);
      const formData = new FormData();
      formData.append('signature', blob, 'signature.png');
      setSigning(true);
      signPrescription(currentId, formData)
        .then(() => {
          setSignatureDone(true);
          message.success('签名已保存');
        })
        .catch((err) => message.error(err.message || '签名失败'))
        .finally(() => setSigning(false));
    },
    [currentId]
  );

  const handleSubmit = () => {
    if (!currentId) {
      handleSave(true);
      return;
    }
    if (!signatureDone) {
      message.warning('请先完成电子签名');
      return;
    }
    setSubmitting(true);
    submitPrescription(currentId)
      .then(() => {
        message.success('已提交');
        onClose();
        if (typeof onSuccess === 'function') onSuccess();
      })
      .catch((err) => message.error(err.message))
      .finally(() => setSubmitting(false));
  };

  const handleClose = () => {
    form.resetFields();
    setItems([]);
    setCurrentId(null);
    setSignatureDone(false);
    onClose();
  };

  const tabItems = [
    {
      key: 'basic',
      label: '基本信息',
      children: (
        <Form form={form} layout="vertical">
          <Form.Item
            name="patient_id"
            label="选择患者"
            rules={[{ required: true, message: '请选择患者' }]}
          >
            <Select
              placeholder="选择患者"
              showSearch
              optionFilterProp="label"
              options={patientList.map((p) => ({
                value: p.id,
                label: `${p.name || '患者'}${p.phone ? ` (${p.phone})` : ''}`
              }))}
              disabled={!!patientId}
            />
          </Form.Item>
          <Form.Item name="diagnosis" label="诊断">
            <TextArea rows={3} placeholder="请输入诊断" />
          </Form.Item>
          <Form.Item name="remark" label="医嘱/备注">
            <TextArea rows={2} placeholder="医嘱或注意事项" />
          </Form.Item>
          <Form.Item name="valid_days" label="有效期（天）" initialValue={3}>
            <InputNumber min={1} max={30} style={{ width: 100 }} />
          </Form.Item>
        </Form>
      )
    },
    {
      key: 'items',
      label: '药品明细',
      children: <PrescriptionItemForm value={items} onChange={setItems} />
    },
    {
      key: 'sign',
      label: '电子签名',
      children: (
        <div>
          {signatureDone ? (
            <p style={{ color: '#52c41a' }}>已完成签名</p>
          ) : (
            <>
              <p style={{ marginBottom: 8 }}>请在下方签名区域签名</p>
              <PrescriptionSignature onSave={handleSign} disabled={signing || !currentId} />
              {!currentId && (
                <p style={{ color: '#999', fontSize: 12, marginTop: 8 }}>请先保存处方后再签名</p>
              )}
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <Modal
      title={isEdit ? '编辑处方' : '开具处方'}
      open={visible}
      onCancel={handleClose}
      width={640}
      footer={[
        <span key="left">
          {!currentId ? (
            <span style={{ color: '#999', fontSize: 12 }}>保存后将可签名并提交</span>
          ) : signatureDone ? (
            <span style={{ color: '#52c41a', fontSize: 12 }}>已签名，可提交</span>
          ) : null}
        </span>,
        <Button key="cancel" onClick={handleClose}>
          取消
        </Button>,
        <Button key="save" onClick={() => handleSave(false)} loading={submitting}>
          保存草稿
        </Button>,
        <Button
          key="submit"
          type="primary"
          onClick={handleSubmit}
          loading={submitting}
          disabled={!currentId || !signatureDone}
        >
          提交
        </Button>
      ]}
    >
      {loading ? null : <Tabs items={tabItems} />}
    </Modal>
  );
}

export default PrescriptionForm;
