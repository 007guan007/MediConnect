import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Space, Tag, Drawer, Alert } from 'antd';
import { MedicineBoxOutlined, MessageOutlined } from '@ant-design/icons';
import { getDoctorDrugConsultations, getDoctorDrugConsultation } from '../../../api/doctorMedicine';
import DrugDetailForDoctor from './DrugDetailForDoctor';
import { DRUG_CONSULT_STATUS } from '../../../utils/constants';
import { formatTimestamp } from '../../../utils/format';

/**
 * 药品咨询列表：患者信息、药品名称、咨询问题、时间、状态；按状态筛选；查看药品、回复
 */
function DrugConsultList({ statusFilter, onReply }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailVisible, setDetailVisible] = useState(false);
  const [detailMedicine, setDetailMedicine] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = () => {
    setLoading(true);
    getDoctorDrugConsultations({ status: statusFilter || undefined })
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const showDrugDetail = (record) => {
    setDetailVisible(true);
    setDetailMedicine(null);
    setDetailLoading(true);
    getDoctorDrugConsultation(record.id)
      .then((data) => setDetailMedicine(data.medicine || null))
      .catch(() => setDetailMedicine(null))
      .finally(() => setDetailLoading(false));
  };

  const columns = [
    { title: '患者', dataIndex: 'patient_label', key: 'patient_label', width: 100, render: (v) => v || '—' },
    { title: '药品名称', dataIndex: 'medicine_name', key: 'medicine_name', width: 140, render: (v) => v || '—' },
    {
      title: '咨询问题',
      dataIndex: 'question',
      key: 'question',
      ellipsis: true,
      render: (v) => (v ? (v.length > 40 ? v.slice(0, 40) + '…' : v) : '—')
    },
    {
      title: '咨询时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 165,
      render: (v) => (v ? formatTimestamp(v) : '—')
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (v) => {
        const s = DRUG_CONSULT_STATUS[v] || { text: v, color: 'default' };
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      render: (_, row) => (
        <Space>
          <Button type="link" size="small" icon={<MedicineBoxOutlined />} onClick={() => showDrugDetail(row)}>
            查看药品
          </Button>
          {row.status === 'pending' && (
            <Button type="link" size="small" icon={<MessageOutlined />} onClick={() => typeof onReply === 'function' && onReply(row)}>
              回复
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <Card title="药品咨询列表">
      <Alert
        type="info"
        showIcon
        message="仅已接诊患者"
        description="仅可查看与回复已授权（已接诊）患者的药品咨询。不允许修改药品基础信息，不进行自动用药推荐。"
        style={{ marginBottom: 16 }}
      />
      <Table
        rowKey="id"
        columns={columns}
        dataSource={list}
        loading={loading}
        scroll={{ x: 700 }}
        pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条` }}
        size="small"
      />
      <Drawer
        title="药品详情（辅助查看）"
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
        width={520}
      >
        {detailLoading ? <span>加载中…</span> : <DrugDetailForDoctor medicine={detailMedicine} />}
      </Drawer>
    </Card>
  );
}

export default DrugConsultList;
