import React, { useState, useEffect } from 'react';
import {
  Drawer,
  Descriptions,
  Table,
  Button,
  Space,
  Tag,
  Popconfirm,
  Spin,
  Image
} from 'antd';
import { EditOutlined, PrinterOutlined, DeleteOutlined } from '@ant-design/icons';
import { getPrescriptionDetail } from '../../../api/prescription';
import { PRESCRIPTION_STATUS_DOCTOR } from '../../../utils/constants';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';

/**
 * 处方详情 Drawer
 */
function PrescriptionDetail({ id, visible, onClose, onRefresh, onEdit, onDelete, onSubmit, onCancel, onPrint }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !id) {
      setDetail(null);
      return;
    }
    setLoading(true);
    getPrescriptionDetail(id)
      .then((data) => setDetail(data))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [visible, id]);

  const itemColumns = [
    { title: '序号', width: 60, render: (_, __, idx) => idx + 1 },
    { title: '药品名称', dataIndex: 'medicine_name', key: 'medicine_name' },
    { title: '规格', dataIndex: 'spec', key: 'spec', width: 100 },
    {
      title: '用法用量',
      key: 'usage',
      render: (_, r) =>
        [r.dosage, r.frequency, r.duration, r.usage_method].filter(Boolean).join(' ') || '—'
    },
    { title: '数量', dataIndex: 'quantity', key: 'quantity', width: 80 }
  ];

  if (!detail) return null;

  const canEdit = detail.status === 'draft' || detail.status === 'rejected';
  const canSubmit = canEdit && detail.signature_url && detail.items?.length > 0;
  const canPrint = detail.status === 'approved' || detail.status === 'completed' || detail.status === 'dispensed';

  return (
    <Drawer
      title={`处方 ${detail.prescription_no || ''}`}
      placement="right"
      width={Math.min(560, window.innerWidth - 48)}
      open={visible}
      onClose={onClose}
      destroyOnHidden
    >
      {loading ? (
        <Spin />
      ) : (
        <>
          <Descriptions column={1} size="small">
            <Descriptions.Item label="处方编号">{detail.prescription_no || '—'}</Descriptions.Item>
            <Descriptions.Item label="患者">{detail.patient_name || '—'}</Descriptions.Item>
            <Descriptions.Item label="诊断">{detail.diagnosis || '—'}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={(PRESCRIPTION_STATUS_DOCTOR[detail.status] || {}).color}>
                {(PRESCRIPTION_STATUS_DOCTOR[detail.status] || {}).text || detail.status}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="有效期">{detail.valid_days || 3} 天</Descriptions.Item>
            <Descriptions.Item label="医嘱">{detail.remark || '—'}</Descriptions.Item>
            {detail.signature_url && (
              <Descriptions.Item label="医生签名">
                <Image src={`${BASE}${detail.signature_url}`} alt="签名" width={120} />
              </Descriptions.Item>
            )}
          </Descriptions>
          <div style={{ marginTop: 16, marginBottom: 8, fontWeight: 500 }}>药品明细</div>
          <Table
            rowKey="id"
            columns={itemColumns}
            dataSource={detail.items || []}
            pagination={false}
            size="small"
          />
          <Space style={{ marginTop: 24 }}>
            {canEdit && (
              <Button icon={<EditOutlined />} onClick={() => typeof onEdit === 'function' && onEdit(detail.id, detail.patient_id)}>
                编辑
              </Button>
            )}
            {canSubmit && (
              <Popconfirm title="确定提交？签名后将自动审核通过" onConfirm={() => typeof onSubmit === 'function' && onSubmit(detail.id)}>
                <Button type="primary">提交审核</Button>
              </Popconfirm>
            )}
            {canPrint && (
              <Button icon={<PrinterOutlined />} onClick={() => typeof onPrint === 'function' && onPrint(detail.id)}>
                打印/导出
              </Button>
            )}
            {detail.status === 'draft' && (
              <Popconfirm title="确定删除？" onConfirm={() => typeof onDelete === 'function' && onDelete(detail.id)}>
                <Button danger icon={<DeleteOutlined />}>
                  删除
                </Button>
              </Popconfirm>
            )}
            {(detail.status === 'pending_review' || detail.status === 'approved') && (
              <Popconfirm title="确定取消？" onConfirm={() => typeof onCancel === 'function' && onCancel(detail.id)}>
                <Button danger>取消处方</Button>
              </Popconfirm>
            )}
          </Space>
        </>
      )}
    </Drawer>
  );
}

export default PrescriptionDetail;
