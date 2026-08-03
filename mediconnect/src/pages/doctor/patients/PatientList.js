import React, { useState, useEffect } from 'react';
import { Card, Table, Input, Select, Button, Space, Tag, message } from 'antd';
import { PlusOutlined, SearchOutlined, UserOutlined } from '@ant-design/icons';
import { getPatientList } from '../../../api/doctorPatient';
import PatientDetail from './PatientDetail';

const SOURCE_MAP = { consultation: '问诊', manual: '手动添加' };

/**
 * 患者列表组件：支持搜索、筛选、查看详情
 */
function PatientList({ onAddClick }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState(null);

  const load = () => {
    setLoading(true);
    getPatientList({ keyword: keyword || undefined, source: sourceFilter || undefined })
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [sourceFilter]);

  const handleSearch = () => load();

  const columns = [
    {
      title: '患者',
      dataIndex: 'name',
      key: 'name',
      render: (v, row) => (
        <span>
          <UserOutlined style={{ marginRight: 8, color: '#999' }} />
          {v || `患者${row.id}`}
        </span>
      )
    },
    { title: '手机号', dataIndex: 'phone', key: 'phone', width: 120, render: (v) => v || '—' },
    { title: '性别', dataIndex: 'gender', key: 'gender', width: 60, render: (v) => v || '—' },
    { title: '年龄', dataIndex: 'age', key: 'age', width: 60, render: (v) => (v != null ? v : '—') },
    {
      title: '来源',
      dataIndex: 'source',
      key: 'source',
      width: 100,
      render: (v) => <Tag>{SOURCE_MAP[v] || v}</Tag>
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_, row) => (
        <Button type="link" size="small" onClick={() => { setSelectedPatientId(row.id); setDetailVisible(true); }}>
          查看详情
        </Button>
      )
    }
  ];

  return (
    <>
      <Card
        title="患者列表"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => typeof onAddClick === 'function' && onAddClick()}>
            添加患者
          </Button>
        }
      >
        <Space style={{ marginBottom: 16 }} wrap>
          <Input
            placeholder="搜索姓名或手机号"
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onPressEnter={handleSearch}
            style={{ width: 200 }}
          />
          <Select
            placeholder="来源"
            allowClear
            value={sourceFilter || undefined}
            onChange={setSourceFilter}
            style={{ width: 120 }}
            options={[
              { value: 'consultation', label: '问诊' },
              { value: 'manual', label: '手动添加' }
            ]}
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
          scroll={{ x: 560 }}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          locale={{ emptyText: '暂无患者，可通过问诊或手动添加患者' }}
        />
      </Card>
      <PatientDetail
        patientId={selectedPatientId}
        visible={detailVisible}
        onClose={() => { setDetailVisible(false); setSelectedPatientId(null); }}
        onRefresh={load}
      />
    </>
  );
}

export default PatientList;
