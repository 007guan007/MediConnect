/**
 * 患者端 API：个人设置等（对接 MySQL）
 */
const express = require('express');
const { requireAuth, requirePatient } = require('../middleware/auth');
const { query, execute } = require('../db');

const router = express.Router();

/** 当前登录患者信息（用于个人设置页） */
router.get('/patient/me', requireAuth, requirePatient, async (req, res) => {
  const userId = req.user.id;
  try {
    const rows = await query(
      'SELECT id, username, name, phone, email, avatar_url, gender, age FROM patients WHERE id = ?',
      [userId]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ message: '用户不存在' });
    return res.json({
      id: row.id,
      username: row.username,
      name: row.name || row.username,
      phone: row.phone || null,
      email: row.email || null,
      avatar_url: row.avatar_url || null,
      gender: row.gender || null,
      age: row.age != null ? row.age : null
    });
  } catch (err) {
    console.error('patient me err', err);
    return res.status(500).json({ message: '获取失败' });
  }
});

/** 更新当前患者信息（昵称、电话、邮箱、性别、密码） */
router.patch('/patient/me', requireAuth, requirePatient, async (req, res) => {
  const userId = req.user.id;
  const { name, phone, email, avatar_url, gender, age, current_password, new_password } = req.body;
  try {
    const rows = await query('SELECT id, password FROM patients WHERE id = ?', [userId]);
    if (!rows.length) return res.status(404).json({ message: '用户不存在' });
    const current = rows[0];

    if (new_password != null && String(new_password).trim() !== '') {
      if (!current_password || current.password !== String(current_password)) {
        return res.status(400).json({ message: '当前密码错误' });
      }
      if (String(new_password).length < 6) {
        return res.status(400).json({ message: '新密码至少 6 位' });
      }
    }

    const updates = [];
    const params = [];
    if (name !== undefined) {
      updates.push('name = ?');
      params.push(String(name).trim());
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      params.push(String(phone).trim());
    }
    if (email !== undefined) {
      updates.push('email = ?');
      params.push(email === null || email === '' ? null : String(email).trim());
    }
    if (gender !== undefined) {
      updates.push('gender = ?');
      params.push(gender === null || gender === '' ? null : String(gender).trim());
    }
    if (req.body.avatar_url !== undefined) {
      updates.push('avatar_url = ?');
      params.push(req.body.avatar_url === null || req.body.avatar_url === '' ? null : String(req.body.avatar_url).trim());
    }
    if (age !== undefined) {
      const ageNum = age === null || age === '' ? null : parseInt(age, 10);
      if (ageNum !== null && (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 150)) {
        return res.status(400).json({ message: '年龄须为 0-150 之间的整数' });
      }
      updates.push('age = ?');
      params.push(ageNum);
    }
    if (new_password != null && String(new_password).trim() !== '') {
      updates.push('password = ?');
      params.push(String(new_password));
    }
    if (updates.length === 0) {
      return res.status(400).json({ message: '无有效更新字段' });
    }
    params.push(userId);
    await execute(
      `UPDATE patients SET ${updates.join(', ')} WHERE id = ?`,
      params
    );
    const updated = await query(
      'SELECT id, username, name, phone, email, avatar_url, gender, age FROM patients WHERE id = ?',
      [userId]
    );
    const row = updated[0];
    return res.json({
      message: '更新成功',
      user: {
        id: row.id,
        username: row.username,
        name: row.name || row.username,
        phone: row.phone || null,
        email: row.email || null,
        avatar_url: row.avatar_url || null,
        gender: row.gender || null,
        age: row.age != null ? row.age : null
      }
    });
  } catch (err) {
    console.error('patch patient me err', err);
    return res.status(500).json({ message: '更新失败' });
  }
});

module.exports = router;
