import axios from 'axios';

export const BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000';

/** 是否正在跳转登录页（防止重复跳转） */
let redirecting = false;

/** 跳转到登录页（只执行一次） */
function redirectToLogin() {
  if (redirecting) return;
  redirecting = true;
  localStorage.removeItem('user');
  window.location.href = '/login';
}

/** 从 localStorage 提取认证头 */
export function getAuthHeaders() {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return {};
    const user = JSON.parse(raw);
    return {
      'x-user-id': String(user.id),
      'x-user-role': user.role
    };
  } catch {
    return {};
  }
}

/** 认证请求实例（自动注入 auth headers） */
const request = axios.create({ baseURL: BASE });

request.interceptors.request.use((config) => {
  const headers = getAuthHeaders();
  if (config.data instanceof FormData) {
    delete headers['Content-Type'];
    delete config.headers['Content-Type'];
  }
  Object.assign(config.headers, headers);
  return config;
});

request.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      redirectToLogin();
      return Promise.reject(new Error('请先登录'));
    }
    const msg = err.response?.data?.message || err.message || '请求失败';
    return Promise.reject(new Error(msg));
  }
);

export default request;

/** 公开请求实例（无需登录） */
export const requestPublic = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' }
});

/** 上传文件（FormData），返回 { url, filename } 等 */
export async function uploadFile(url, file, fieldName = 'file') {
  const formData = new FormData();
  formData.append(fieldName, file);
  const headers = getAuthHeaders();
  const res = await fetch(`${BASE}${url}`, { method: 'POST', headers, body: formData });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || '上传失败');
  return data;
}
