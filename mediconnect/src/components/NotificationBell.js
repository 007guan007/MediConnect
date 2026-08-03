import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Popover, List, Button, Empty, Typography, Spin, message } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { getUnreadCount, getNotifications, markAsRead, markAllAsRead } from '../api/notification';
import { formatDateTime } from '../utils/format';

const { Text } = Typography;

const TYPE_LABELS = {
  consultation: '问诊',
  prescription: '处方',
  audit: '审核',
  system: '系统',
  appointment: '预约',
  medicine: '药物'
};

const TYPE_COLORS = {
  consultation: '#1890ff',
  prescription: '#52c41a',
  audit: '#faad14',
  system: '#722ed1',
  appointment: '#13c2c2',
  medicine: '#eb2f96'
};

const ROLE_PATH = {
  patient: '/patient/notifications',
  doctor: '/doctor/notifications',
  admin: '/admin/notifications'
};

function NotificationBell({ role }) {
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const pollingRef = useRef(null);

  const fetchUnread = useCallback(async () => {
    try {
      const data = await getUnreadCount();
      setUnreadCount(data.count || 0);
    } catch (e) {
      console.warn('获取未读数失败:', e);
    }
  }, []);

  const fetchRecent = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getNotifications({ page_size: 5, unread: 'true' });
      setNotifications(data.list || []);
    } catch (e) {
      console.warn('获取通知列表失败:', e);
      message.error(e.message || '加载通知失败');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchUnread();
    pollingRef.current = setInterval(fetchUnread, 15000);
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, [fetchUnread]);

  const handleOpenChange = (visible) => {
    setOpen(visible);
    if (visible) fetchRecent();
  };

  const handleMarkRead = async (id) => {
    try {
      await markAsRead(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (_) {}
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      setNotifications([]);
      setUnreadCount(0);
    } catch (_) {}
  };

  const handleViewAll = () => {
    setOpen(false);
    const path = ROLE_PATH[role] || '/';
    navigate(path);
  };

  const content = (
    <div style={{ width: 320, maxHeight: 360 }}>
      {notifications.length === 0 && !loading ? (
        <Empty description="暂无未读通知" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ margin: '16px 0' }} />
      ) : (
        <List
          size="small"
          loading={loading}
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item
              style={{ cursor: 'pointer', padding: '8px 12px' }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f5f5f5'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = ''; }}
              onClick={() => {
                handleMarkRead(item.id);
                if (item.type === 'prescription' && item.related_id && role === 'patient') {
                  navigate(`/patient/prescriptions/${item.related_id}`);
                  setOpen(false);
                }
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, width: '100%' }}>
                <span style={{
                  display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                  marginTop: 6, flexShrink: 0,
                  backgroundColor: TYPE_COLORS[item.type] || '#999'
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Text strong style={{ fontSize: 13, display: 'block' }}>{item.title}</Text>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.content}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    {item.created_at ? formatDateTime(item.created_at) : ''}
                  </Text>
                </div>
                <span style={{ fontSize: 11, color: TYPE_COLORS[item.type] || '#999', flexShrink: 0 }}>
                  {TYPE_LABELS[item.type] || item.type}
                </span>
              </div>
            </List.Item>
          )}
        />
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderTop: '1px solid #f0f0f0' }}>
        <Button type="link" size="small" onClick={handleMarkAllRead} disabled={notifications.length === 0}>
          全部已读
        </Button>
        <Button type="link" size="small" onClick={handleViewAll}>
          查看全部
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      content={content}
      trigger="click"
      open={open}
      onOpenChange={handleOpenChange}
      placement="bottomRight"
    >
      <Badge count={unreadCount} size="small" offset={[-2, 2]}>
        <BellOutlined style={{ fontSize: 20, cursor: 'pointer', color: '#333' }} />
      </Badge>
    </Popover>
  );
}

export default NotificationBell;
