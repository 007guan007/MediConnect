const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { query, execute, getPool } = require('../db');

const router = express.Router();

async function ensureTable() {
  try {
    const pool = getPool();
    await pool.execute(`CREATE TABLE IF NOT EXISTS notifications (
      id int NOT NULL AUTO_INCREMENT,
      user_id int NOT NULL COMMENT '接收通知的用户id',
      role enum('patient','doctor','admin') NOT NULL COMMENT '用户角色',
      type varchar(50) NOT NULL DEFAULT 'system' COMMENT '通知类型',
      title varchar(200) NOT NULL COMMENT '通知标题',
      content text COMMENT '通知内容',
      related_id int DEFAULT NULL COMMENT '关联业务id',
      is_read tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否已读',
      created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_user_role_read (user_id,role,is_read),
      KEY idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='通知消息表'`);
  } catch (err) {
    console.error('ensureTable notifications err:', err.message);
  }
}
ensureTable();

async function createNotification({ user_id, role, type, title, content, related_id }) {
  try {
    await execute(
      `INSERT INTO notifications (user_id, role, type, title, content, related_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user_id, role, type, title, content || '', related_id || null]
    );
  } catch (err) {
    console.error('createNotification err:', err.message);
  }
}

router.post('/notifications/broadcast', requireAuth, requireAdmin, async (req, res) => {
  const { role, title, content } = req.body;
  if (!role || !title) {
    return res.status(400).json({ message: '请指定角色和标题' });
  }
  if (!['patient', 'doctor', 'admin'].includes(role)) {
    return res.status(400).json({ message: '角色无效' });
  }
  try {
    const tableMap = { patient: 'patients', doctor: 'doctors', admin: 'admins' };
    const table = tableMap[role];
    const users = await query(`SELECT id FROM ${table} WHERE status = 'enabled'`);
    for (const u of users) {
      await createNotification({
        user_id: u.id,
        role,
        type: 'system',
        title,
        content: content || ''
      });
    }
    return res.json({ message: `已向 ${users.length} 名${role === 'patient' ? '患者' : role === 'doctor' ? '医生' : '管理员'}发送通知` });
  } catch (err) {
    console.error('broadcast err', err);
    return res.status(500).json({ message: '发送失败' });
  }
});

router.get('/notifications', requireAuth, async (req, res) => {
  const { page = 1, page_size = 20, unread } = req.query;
  const offset = (Math.max(1, parseInt(page)) - 1) * Math.max(1, parseInt(page_size));
  const limit = Math.max(1, parseInt(page_size));
  try {
    let countSql = 'SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND role = ?';
    let listSql = 'SELECT * FROM notifications WHERE user_id = ? AND role = ?';
    const params = [req.user.id, req.user.role];
    if (unread === 'true') {
      countSql += ' AND is_read = 0';
      listSql += ' AND is_read = 0';
    }
    listSql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    const [countRows] = await execute(countSql, params);
    const total = countRows[0]?.total || 0;
    const rows = await query(listSql, [...params, limit, offset]);
    const list = rows.map((r) => {
      let created_at = null;
      if (r.created_at) {
        try { created_at = new Date(r.created_at).toISOString(); } catch (_) {}
      }
      return { ...r, created_at };
    });
    return res.json({ list, total, page: Math.max(1, parseInt(page)), page_size: limit });
  } catch (err) {
    console.error('list notifications err:', err.message, err.sql || '');
    return res.status(500).json({ message: '获取失败: ' + (err.message || err.sql || '未知错误') });
  }
});

router.get('/notifications/unread-count', requireAuth, async (req, res) => {
  try {
    const [rows] = await execute(
      'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND role = ? AND is_read = 0',
      [req.user.id, req.user.role]
    );
    return res.json({ count: rows[0]?.count || 0 });
  } catch (err) {
    console.error('unread count err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

router.patch('/notifications/:id/read', requireAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ message: '参数无效' });
  try {
    await execute(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ? AND role = ?',
      [id, req.user.id, req.user.role]
    );
    return res.json({ message: '已读' });
  } catch (err) {
    console.error('mark read err', err);
    return res.status(500).json({ message: '操作失败' });
  }
});

router.patch('/notifications/read-all', requireAuth, async (req, res) => {
  try {
    await execute(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND role = ? AND is_read = 0',
      [req.user.id, req.user.role]
    );
    return res.json({ message: '全部已读' });
  } catch (err) {
    console.error('mark all read err', err);
    return res.status(500).json({ message: '操作失败' });
  }
});

module.exports = { router, createNotification };
