import React, { useState, useMemo, useEffect } from 'react';
import { Card, Table, Typography, Form, Input, Select, Button, Space, Tag, Drawer, Descriptions, message } from 'antd';
import { getUsers, getAdminMe, updateUserStatus } from '../../api/adminUser';
import { getStoredUser } from '../../utils/user';
import { formatDateTime } from '../../utils/format';

const { Title } = Typography;

const ROLE_LABEL = { patient: '患者', doctor: '医生', admin: '管理员' };
const ROLE_TAG = { 患者: 'blue', 医生: 'green', 管理员: 'default' };
const STATUS_MAP = {
  enabled: { text: '启用', color: 'green' },
  disabled: { text: '禁用', color: 'red' },
  pending: { text: '待审核', color: 'orange' }
};

/**
 * 管理员端 - 用户管理（对接 patients / doctors / admins）
 * 顶部筛选 Form + Table + 查看详情 Drawer + 启用/禁用
 */
function UserManagement() {
  const [form] = Form.useForm();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [filters, setFilters] = useState({ keyword: '', role: undefined, status: undefined });
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  const loadList = async () => {
    setLoading(true);
    try {
      const data = await getUsers();
      setList(Array.isArray(data) ? data : []);
    } catch (e) {
      message.error(e.message || '加载失败');
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  useEffect(() => {
    getAdminMe()
      .then((me) => setIsSuperAdmin(!!me.is_super))
      .catch(() => {
        const user = getStoredUser();
        if (user) setIsSuperAdmin(!!user.is_super);
      });
  }, []);

  const filteredList = useMemo(() => {
    return list.filter((u) => {
      if (filters.keyword) {
        const kw = filters.keyword.toLowerCase();
        if (!(u.username || '').toLowerCase().includes(kw) && !(u.phone && String(u.phone).includes(filters.keyword))) return false;
      }
      if (filters.role && filters.role !== 'all' && ROLE_LABEL[u.role] !== filters.role) return false;
      if (filters.status && filters.status !== 'all') {
        if (filters.status === '正常' && u.status !== 'enabled') return false;
        if (filters.status === '禁用' && u.status !== 'disabled') return false;
        if (filters.status === '待审核' && u.status !== 'pending') return false;
      }
      return true;
    });
  }, [list, filters]);

  const onQuery = () => {
    const values = form.getFieldsValue();
    setFilters({
      keyword: values.keyword?.trim() || '',
      role: values.role,
      status: values.status,
    });
  };

  const onReset = () => {
    form.resetFields();
    setFilters({ keyword: '', role: undefined, status: undefined });
  };

  const openDetail = (record) => {
    setCurrentUser(record);
    setDrawerVisible(true);
  };

  const canToggleUser = (record) => {
    if (record.role === 'admin') {
      if (record.is_super) return false;
      return isSuperAdmin;
    }
    return true;
  };

  const setStatus = async (record, next) => {
    try {
      await updateUserStatus(record.role, record.id, next);
      const msg = next === 'enabled' ? (record.status === 'pending' ? '已通过' : '已启用') : (record.status === 'pending' ? '已驳回' : '已禁用');
      message.success(msg);
      setList((prev) => prev.map((u) => (u.role === record.role && u.id === record.id ? { ...u, status: next } : u)));
      if (currentUser && currentUser.role === record.role && currentUser.id === record.id) {
        setCurrentUser((c) => (c ? { ...c, status: next } : null));
      }
    } catch (e) {
      message.error(e.message || '操作失败');
    }
  };

  const columns = [
    { title: '用户ID', dataIndex: 'id', key: 'id', width: 80 },
    { title: '用户名', dataIndex: 'username', key: 'username' },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role) => <Tag color={ROLE_TAG[ROLE_LABEL[role]] || 'default'}>{ROLE_LABEL[role] || role}</Tag>,
    },
    {
      title: '科室',
      dataIndex: 'department',
      key: 'department',
      render: (dep, record) => (record.role === 'doctor' ? (dep || '—') : '—'),
    },
    {
      title: '注册时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (v) => (v ? formatDateTime(v) : '—'),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s) => <Tag color={STATUS_MAP[s]?.color}>{STATUS_MAP[s]?.text || s}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      fixed: 'right',
      width: 220,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" onClick={() => openDetail(record)}>
            查看详情
          </Button>
          {canToggleUser(record) && record.status === 'pending' && record.role === 'admin' && (
            <>
              <Button type="link" size="small" onClick={() => setStatus(record, 'enabled')}>
                通过
              </Button>
              <Button type="link" size="small" danger onClick={() => setStatus(record, 'disabled')}>
                驳回
              </Button>
            </>
          )}
          {canToggleUser(record) && (record.status !== 'pending' || record.role !== 'admin') && (
            record.status === 'disabled' ? (
              <Button type="link" size="small" onClick={() => setStatus(record, 'enabled')}>
                启用
              </Button>
            ) : (
              <Button type="link" size="small" danger onClick={() => setStatus(record, 'disabled')}>
                禁用
              </Button>
            )
          )}
          {record.role === 'admin' && record.is_super && (
            <Tag color="gold">终极管理员</Tag>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>
        用户管理
      </Title>
      <Card style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline" onFinish={onQuery}>
          <Form.Item name="keyword" label="用户名/手机号">
            <Input placeholder="用户名或手机号" allowClear style={{ width: 160 }} />
          </Form.Item>
          <Form.Item name="role" label="用户角色">
            <Select placeholder="请选择" allowClear style={{ width: 120 }} options={[
              { value: 'all', label: '全部' },
              { value: '患者', label: '患者' },
              { value: '医生', label: '医生' },
              { value: '管理员', label: '管理员' },
            ]} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select placeholder="请选择" allowClear style={{ width: 120 }} options={[
              { value: 'all', label: '全部' },
              { value: '正常', label: '正常' },
              { value: '禁用', label: '禁用' },
              { value: '待审核', label: '待审核' },
            ]} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">查询</Button>
              <Button onClick={onReset}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
      <Card>
        <Table
          rowKey={(record) => `${record.role}-${record.id}`}
          columns={columns}
          dataSource={filteredList}
          loading={loading}
          pagination={{ pageSize: 10 }}
          size="small"
          scroll={{ x: 800 }}
        />
      </Card>
      <Drawer
        title="用户详情"
        placement="right"
        width={400}
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      >
        {currentUser && (
          <>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="用户ID">{currentUser.id}</Descriptions.Item>
              <Descriptions.Item label="用户名">{currentUser.username}</Descriptions.Item>
              <Descriptions.Item label="姓名">{currentUser.name}</Descriptions.Item>
              <Descriptions.Item label="角色">{ROLE_LABEL[currentUser.role] || currentUser.role}</Descriptions.Item>
              {currentUser.role === 'doctor' && (
                <Descriptions.Item label="所属科室">{currentUser.department || '—'}</Descriptions.Item>
              )}
              <Descriptions.Item label="手机号">{currentUser.phone || '—'}</Descriptions.Item>
              <Descriptions.Item label="邮箱">{currentUser.email || '—'}</Descriptions.Item>
              {currentUser.role === 'doctor' && (
                <Descriptions.Item label="医生简介">
                  <div style={{ whiteSpace: 'pre-wrap', maxHeight: 120, overflow: 'auto' }}>
                    {currentUser.intro || '—'}
                  </div>
                </Descriptions.Item>
              )}
              <Descriptions.Item label="注册时间">
                {currentUser.created_at ? new Date(currentUser.created_at).toLocaleString('zh-CN') : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="状态">{STATUS_MAP[currentUser.status]?.text || currentUser.status}</Descriptions.Item>
            </Descriptions>
            {currentUser.role === 'admin' && currentUser.status === 'pending' && !currentUser.is_super && isSuperAdmin && (
              <div style={{ marginTop: 16 }}>
                <Space>
                  <Button type="primary" onClick={() => { setStatus(currentUser, 'enabled'); setDrawerVisible(false); }}>
                    通过
                  </Button>
                  <Button danger onClick={() => { setStatus(currentUser, 'disabled'); setDrawerVisible(false); }}>
                    驳回
                  </Button>
                </Space>
              </div>
            )}
          </>
        )}
      </Drawer>
    </div>
  );
}

export default UserManagement;
