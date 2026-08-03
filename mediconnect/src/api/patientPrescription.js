import request from '../utils/request';

export async function getPatientPrescriptions(params = {}) {
  const { data } = await request.get('/api/patient/prescriptions', { params });
  return data;
}

export async function getPatientPrescriptionDetail(id) {
  const { data } = await request.get(`/api/patient/prescriptions/${id}`);
  return data;
}
