import React, { useState, useEffect } from 'react';
import { Card, Table, Input, Select, Button, Space, Tag, message } from 'antd';
import { PlusOutlined, SearchOutlined, EyeOutlined, EditOutlined } from '@ant-design/icons';
import {
  getPrescriptionList,
  deletePrescription,
  submitPrescription,
  cancelPrescription,
  openPrescriptionPrint
} from '../../../api/prescription';
import PrescriptionDetail from './PrescriptionDetail';
import PrescriptionForm from './PrescriptionForm';
import { PRESCRIPTION_STATUS_DOCTOR } from '../../../utils/constants';
import { formatTimestamp } from '../../../utils/format';

/**
 * 处方列表：支持按状态/时间筛选，搜索处方编号，查看、编辑、打印
 */
function PrescriptionList() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [detailVisible, setDetailVisible] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const [formVisible, setFormVisible] = useState(false);
  const [formPrescriptionId, setFormPrescriptionId] = useState(null);
  const [formPatientId, setFormPatientId] = useState(null);

  const load = () => {
    setLoading(true);
    getPrescriptionList({ status: statusFilter || undefined, keyword: keyword || undefined })
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleSearch = () => load();

  const showDetail = (id) => {
    setDetailId(id);
    setDetailVisible(true);
  };

  const showForm = (prescriptionId, patientId) => {
    setFormPrescriptionId(prescriptionId);
    setFormPatientId(patientId);
    setFormVisible(true);
  };

  const handleDelete = (id) => {
    deletePrescription(id)
      .then(() => {
        message.success('已删除');
        load();
      })
      .catch((err) => message.error(err.message));
  };

  const handleSubmit = (id) => {
    submitPrescription(id)
      .then(() => {
        message.success('已提交');
        load();
        if (detailId === id) setDetailId(id);
      })
      .catch((err) => message.error(err.message));
  };

  const handleCancel = (id) => {
    cancelPrescription(id)
      .then(() => {
        message.success('已取消');
        load();
        setDetailVisible(false);
      })
      .catch((err) => message.error(err.message));
  };

  const handlePrint = (id) => {
    openPrescriptionPrint(id).catch((err) => message.error(err.message || '打开失败'));
  };

  const columns = [
    { title: '处方编号', dataIndex: 'prescription_no', key: 'prescription_no', width: 140 },
    { title: '患者', dataIndex: 'patient_name', key: 'patient_name', width: 100 },
    {
      title: '诊断',
      dataIndex: 'diagnosis',
      key: 'diagnosis',
      ellipsis: true,
      render: (v) => (v ? (v.length > 20 ? v.slice(0, 20) + '…' : v) : '—')
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (v) => {
        const s = PRESCRIPTION_STATUS_DOCTOR[v] || { text: v, color: 'default' };
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 165,
      render: (v) => (v ? formatTimestamp(v) : '—')
    },
    {
      title: '操作',
      key: 'action',
      width: 240,
      render: (_, row) => (
        <Space wrap>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => showDetail(row.id)}>
            查看
          </Button>
          {(row.status === 'draft' || row.status === 'rejected') && (
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => showForm(row.id, row.patient_id)}>
              编辑
            </Button>
          )}
          {(row.status === 'approved' || row.status === 'completed') && (
            <Button type="link" size="small" onClick={() => handlePrint(row.id)}>
              打印
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <>
      <Card
        title="处方列表"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => showForm(null, null)}>
            开具处方
          </Button>
        }
      >
        <Space style={{ marginBottom: 16 }} wrap>
          <Input
            placeholder="搜索处方编号或患者"
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onPressEnter={handleSearch}
            style={{ width: 200 }}
          />
          <Select
            placeholder="状态"
            allowClear
            value={statusFilter || undefined}
            onChange={setStatusFilter}
            style={{ width: 120 }}
            options={Object.entries(PRESCRIPTION_STATUS_DOCTOR).map(([k, v]) => ({ value: k, label: v.text }))}
          />
          <Button type="primary" onClick={handleSearch}>
            查询
          </Button>
        </Space>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={list}
          loading={loading}
          scroll={{ x: 800 }}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          locale={{ emptyText: '暂无处方' }}
        />
      </Card>
      <PrescriptionDetail
        id={detailId}
        visible={detailVisible}
        onClose={() => { setDetailVisible(false); setDetailId(null); }}
        onRefresh={load}
        onEdit={(prescriptionId, patientId) => {
          setDetailVisible(false);
          showForm(prescriptionId, patientId);
        }}
        onDelete={handleDelete}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        onPrint={handlePrint}
      />
      <PrescriptionForm
        prescriptionId={formPrescriptionId}
        patientId={formPatientId}
        visible={formVisible}
        onClose={() => { setFormVisible(false); setFormPrescriptionId(null); setFormPatientId(null); }}
        onSuccess={() => {
          setFormVisible(false);
          setFormPrescriptionId(null);
          setFormPatientId(null);
          load();
        }}
      />
    </>
  );
}

export default PrescriptionList;
