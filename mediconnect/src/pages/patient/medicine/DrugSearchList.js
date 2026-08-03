import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, Input, Select, Typography, Tag, Alert, Empty, Space } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { getMedicines } from '../../../api/medicine';

const { Text } = Typography;

const RX_OPTIONS = [
  { label: '全部', value: '' },
  { label: '处方药', value: '1' },
  { label: '非处方', value: '0' }
];

/**
 * 药品信息查询：按名称搜索 + 处方药/非处方筛选 + Table 列表
 * 药品信息来源于说明书，仅供参考
 */
function DrugSearchList({ onSelectDrug }) {
  const [keyword, setKeyword] = useState('');
  const [isPrescription, setIsPrescription] = useState('');
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback((kw, rx) => {
    setLoading(true);
    const params = { keyword: kw || '' };
    if (rx !== '' && rx !== undefined) params.is_prescription = rx;
    getMedicines(params)
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load(keyword, isPrescription);
  }, [keyword, isPrescription, load]);

  const onSearch = (value) => {
    setKeyword(value || '');
  };

  const columns = [
    { title: '药品名称', dataIndex: 'name', key: 'name', width: 160, render: (v) => v || '—' },
    { title: '规格', dataIndex: 'spec', key: 'spec', width: 120, render: (v) => v || '—' },
    {
      title: '是否处方药',
      dataIndex: 'is_prescription',
      key: 'is_prescription',
      width: 100,
      render: (v) => (v ? <Tag color="orange">处方药</Tag> : <Tag>非处方</Tag>)
    },
    { title: '功效', dataIndex: 'efficacy', key: 'efficacy', ellipsis: true, width: 200, render: (v) => v || '—' }
  ];

  return (
    <Card title="药品信息查询" style={{ overflow: 'hidden' }}>
      <Alert
        type="info"
        showIcon
        message="药品信息来源于说明书，仅供参考"
        description="本平台不自动推荐任何药品，不生成用药结论。用药请遵医嘱。"
        style={{ marginBottom: 16 }}
      />
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search
          placeholder="按药品名称搜索"
          allowClear
          enterButton={<><SearchOutlined /> 搜索</>}
          onSearch={onSearch}
          style={{ width: 260 }}
        />
        <Select
          placeholder="处方药/非处方"
          options={RX_OPTIONS}
          value={isPrescription}
          onChange={setIsPrescription}
          style={{ width: 120 }}
        />
      </Space>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={list}
        loading={loading}
        scroll={{ x: 600 }}
        pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 条` }}
        size="small"
        onRow={(record) => ({
          onClick: () => typeof onSelectDrug === 'function' && onSelectDrug(record)
        })}
        rowClassName="cursor-pointer"
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <span>
                  <div>暂无药品数据</div>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    平台药品信息由管理员维护。若您已登录，可联系管理员添加药品；未登录请先登录后再查看。
                  </Text>
                </span>
              }
            />
          )
        }}
      />
      <Text type="secondary" style={{ fontSize: 12 }}>点击行查看详情；药品信息来源于说明书，仅供参考。</Text>
    </Card>
  );
}

export default DrugSearchList;
