import request from '../utils/request';

export async function getDoctorDrugConsultations(params = {}) {
  const { data } = await request.get('/api/doctor/drug-consultations', { params });
  return data;
}

export async function getDoctorDrugConsultation(id) {
  const { data } = await request.get(`/api/doctor/drug-consultations/${id}`);
  return data;
}

export async function submitDrugConsultationReply(body) {
  const { data } = await request.post('/api/doctor/drug-consultations/reply', body);
  return data;
}
