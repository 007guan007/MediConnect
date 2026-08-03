import request, { uploadFile } from '../utils/request';

export async function getAdminMe() {
  const { data } = await request.get('/api/admin/me');
  return data;
}

export async function updateAdminMe(body) {
  const { data } = await request.patch('/api/admin/me', body);
  return data;
}

export async function uploadAvatar(file) {
  return uploadFile('/api/upload/avatar', file);
}

export async function getUsers() {
  const { data } = await request.get('/api/admin/users');
  return data;
}

export async function updateUserStatus(role, id, status) {
  const { data } = await request.patch(`/api/admin/users/${role}/${id}`, { status });
  return data;
}

export async function getDoctorApplications() {
  const { data } = await request.get('/api/admin/doctor-applications');
  return data;
}

export async function patchDoctorApplication(id, { status, audit_remark }) {
  const { data } = await request.patch(`/api/admin/doctor-applications/${id}`, { status, audit_remark });
  return data;
}

export async function getAdminApplications() {
  const { data } = await request.get('/api/admin/admin-applications');
  return data;
}

export async function patchAdminApplication(id, status) {
  const { data } = await request.patch(`/api/admin/admin-applications/${id}`, { status });
  return data;
}

export async function getAdminOrders(params) {
  const { data } = await request.get('/api/admin/orders', { params });
  return data;
}

export async function getAdminOrderDetail(id) {
  const { data } = await request.get(`/api/admin/orders/${id}`);
  return data;
}

export async function getAdminStatistics() {
  const { data } = await request.get('/api/admin/statistics');
  return data;
}
