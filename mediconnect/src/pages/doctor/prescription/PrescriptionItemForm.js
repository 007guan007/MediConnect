import React, { useState, useEffect } from 'react';
import { Form, Select, Input, InputNumber, Button, Space, Table } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { getMedicines } from '../../../api/medicine';

/**
 * 处方药品明细编辑
 */
function PrescriptionItemForm({ value = [], onChange }) {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    getMedicines({})
      .then((data) => setMedicines(Array.isArray(data) ? data : []))
      .catch(() => setMedicines([]))
      .finally(() => setLoading(false));
  }, []);

  const items = Array.isArray(value) ? value : [];

  const addItem = () => {
    const next = [...items, { medicine_id: null, medicine_name: '', spec: '', dosage: '', frequency: '', duration: '', quantity: null, usage_method: '' }];
    onChange?.(next);
  };

  const removeItem = (idx) => {
    const next = items.filter((_, i) => i !== idx);
    onChange?.(next);
  };

  const updateItem = (idx, field, val) => {
    const next = [...items];
    const current = next[idx] || {};
    let nextItem = { ...current, [field]: val };
    if (field === 'medicine_id' && val) {
      const med = medicines.find((m) => m.id === val || m.id === Number(val));
      if (med) {
        nextItem = { ...nextItem, medicine_name: med.name, spec: med.spec || '' };
      }
    }
    next[idx] = nextItem;
    onChange?.(next);
  };

  return (
    <div>
      <Table
        size="small"
        dataSource={items}
        rowKey={(_, i) => i}
        pagination={false}
        columns={[
          {
            title: '药品',
            key: 'medicine',
            render: (_, __, idx) => (
              <Select
                placeholder="选择药品"
                showSearch
                optionFilterProp="label"
                style={{ width: '100%', minWidth: 140 }}
                value={items[idx]?.medicine_id}
                onChange={(v) => updateItem(idx, 'medicine_id', v)}
                options={medicines.map((m) => ({ value: m.id, label: `${m.name}${m.spec ? ` (${m.spec})` : ''}` }))}
                loading={loading}
              />
            )
          },
          {
            title: '用法',
            key: 'usage',
            width: 120,
            render: (_, __, idx) => (
              <Input
                placeholder="如：口服"
                value={items[idx]?.usage_method}
                onChange={(e) => updateItem(idx, 'usage_method', e.target.value)}
                size="small"
              />
            )
          },
          {
            title: '单次',
            key: 'dosage',
            width: 80,
            render: (_, __, idx) => (
              <Input
                placeholder="1片"
                value={items[idx]?.dosage}
                onChange={(e) => updateItem(idx, 'dosage', e.target.value)}
                size="small"
              />
            )
          },
          {
            title: '频次',
            key: 'frequency',
            width: 90,
            render: (_, __, idx) => (
              <Input
                placeholder="每日3次"
                value={items[idx]?.frequency}
                onChange={(e) => updateItem(idx, 'frequency', e.target.value)}
                size="small"
              />
            )
          },
          {
            title: '疗程',
            key: 'duration',
            width: 70,
            render: (_, __, idx) => (
              <Input
                placeholder="7天"
                value={items[idx]?.duration}
                onChange={(e) => updateItem(idx, 'duration', e.target.value)}
                size="small"
              />
            )
          },
          {
            title: '数量',
            key: 'quantity',
            width: 70,
            render: (_, __, idx) => (
              <InputNumber
                min={1}
                value={items[idx]?.quantity}
                onChange={(v) => updateItem(idx, 'quantity', v)}
                size="small"
                style={{ width: '100%' }}
              />
            )
          },
          {
            title: '',
            key: 'action',
            width: 50,
            render: (_, __, idx) => (
              <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => removeItem(idx)} />
            )
          }
        ]}
      />
      <Button type="dashed" icon={<PlusOutlined />} onClick={addItem} style={{ marginTop: 8 }}>
        添加药品
      </Button>
    </div>
  );
}

export default PrescriptionItemForm;
