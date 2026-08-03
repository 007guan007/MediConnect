import request from '../utils/request';

export async function getPatientList(params = {}) {
  const { data } = await request.get('/api/doctor/patients', { params });
  return data;
}

export async function getPatientDetail(patientId) {
  const { data } = await request.get(`/api/doctor/patients/${patientId}`);
  return data;
}

export async function addPatientByPhone(phone) {
  const { data } = await request.post('/api/doctor/patients', { phone });
  return data;
}

export async function removePatient(patientId) {
  const { data } = await request.delete(`/api/doctor/patients/${patientId}`);
  return data;
}

export async function getPatientConsultations(patientId) {
  const { data } = await request.get(`/api/doctor/patients/${patientId}/consultations`);
  return data;
}

export async function getPatientPrescriptions(patientId) {
  const { data } = await request.get(`/api/doctor/patients/${patientId}/prescriptions`);
  return data;
}
