import { BASE } from '../utils/request';

export async function login(username, password, role) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: String(username).trim(), password, role })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error || data.message || (res.status === 401 ? '用户名、密码或角色错误' : '登录失败');
    throw new Error(msg);
  }
  return data;
}

export async function register(name, phone, password, role, age) {
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, phone, password, role, age })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error || data.message || '注册失败';
    throw new Error(msg);
  }
  return data;
}

export async function uploadDoctorLicense(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${BASE}/api/upload/doctor-license`, {
    method: 'POST',
    body: formData
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || '上传失败');
  const base = BASE.replace(/\/$/, '');
  return data.url ? `${base}${data.url.startsWith('/') ? '' : '/'}${data.url}` : '';
}

export async function registerStaff(body) {
  const res = await fetch(`${BASE}/api/auth/register-staff`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || '注册失败');
  }
  return data;
}
