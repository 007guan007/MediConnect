import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Typography,
  Form,
  Input,
  Select,
  Button,
  Space,
  Tag,
  Drawer,
  Descriptions,
  DatePicker,
  message,
} from 'antd';
import { getAdminOrders, getAdminOrderDetail } from '../../api/adminUser';
import { CONSULT_STATUS_TAG, CHANNEL_TYPE } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';

const { Title } = Typography;
const { RangePicker } = DatePicker;

/**
 * 管理员端 - 问诊订单管理
 * 对接 consultations 真实 API，支持分页、筛选、详情
 */
function OrderManagement() {
  const [form] = Form.useForm();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [filters, setFilters] = useState({
    orderNo: '',
    channel: '',
    status: '',
    startDate: '',
    endDate: '',
  });

  const loadList = async (page = 1, pageSize = 10, queryFilters = filters) => {
    setLoading(true);
    try {
      const params = {
        page,
        pageSize,
        orderNo: queryFilters.orderNo || undefined,
        status: queryFilters.status || undefined,
        channel: queryFilters.channel || undefined,
        startDate: queryFilters.startDate || undefined,
        endDate: queryFilters.endDate || undefined,
      };
      const res = await getAdminOrders(params);
      setList(res.list || []);
      setTotal(res.total ?? 0);
    } catch (e) {
      message.error(e.message || '加载失败');
      setList([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList(pagination.current, pagination.pageSize, filters);
  }, [pagination.current, pagination.pageSize, JSON.stringify(filters)]);

  const onQuery = () => {
    const values = form.getFieldsValue();
    const newFilters = {
      orderNo: values.orderNo?.trim() || '',
      channel: values.channel || '',
      status: values.status || '',
      startDate: values.dateRange?.[0] ? values.dateRange[0].format('YYYY-MM-DD') : '',
      endDate: values.dateRange?.[1] ? values.dateRange[1].format('YYYY-MM-DD') : '',
    };
    setFilters(newFilters);
    setPagination((p) => ({ ...p, current: 1 }));
  };

  const onReset = () => {
    form.resetFields();
    const cleared = { orderNo: '', channel: '', status: '', startDate: '', endDate: '' };
    setFilters(cleared);
    setPagination((p) => ({ ...p, current: 1 }));
  };

  const onTableChange = (newPagination) => {
    setPagination({
      current: newPagination.current,
      pageSize: newPagination.pageSize,
    });
  };

  const openDetail = async (record) => {
    setDrawerVisible(true);
    setDetailLoading(true);
    setCurrentOrder(null);
    try {
      const detail = await getAdminOrderDetail(record.id);
      setCurrentOrder(detail);
    } catch (e) {
      message.error(e.message || '加载详情失败');
    } finally {
      setDetailLoading(false);
    }
  };

  const columns = [
    {
      title: '订单号',
      dataIndex: 'order_no',
      key: 'order_no',
      render: (no) => (no ? `#${no}` : '—'),
      width: 140,
    },
    { title: '患者姓名', dataIndex: 'patientName', key: 'patientName' },
    {
      title: '医生姓名',
      dataIndex: 'doctorName',
      key: 'doctorName',
      render: (name) => name || '—',
    },
    {
      title: '问诊类型',
      dataIndex: 'type',
      key: 'type',
      render: (t) => CHANNEL_TYPE[t] || t,
    },
    {
      title: '下单时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (v) => (v ? formatDateTime(v) : '—'),
      width: 160,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s) => <Tag color={CONSULT_STATUS_TAG[s]?.color}>{CONSULT_STATUS_TAG[s]?.text || s}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_, record) => (
        <Button type="link" onClick={() => openDetail(record)}>
          查看详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>
        问诊订单管理
      </Title>
      <Card>
        <Form form={form} layout="inline" style={{ marginBottom: 16 }} onFinish={onQuery}>
          <Form.Item name="orderNo" label="订单号">
            <Input placeholder="订单号" allowClear style={{ width: 160 }} />
          </Form.Item>
          <Form.Item name="channel" label="问诊类型" initialValue="">
            <Select placeholder="全部" style={{ width: 100 }} options={[
              { value: '', label: '全部' },
              { value: 'text', label: '图文' },
              { value: 'audio', label: '语音' },
              { value: 'video', label: '视频' },
            ]} />
          </Form.Item>
          <Form.Item name="status" label="订单状态" initialValue="">
            <Select placeholder="全部" style={{ width: 100 }} options={[
              { value: '', label: '全部' },
              { value: 'pending', label: '待接诊' },
              { value: 'in_progress', label: '进行中' },
              { value: 'finished', label: '已完成' },
              { value: 'rejected', label: '已取消' },
            ]} />
          </Form.Item>
          <Form.Item name="dateRange" label="时间范围">
            <RangePicker showTime={false} style={{ width: 240 }} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">查询</Button>
              <Button onClick={onReset}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={list}
          loading={loading}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
          }}
          onChange={onTableChange}
          size="small"
        />
      </Card>
      <Drawer
        title="问诊订单详情"
        placement="right"
        width={480}
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      >
        {detailLoading && !currentOrder ? (
          <div style={{ textAlign: 'center', padding: 24 }}>加载中...</div>
        ) : currentOrder ? (
          <>
            <Descriptions title="问诊基本信息" column={1} bordered size="small" style={{ marginBottom: 24 }}>
              <Descriptions.Item label="订单号">#{currentOrder.order_no || currentOrder.id}</Descriptions.Item>
              <Descriptions.Item label="患者姓名">{currentOrder.patientName || '—'}</Descriptions.Item>
              <Descriptions.Item label="医生姓名">{currentOrder.doctorName || '—'}</Descriptions.Item>
              <Descriptions.Item label="问诊类型">{CHANNEL_TYPE[currentOrder.type] || currentOrder.type || '—'}</Descriptions.Item>
              <Descriptions.Item label="下单时间">
                {currentOrder.createdAt ? new Date(currentOrder.createdAt).toLocaleString('zh-CN') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={CONSULT_STATUS_TAG[currentOrder.status]?.color}>
                  {CONSULT_STATUS_TAG[currentOrder.status]?.text || currentOrder.status}
                </Tag>
              </Descriptions.Item>
            </Descriptions>
            <div style={{ marginBottom: 24 }}>
              <Title level={5} style={{ marginBottom: 8 }}>问诊摘要</Title>
              <div style={{ color: 'rgba(0,0,0,0.65)' }}>
                {currentOrder.summary || currentOrder.main_symptom || currentOrder.diagnosis || '—'}
              </div>
            </div>
            <div>
              <Title level={5} style={{ marginBottom: 8 }}>是否生成处方</Title>
              {currentOrder.hasPrescription ? (
                <Tag color="green">是</Tag>
              ) : (
                <Tag color="default">否</Tag>
              )}
            </div>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}

export default OrderManagement;
