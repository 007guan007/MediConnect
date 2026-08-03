import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { List, Typography, Button, Empty, message, Badge } from 'antd';
import { CheckOutlined, BellOutlined } from '@ant-design/icons';
import { getNotifications, markAsRead, markAllAsRead } from '../api/notification';
import { getStoredUser } from '../utils/user';
import { formatDateTime } from '../utils/format';
import '../styles/NotificationList.css';

const { Text, Title } = Typography;

const TYPE_CONFIG = {
  consultation: { label: '问诊提醒', color: '#1890ff', bg: '#1890ff0d' },
  prescription: { label: '药物提醒', color: '#52c41a', bg: '#52c41a0d' },
  audit: { label: '审核通知', color: '#fa8c16', bg: '#fa8c160d' },
  system: { label: '系统通知', color: '#722ed1', bg: '#722ed10d' },
  appointment: { label: '预约提醒', color: '#13c2c2', bg: '#13c2c20d' },
  medicine: { label: '药物提醒', color: '#eb2f96', bg: '#eb2f960d' }
};

function NotificationList() {
  const navigate = useNavigate();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;

  const fetchList = useCallback(async (p) => {
    setLoading(true);
    try {
      const data = await getNotifications({ page: p, page_size: pageSize });
      setList(data.list || []);
      setTotal(data.total || 0);
      setPage(data.page || 1);
    } catch (err) {
      message.error(err.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchList(1);
  }, [fetchList]);

  const handleMarkRead = async (id) => {
    try {
      await markAsRead(id);
      setList((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    } catch (_) {}
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      setList((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      message.success('全部已读');
    } catch (_) {}
  };

  return (
    <div className="notif-page">
      <div className="notif-header">
        <div>
          <Title level={4} className="notif-title">消息通知</Title>
          <p className="notif-subtitle">查看系统消息和提醒</p>
        </div>
        <Button
          type="text"
          icon={<CheckOutlined />}
          onClick={handleMarkAllRead}
          disabled={list.every((n) => n.is_read)}
          className="notif-mark-all"
        >
          全部已读
        </Button>
      </div>

      {list.length === 0 && !loading ? (
        <div className="notif-empty">
          <Empty description="暂无通知" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        </div>
      ) : (
        <List
          className="notif-list"
          loading={loading}
          dataSource={list}
          pagination={{
            current: page,
            pageSize,
            total,
            onChange: (p) => fetchList(p),
            showSizeChanger: false
          }}
          renderItem={(item) => {
            const cfg = TYPE_CONFIG[item.type] || { label: item.type, color: '#999', bg: '#f5f5f5' };
            return (
              <div
                className={`notif-item ${!item.is_read ? 'notif-item-unread' : ''}`}
                onClick={() => {
                  if (!item.is_read) handleMarkRead(item.id);
                  if (item.type === 'prescription' && item.related_id) {
                    const user = getStoredUser();
                    const role = user?.role || '';
                    if (role === 'patient') {
                      navigate(`/patient/prescriptions/${item.related_id}`);
                    } else if (role === 'doctor') {
                      navigate(`/doctor/prescriptions`);
                    }
                  }
                }}
              >
                <div className="notif-item-left">
                  {!item.is_read && <span className="notif-unread-dot" />}
                  <div className="notif-item-content">
                    <div className="notif-item-top">
                      <Text strong className="notif-item-title">{item.title}</Text>
                      <span className="notif-item-tag" style={{ backgroundColor: cfg.bg, color: cfg.color }}>
                        {cfg.label}
                      </span>
                    </div>
                    {item.content && (
                      <Text className="notif-item-body">{item.content}</Text>
                    )}
                    <Text className="notif-item-time">
                      {item.created_at ? formatDateTime(item.created_at) : ''}
                    </Text>
                  </div>
                </div>
                {!item.is_read && (
                  <button
                    className="notif-read-btn"
                    onClick={(e) => { e.stopPropagation(); handleMarkRead(item.id); }}
                  >
                    标为已读
                  </button>
                )}
              </div>
            );
          }}
        />
      )}
    </div>
  );
}

export default NotificationList;
