import request, { uploadFile } from '../utils/request';

export async function getPatientMe() {
  const { data } = await request.get('/api/patient/me');
  return data;
}

export async function updatePatientMe(body) {
  const { data } = await request.patch('/api/patient/me', body);
  return data;
}

export async function uploadAvatar(file) {
  return uploadFile('/api/upload/avatar', file);
}
