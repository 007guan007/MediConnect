/**
 * 前端动画工具函数
 * applyTilt / resetTilt：给卡片绑定鼠标跟随 3D 倾斜
 * 通过 CSS 变量 --rx / --ry / --mx / --my 驱动，配合 CSS 里的
 * transform: perspective(...) rotateX(var(--rx)) rotateY(var(--ry))
 * 以及伪元素光斑的 translate 定位使用。
 */

const DEFAULT_MAX_TILT = 9;

export function applyTilt(e, maxTilt = DEFAULT_MAX_TILT) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  // px / py ∈ [0, 1]，左上角为原点
  const px = (e.clientX - rect.left) / rect.width;
  const py = (e.clientY - rect.top) / rect.height;
  el.style.setProperty('--rx', `${((0.5 - py) * maxTilt).toFixed(2)}deg`);
  el.style.setProperty('--ry', `${((px - 0.5) * maxTilt).toFixed(2)}deg`);
  el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
  el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
}

export function resetTilt(e) {
  const el = e.currentTarget;
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
  el.style.setProperty('--mx', '50%');
  el.style.setProperty('--my', '30%');
}
