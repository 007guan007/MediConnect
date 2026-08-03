import request, { uploadFile } from '../utils/request';

export async function getDoctorMe() {
  const { data } = await request.get('/api/doctor/me');
  return data;
}

export async function updateDoctorMe(body) {
  const { data } = await request.patch('/api/doctor/me', body);
  return data;
}

export async function uploadAvatar(file) {
  return uploadFile('/api/upload/avatar', file);
}
