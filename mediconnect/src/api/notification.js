import request from '../utils/request';

export async function getNotifications(params = {}) {
  const { data } = await request.get('/api/notifications', { params });
  return data;
}

export async function getUnreadCount() {
  try {
    const { data } = await request.get('/api/notifications/unread-count');
    return data;
  } catch {
    return { count: 0 };
  }
}

export async function markAsRead(id) {
  const { data } = await request.patch(`/api/notifications/${id}/read`);
  return data;
}

export async function markAllAsRead() {
  const { data } = await request.patch('/api/notifications/read-all');
  return data;
}
