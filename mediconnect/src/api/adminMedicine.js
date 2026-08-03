import request from '../utils/request';

export async function getDrugs() {
  const { data } = await request.get('/api/admin/drugs');
  return data;
}

export async function createDrug(body) {
  const { data } = await request.post('/api/admin/drugs', body);
  return data;
}

export async function updateDrug(id, body) {
  const { data } = await request.patch(`/api/admin/drugs/${id}`, body);
  return data;
}

export async function initSeedDrugs() {
  const { data } = await request.post('/api/admin/drugs/init-seed');
  return data;
}

export async function importDrugs(body) {
  const { data } = await request.post('/api/admin/drugs/import', body);
  return data;
}

export async function getDrugConsultStats() {
  const { data } = await request.get('/api/admin/drug-consultations/stats');
  return data;
}

export async function getDrugConsultList(params = {}) {
  const { data } = await request.get('/api/admin/drug-consultations', { params });
  return data;
}

export async function getOperationLogs(params = {}) {
  const { data } = await request.get('/api/admin/operation-logs', { params });
  return data;
}
