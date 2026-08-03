import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Modal, Form, Input, Switch, message, Space, Tag } from 'antd';
import { PlusOutlined, UploadOutlined } from '@ant-design/icons';
import { getDrugs, createDrug, updateDrug, initSeedDrugs } from '../../../api/adminMedicine';
import DrugImport from './DrugImport';

const { TextArea } = Input;

/**
 * 药品信息管理：列表 + 新增/编辑 Modal + 启用/禁用
 */
function DrugList() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [initLoading, setInitLoading] = useState(false);
  const [importVisible, setImportVisible] = useState(false);

  const load = () => {
    setLoading(true);
    getDrugs()
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    form.resetFields();
    setModalVisible(true);
  };

  const openEdit = (record) => {
    setEditingId(record.id);
    form.setFieldsValue({
      name: record.name,
      spec: record.spec,
      efficacy: record.efficacy,
      usage_info: record.usage_info,
      adverse_effects: record.adverse_effects,
      contraindications: record.contraindications,
      is_prescription: record.is_prescription === 1 || record.is_prescription === true,
      enabled: record.enabled !== false
    });
    setModalVisible(true);
  };

  const handleSubmit = () => {
    form.validateFields().then((values) => {
      setSubmitting(true);
      const body = {
        name: values.name,
        spec: values.spec,
        efficacy: values.efficacy,
        usage_info: values.usage_info,
        adverse_effects: values.adverse_effects,
        contraindications: values.contraindications,
        is_prescription: values.is_prescription ? 1 : 0,
        enabled: values.enabled !== false
      };
      const promise = editingId ? updateDrug(editingId, body) : createDrug(body);
      promise
        .then(() => {
          message.success(editingId ? '已更新' : '已新增');
          setModalVisible(false);
          load();
        })
        .catch((err) => message.error(err.message || '保存失败'))
        .finally(() => setSubmitting(false));
    });
  };

  const handleToggle = (record) => {
    const next = !record.enabled;
    updateDrug(record.id, { enabled: next })
      .then(() => {
        message.success(next ? '已启用' : '已禁用');
        load();
      })
      .catch((err) => message.error(err.message || '操作失败'));
  };

  const handleInitSeed = () => {
    setInitLoading(true);
    initSeedDrugs()
      .then((res) => {
        message.success(res.message || '初始化完成');
        load();
      })
      .catch((err) => message.error(err.message || '初始化失败'))
      .finally(() => setInitLoading(false));
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 70 },
    { title: '药品名称', dataIndex: 'name', key: 'name', width: 140, ellipsis: true },
    { title: '规格', dataIndex: 'spec', key: 'spec', width: 120, ellipsis: true },
    {
      title: '是否处方药',
      dataIndex: 'is_prescription',
      key: 'is_prescription',
      width: 100,
      render: (v) => (v === 1 || v === true ? <Tag color="orange">处方药</Tag> : <Tag>非处方</Tag>)
    },
    {
      title: '状态',
      dataIndex: 'enabled',
      key: 'enabled',
      width: 90,
      render: (v) => <Tag color={v !== false ? 'green' : 'default'}>{v !== false ? '启用' : '禁用'}</Tag>
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      render: (_, row) => (
        <Space>
          <Button type="link" size="small" onClick={() => openEdit(row)}>
            编辑
          </Button>
          <Button type="link" size="small" onClick={() => handleToggle(row)}>
            {row.enabled !== false ? '禁用' : '启用'}
          </Button>
        </Space>
      )
    }
  ];

  return (
    <Card
      title="药品信息管理"
      extra={
        <Space>
          <Button onClick={handleInitSeed} loading={initLoading}>
            初始化示例药品
          </Button>
          <Button icon={<UploadOutlined />} onClick={() => setImportVisible(true)}>
            批量导入
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
            新增药品
          </Button>
        </Space>
      }
    >
      <Table
        rowKey="id"
        columns={columns}
        dataSource={list}
        loading={loading}
        pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条` }}
        size="small"
      />
      <Modal
        title={editingId ? '编辑药品' : '新增药品'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        confirmLoading={submitting}
        destroyOnHidden
        width={560}
      >
        <Form form={form} layout="vertical" initialValues={{ is_prescription: false, enabled: true }}>
          <Form.Item name="name" label="药品名称" rules={[{ required: true, message: '请填写药品名称' }]}>
            <Input placeholder="如 阿莫西林胶囊" />
          </Form.Item>
          <Form.Item name="spec" label="规格">
            <Input placeholder="如 0.25g*24粒" />
          </Form.Item>
          <Form.Item name="efficacy" label="功效/适应症">
            <TextArea rows={2} placeholder="如 用于敏感菌所致感染" />
          </Form.Item>
          <Form.Item name="usage_info" label="用法用量">
            <Input placeholder="如 口服，成人一次0.5g" />
          </Form.Item>
          <Form.Item name="adverse_effects" label="不良反应">
            <Input placeholder="如 恶心、呕吐、腹泻等" />
          </Form.Item>
          <Form.Item name="contraindications" label="禁忌">
            <Input placeholder="如 青霉素类药物过敏者禁用" />
          </Form.Item>
          <Form.Item name="is_prescription" label="是否处方药" valuePropName="checked">
            <Switch checkedChildren="处方药" unCheckedChildren="非处方" />
          </Form.Item>
          <Form.Item name="enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
      <DrugImport
        visible={importVisible}
        onClose={() => setImportVisible(false)}
        onSuccess={load}
      />
    </Card>
  );
}

export default DrugList;
