import request from '../utils/request';

export async function getMyPatients() {
  const { data } = await request.get('/api/doctor/patients');
  return data;
}

export async function getPatientProfile(patientId) {
  const { data } = await request.get(`/api/doctor/patients/${patientId}/profile`);
  return data;
}

export async function getPatientHealthRecords(patientId, params = {}) {
  const { data } = await request.get(`/api/doctor/patients/${patientId}/health-records`, { params });
  return data;
}

export async function getHealthAdvice(patientId) {
  const { data } = await request.get(`/api/doctor/patients/${patientId}/health-advice`);
  return data;
}

export async function submitHealthAdvice(body) {
  const { data } = await request.post('/api/doctor/health-advice', body);
  return data;
}
