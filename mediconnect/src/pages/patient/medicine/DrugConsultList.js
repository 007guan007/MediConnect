import React, { useState, useEffect } from 'react';
import { Card, Table, Drawer, Typography, Tag, Alert } from 'antd';
import { getDrugConsultations, getDrugConsultation } from '../../../api/medicine';
import { DRUG_CONSULT_STATUS_PATIENT } from '../../../utils/constants';
import { formatTimestamp } from '../../../utils/format';

const { Text } = Typography;

/**
 * 咨询记录列表：只读，状态、查看回复，不允许编辑或删除
 */
function DrugConsultList() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = () => {
    setLoading(true);
    getDrugConsultations()
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openDetail = (record) => {
    setDrawerVisible(true);
    setDetail(null);
    setDetailLoading(true);
    getDrugConsultation(record.id)
      .then((data) => setDetail(data))
      .catch(() => setDetail(null))
      .finally(() => setDetailLoading(false));
  };

  const columns = [
    { title: '药品名称', dataIndex: 'medicine_name', key: 'medicine_name', width: 140, render: (v) => v || '—' },
    {
      title: '咨询内容摘要',
      dataIndex: 'question',
      key: 'question',
      ellipsis: true,
      render: (v) => (v ? (v.length > 50 ? v.slice(0, 50) + '…' : v) : '—')
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (v) => {
        const s = DRUG_CONSULT_STATUS_PATIENT[v] || { text: v, color: 'default' };
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '咨询时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (v) => (v ? formatTimestamp(v) : '—')
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_, row) => (
        <a onClick={() => openDetail(row)}>查看</a>
      )
    }
  ];

  return (
    <Card title="我的药品咨询">
      <Alert
        type="info"
        showIcon
        message="仅展示记录"
        description="咨询记录仅支持查看，不可编辑或删除。回复内容仅供参考，不生成用药结论。"
        style={{ marginBottom: 16 }}
      />
      <Table
        rowKey="id"
        columns={columns}
        dataSource={list}
        loading={loading}
        pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条` }}
        size="small"
      />
      <Drawer
        title="咨询详情"
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        width={520}
      >
        {detailLoading ? (
          <Text type="secondary">加载中…</Text>
        ) : detail ? (
          <div>
            <p><strong>药品：</strong>{detail.medicine_name}</p>
            <p><strong>咨询时间：</strong>{detail.created_at ? detail.created_at.replace('T', ' ').slice(0, 19) : '—'}</p>
            <p><strong>状态：</strong>
              {DRUG_CONSULT_STATUS_PATIENT[detail.status] ? <Tag color={DRUG_CONSULT_STATUS_PATIENT[detail.status].color}>{DRUG_CONSULT_STATUS_PATIENT[detail.status].text}</Tag> : detail.status}
            </p>
            <p><strong>我的咨询：</strong></p>
            <div style={{ background: '#fafafa', padding: 12, marginBottom: 16 }}>{detail.question || '—'}</div>
            {detail.reply && (
              <>
                <p><strong>医生回复：</strong></p>
                <div style={{ background: '#f6ffed', padding: 12 }}>{detail.reply}</div>
              </>
            )}
          </div>
        ) : (
          <Text type="secondary">暂无内容</Text>
        )}
      </Drawer>
    </Card>
  );
}

export default DrugConsultList;
