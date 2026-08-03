import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { Card, Table, Typography, Button, Space, Tag, message, Modal } from 'antd';
import { getStoredUser } from '../../utils/user';

const { Title } = Typography;

function getIsSuperAdmin() {
  const user = getStoredUser();
  return !!user?.is_super;
}

/**
 * 管理员端 - 管理员申请审核（仅终极管理员可见）
 */
function AdminAudit() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { getAdminApplications } = await import('../../api/adminUser');
      const data = await getAdminApplications();
      setList(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || '加载失败');
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (getIsSuperAdmin()) load();
  }, []);

  const handleAudit = (id, status) => {
    Modal.confirm({
      title: status === 'enabled' ? '确认通过' : '确认驳回',
      content: status === 'enabled' ? '通过后该管理员将可登录系统。' : '驳回后该申请人将无法登录。',
      onOk: async () => {
        setSubmitting(id);
        try {
          const { updateUserStatus } = await import('../../api/adminUser');
          await updateUserStatus('admin', id, status);
          message.success(status === 'enabled' ? '已通过' : '已驳回');
          load();
        } catch (e) {
          message.error(e.message || '操作失败');
        } finally {
          setSubmitting(null);
        }
      }
    });
  };

  const columns = [
    { title: '姓名', dataIndex: 'name', key: 'name' },
    { title: '手机号', dataIndex: 'phone', key: 'phone' },
    { title: '用户名', dataIndex: 'username', key: 'username' },
    {
      title: '申请时间',
      dataIndex: 'applied_at',
      key: 'applied_at',
      render: (v) => (v ? new Date(v).toLocaleString('zh-CN') : '—')
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s) => (
        <Tag color={s === 'pending' ? 'orange' : s === 'enabled' ? 'green' : 'red'}>
          {s === 'pending' ? '待审核' : s === 'enabled' ? '已通过' : '已驳回'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) =>
        record.status === 'pending' ? (
          <Space>
            <Button
              type="link"
              size="small"
              onClick={() => handleAudit(record.id, 'enabled')}
              loading={submitting === record.id}
            >
              通过
            </Button>
            <Button
              type="link"
              size="small"
              danger
              onClick={() => handleAudit(record.id, 'disabled')}
              loading={submitting === record.id}
            >
              驳回
            </Button>
          </Space>
        ) : (
          '—'
        )
    }
  ];

  if (!getIsSuperAdmin()) {
    return <Navigate to="/admin/users" replace />;
  }

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>
        管理员申请审核
      </Title>
      {error && <p style={{ color: '#ff4d4f', marginBottom: 12 }}>{error}</p>}
      <Card>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={list}
          loading={loading}
          pagination={{ pageSize: 10 }}
          size="small"
          locale={{ emptyText: '暂无待审核申请' }}
        />
      </Card>
    </div>
  );
}

export default AdminAudit;
