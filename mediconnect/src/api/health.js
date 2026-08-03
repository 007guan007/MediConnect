import request from '../utils/request';

export async function getHealthRecords(params = {}) {
  const { data } = await request.get('/api/health-records', { params });
  return data;
}

export async function createHealthRecord(body) {
  const { data } = await request.post('/api/health-records', body);
  return data;
}

export async function getPatientProfile() {
  try {
    const { data } = await request.get('/api/patient/profile');
    return data;
  } catch {
    return { height: null, medical_history: '', weight: null };
  }
}

export async function getMyHealthAdvice() {
  const { data } = await request.get('/api/patient/health-advice');
  return data;
}
