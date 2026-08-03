import request, { uploadFile, BASE } from '../utils/request';

export async function getDepartments() {
  const { data } = await request.get('/api/consultation/departments');
  return data;
}

export async function getDoctorsForConsultation(department) {
  const params = department ? { department } : undefined;
  const { data } = await request.get('/api/consultation/doctors', { params });
  return data;
}

export async function getOrders(params = {}) {
  const { data } = await request.get('/api/consultation/orders', { params });
  return data;
}

export async function getOrder(orderId) {
  const { data } = await request.get(`/api/consultation/orders/${orderId}`);
  return data;
}

export async function createOrder(body) {
  const { data } = await request.post('/api/consultation/orders', body);
  return data;
}

export async function updateOrder(orderId, body) {
  const { data } = await request.patch(`/api/consultation/orders/${orderId}`, body);
  return data;
}

export async function getMessages(orderId) {
  const { data } = await request.get(`/api/consultation/orders/${orderId}/messages`);
  return data;
}

export async function sendMessage(orderId, content, content_type = 'text') {
  const { data } = await request.post(`/api/consultation/orders/${orderId}/messages`, { content, content_type });
  return data;
}

export async function uploadConsultationFile(orderId, file) {
  const result = await uploadFile(`/api/consultation/orders/${orderId}/upload`, file);
  const baseUrl = BASE.replace(/\/$/, '');
  const url = result.url ? `${baseUrl}${result.url.startsWith('/') ? '' : '/'}${result.url}` : '';
  return url;
}

export async function getAgoraToken(orderId) {
  const { data } = await request.get(`/api/consultation/orders/${orderId}/agora-token`);
  return data;
}
