/** 从 localStorage 获取当前登录用户信息 */
export function getStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** 合并更新 localStorage 中的用户信息（如昵称、头像） */
export function updateStoredUser(partial) {
  try {
    const current = JSON.parse(localStorage.getItem('user') || '{}');
    const next = { ...current, ...partial };
    localStorage.setItem('user', JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}
