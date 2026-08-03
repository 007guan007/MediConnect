import request from '../utils/request';

export async function getPrescriptionList(params = {}) {
  const { data } = await request.get('/api/doctor/prescriptions', { params });
  return data;
}

export async function getPrescriptionDetail(id) {
  const { data } = await request.get(`/api/doctor/prescriptions/${id}`);
  return data;
}

export async function createPrescription(body) {
  const { data } = await request.post('/api/doctor/prescriptions', body);
  return data;
}

export async function updatePrescription(id, body) {
  const { data } = await request.put(`/api/doctor/prescriptions/${id}`, body);
  return data;
}

export async function deletePrescription(id) {
  const { data } = await request.delete(`/api/doctor/prescriptions/${id}`);
  return data;
}

export async function signPrescription(id, formData) {
  const { data } = await request.post(`/api/doctor/prescriptions/${id}/sign`, formData);
  return data;
}

export async function submitPrescription(id) {
  const { data } = await request.post(`/api/doctor/prescriptions/${id}/submit`);
  return data;
}

export async function cancelPrescription(id) {
  const { data } = await request.post(`/api/doctor/prescriptions/${id}/cancel`);
  return data;
}

export async function openPrescriptionPrint(id) {
  const { data } = await request.get(`/api/doctor/prescriptions/${id}/pdf`, {
    responseType: 'text'
  });
  const win = window.open('', '_blank');
  if (win) {
    win.document.write(data);
    win.document.close();
  }
}
