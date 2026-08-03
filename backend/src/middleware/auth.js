const { query } = require('../db');

/**
 * 简单认证中间件（毕设展示用）
 * 从请求头读取当前用户：x-user-id, x-user-role
 * 前端登录成功后设置该 header，或通过 token 解析后设置
 */
function requireAuth(req, res, next) {
  const userId = req.headers['x-user-id'];
  const role = req.headers['x-user-role'];

  if (!userId || !role) {
    return res.status(401).json({ message: '请先登录' });
  }

  req.user = {
    id: parseInt(userId, 10),
    role: role
  };
  next();
}

/** 仅患者可访问 */
function requirePatient(req, res, next) {
  if (req.user.role !== 'patient') {
    return res.status(403).json({ message: '仅患者可操作' });
  }
  next();
}

/** 仅医生可访问 */
function requireDoctor(req, res, next) {
  if (req.user.role !== 'doctor') {
    return res.status(403).json({ message: '仅医生可操作' });
  }
  next();
}

/** 仅管理员可访问 */
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: '仅管理员可操作' });
  }
  next();
}

/** 仅终极管理员可访问（用于管理员审核、管理其他管理员等） */
async function requireSuperAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: '仅管理员可操作' });
  }
  try {
    const rows = await query('SELECT is_super FROM admins WHERE id = ? AND status = ?', [req.user.id, 'enabled']);
    if (!rows.length || !rows[0].is_super) {
      return res.status(403).json({ message: '仅终极管理员可操作' });
    }
    next();
  } catch (err) {
    console.error('requireSuperAdmin err', err);
    return res.status(500).json({ message: '权限校验失败' });
  }
}

module.exports = { requireAuth, requirePatient, requireDoctor, requireAdmin, requireSuperAdmin };
