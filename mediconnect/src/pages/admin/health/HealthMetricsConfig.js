import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Modal, Form, Input, InputNumber, Switch, message, Space, Tag } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { getHealthMetrics, createOrUpdateHealthMetric, toggleHealthMetric } from '../../../api/adminHealth';

/**
 * 健康指标配置管理：Table + 新增/编辑 Modal + 启用/禁用
 */
function HealthMetricsConfig() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    getHealthMetrics()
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
      key: record.key,
      name: record.name,
      unit: record.unit,
      min: record.min,
      max: record.max,
      enabled: record.enabled
    });
    setModalVisible(true);
  };

  const handleSubmit = () => {
    form.validateFields().then((values) => {
      setSubmitting(true);
      const body = {
        ...values,
        enabled: values.enabled !== false
      };
      if (editingId) body.id = editingId;
      createOrUpdateHealthMetric(body)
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
    toggleHealthMetric(record.id, next)
      .then(() => {
        message.success(next ? '已启用' : '已禁用');
        load();
      })
      .catch((err) => message.error(err.message || '操作失败'));
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 70 },
    { title: '指标名称', dataIndex: 'name', key: 'name', width: 120 },
    { title: '单位', dataIndex: 'unit', key: 'unit', width: 80 },
    {
      title: '参考区间',
      key: 'range',
      render: (_, row) => `${row.min} – ${row.max}`
    },
    {
      title: '状态',
      dataIndex: 'enabled',
      key: 'enabled',
      width: 90,
      render: (v) => <Tag color={v ? 'green' : 'default'}>{v ? '启用' : '禁用'}</Tag>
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
            {row.enabled ? '禁用' : '启用'}
          </Button>
        </Space>
      )
    }
  ];

  return (
    <Card
      title="健康指标配置管理"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
          新增指标
        </Button>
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
        title={editingId ? '编辑指标' : '新增指标'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        confirmLoading={submitting}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" initialValues={{ enabled: true }}>
          <Form.Item name="key" label="指标键名" rules={[{ required: true }]}>
            <Input placeholder="如 systolic" disabled={!!editingId} />
          </Form.Item>
          <Form.Item name="name" label="指标名称" rules={[{ required: true }]}>
            <Input placeholder="如 收缩压" />
          </Form.Item>
          <Form.Item name="unit" label="单位">
            <Input placeholder="如 mmHg" />
          </Form.Item>
          <Form.Item name="min" label="参考下限" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="max" label="参考上限" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="enabled" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}

export default HealthMetricsConfig;
