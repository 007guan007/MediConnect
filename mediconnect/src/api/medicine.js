import request, { requestPublic } from '../utils/request';

export async function getMedicines(params = {}) {
  const { data } = await request.get('/api/medicines', { params });
  return data;
}

export async function getMedicinesPublic(params = {}) {
  const { data } = await requestPublic.get('/api/medicines', { params });
  return data;
}

export async function getMedicine(id) {
  const { data } = await request.get(`/api/medicines/${id}`);
  return data;
}

export async function createDrugConsultation(body) {
  const { data } = await request.post('/api/drug-consultations', body);
  return data;
}

export async function getDrugConsultations() {
  const { data } = await request.get('/api/drug-consultations');
  return data;
}

export async function getDrugConsultation(id) {
  const { data } = await request.get(`/api/drug-consultations/${id}`);
  return data;
}
