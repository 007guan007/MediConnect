import request from '../utils/request';

export async function getHealthMetrics() {
  const { data } = await request.get('/api/admin/health-metrics');
  return data;
}

export async function createOrUpdateHealthMetric(body) {
  const { data } = await request.post('/api/admin/health-metrics', body);
  return data;
}

export async function toggleHealthMetric(id, enabled) {
  const { data } = await request.patch(`/api/admin/health-metrics/${id}`, { enabled });
  return data;
}

export async function getHealthStats() {
  const { data } = await request.get('/api/admin/health-stats');
  return data;
}

export async function getDoctorAdviceStats() {
  const { data } = await request.get('/api/admin/doctor-advice-stats');
  return data;
}
