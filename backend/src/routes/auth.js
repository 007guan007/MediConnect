const express = require('express');
const { query, execute } = require('../db');

const router = express.Router();

const TABLE_BY_ROLE = { patient: 'patients', doctor: 'doctors', admin: 'admins' };

router.post('/login', async (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({ message: '请输入完整信息' });
  }

  const table = TABLE_BY_ROLE[role];
  if (!table) {
    return res.status(400).json({ message: '角色无效' });
  }

  try {
    const cols = table === 'admins'
      ? 'id, username, name, status, is_super, avatar_url'
      : 'id, username, name, status, avatar_url';
    const rows = await query(
      `SELECT ${cols} FROM ${table} WHERE username = ? AND password = ?`,
      [String(username).trim(), String(password)]
    );
    if (!rows || rows.length === 0) {
      return res.status(401).json({ message: '用户名、密码或角色错误' });
    }
    const user = rows[0];
    if (user.status !== 'enabled') {
      const msg = user.status === 'pending'
        ? '账号待审核，审核通过后可登录'
        : '账号已禁用';
      return res.status(401).json({ message: msg });
    }
    const userOut = {
      id: user.id,
      username: user.username,
      name: user.name,
      role,
      token: 'fake-jwt-token'
    };
    if (user.avatar_url != null) userOut.avatar_url = user.avatar_url;
    if (role === 'admin' && user.is_super !== undefined) {
      userOut.is_super = user.is_super === 1 || user.is_super === true;
    }
    return res.json({
      message: '登录成功',
      user: userOut
    });
  } catch (err) {
    console.error('login err', err);
    const msg = err.code === 'ECONNREFUSED'
      ? '数据库连接失败，请确认 MySQL 已启动'
      : err.code === 'ER_ACCESS_DENIED_ERROR'
        ? '数据库账号或密码错误，请检查 .env'
        : err.code === 'ER_BAD_DB_ERROR'
          ? '数据库不存在，请先创建 mediconnect 并执行建表脚本'
          : err.code === 'ER_NO_SUCH_TABLE'
            ? '对应账号表（patients/doctors/admins）不存在，请执行 database/users_split_migration.sql'
            : (err.message || '登录失败');
    return res.status(500).json({ message: '登录失败', error: msg });
  }
});

router.post('/register', async (req, res) => {
  const { name, phone, password, role, age } = req.body;

  if (!name || !phone || !password || !role) {
    return res.status(400).json({ message: '请输入完整信息' });
  }
  const ageNum = age != null ? parseInt(age, 10) : NaN;
  if (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 150) {
    return res.status(400).json({ message: '请填写有效年龄（0-150）' });
  }

  const username = String(phone).trim();
  const table = TABLE_BY_ROLE[role];
  if (!table) {
    return res.status(400).json({ message: '角色无效' });
  }
  if (table === 'doctors' || table === 'admins') {
    return res.status(400).json({ message: '医生和管理员请使用专用注册页面', code: 'REDIRECT_REGISTER_STAFF' });
  }

  try {
    const [result] = await execute(
      `INSERT INTO ${table} (username, password, name, phone, age, status) VALUES (?, ?, ?, ?, ?, 'enabled')`,
      [username, String(password), String(name).trim(), String(phone).trim(), ageNum]
    );
    const id = result.insertId;
    return res.status(201).json({
      message: '注册成功',
      user: {
        id,
        username,
        name: String(name).trim(),
        phone: String(phone).trim(),
        role
      }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: `该手机号 ${String(phone).trim()} 已被注册，请使用其他手机号` });
    }
    console.error('register err', err);
    const msg = err.code === 'ECONNREFUSED'
      ? '数据库连接失败，请确认 MySQL 已启动'
      : err.code === 'ER_ACCESS_DENIED_ERROR'
        ? '数据库账号或密码错误，请检查 .env'
        : err.code === 'ER_BAD_DB_ERROR'
          ? '数据库不存在，请先创建 mediconnect 并执行建表脚本'
          : err.code === 'ER_NO_SUCH_TABLE'
            ? '对应账号表（patients/doctors/admins）不存在，请执行 database/users_split_migration.sql'
            : (err.message || '注册失败');
    return res.status(500).json({ message: '注册失败', error: msg });
  }
});

/** 医生/管理员注册（需审核），创建后 status 为 pending/disabled */
router.post('/register-staff', async (req, res) => {
  const { name, phone, password, role, age, department, title, hospital, hospital_address, license_number, license_image_url, license_image_urls } = req.body;

  if (!name || !phone || !password || !role) {
    return res.status(400).json({ message: '请填写姓名、手机号、密码' });
  }
  const ageNum = age != null ? parseInt(age, 10) : NaN;
  if (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 150) {
    return res.status(400).json({ message: '请填写有效年龄（0-150）' });
  }
  if (role !== 'doctor' && role !== 'admin') {
    return res.status(400).json({ message: '仅支持医生或管理员注册' });
  }
  if (role === 'doctor' && (!department || !title || !hospital || !license_number)) {
    return res.status(400).json({ message: '医生需填写科室、职称、医院、执业证编号' });
  }
  if (role === 'doctor') {
    const hasUrls = (Array.isArray(license_image_urls) && license_image_urls.length > 0) || (license_image_url && String(license_image_url).trim());
    if (!hasUrls) {
      return res.status(400).json({ message: '请至少上传 1 张执业证图片' });
    }
  }

  const username = String(phone).trim();

  try {
    if (role === 'doctor') {
      const existing = await query('SELECT id FROM doctors WHERE username = ?', [username]);
      if (existing && existing.length > 0) {
        const doctorId = existing[0].id;
        const profileRows = await query(
          'SELECT id, status FROM doctor_profiles WHERE user_id = ? ORDER BY id DESC LIMIT 1',
          [doctorId]
        );
        const profile = profileRows[0];
        if (profile) {
          if (profile.status === 'pending') {
            return res.status(400).json({ message: '申请审核中，请耐心等待' });
          }
          if (profile.status === 'approved') {
            return res.status(400).json({ message: `该手机号 ${String(phone).trim()} 已被注册，请使用其他手机号` });
          }
          if (profile.status === 'rejected') {
            const urls = Array.isArray(license_image_urls) && license_image_urls.length > 0
              ? license_image_urls
              : (license_image_url ? [String(license_image_url).trim()] : []);
            const primaryUrl = urls[0] || null;
            await execute(
              `UPDATE doctors SET name = ?, password = ?, age = ? WHERE id = ?`,
              [String(name).trim(), String(password), ageNum, doctorId]
            );
            await execute(
              `UPDATE doctor_profiles SET department = ?, title = ?, hospital = ?, hospital_address = ?,
               license_number = ?, license_image_url = ?, license_image_urls = ?, status = 'pending', applied_at = NOW(),
               audit_remark = NULL, audited_at = NULL, audited_by = NULL WHERE user_id = ?`,
              [
                String(department || '').trim(),
                String(title || '').trim(),
                String(hospital || '').trim(),
                hospital_address ? String(hospital_address).trim() : null,
                String(license_number || '').trim(),
                primaryUrl,
                JSON.stringify(urls),
                doctorId
              ]
            );
            return res.status(201).json({
              message: '申请已重新提交',
              user: { id: doctorId, username, name: String(name).trim(), phone: String(phone).trim(), role: 'doctor' }
            });
          }
        }
        return res.status(400).json({ message: `该手机号 ${String(phone).trim()} 已被注册，请使用其他手机号` });
      }
      const [docResult] = await execute(
        `INSERT INTO doctors (username, password, name, phone, age, status) VALUES (?, ?, ?, ?, ?, 'disabled')`,
        [username, String(password), String(name).trim(), String(phone).trim(), ageNum]
      );
      const doctorId = docResult.insertId;
      const urls = Array.isArray(license_image_urls) && license_image_urls.length > 0
        ? license_image_urls
        : (license_image_url ? [String(license_image_url).trim()] : []);
      const primaryUrl = urls[0] || null;
      await execute(
        `INSERT INTO doctor_profiles (user_id, department, title, hospital, hospital_address, license_number, license_image_url, license_image_urls, status, applied_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
        [
          doctorId,
          String(department || '').trim(),
          String(title || '').trim(),
          String(hospital || '').trim(),
          hospital_address ? String(hospital_address).trim() : null,
          String(license_number || '').trim(),
          primaryUrl,
          JSON.stringify(urls)
        ]
      );
      return res.status(201).json({
        message: '申请已提交',
        user: { id: doctorId, username, name: String(name).trim(), phone: String(phone).trim(), role: 'doctor' }
      });
    }

    if (role === 'admin') {
      const [admResult] = await execute(
        `INSERT INTO admins (username, password, name, phone, age, status) VALUES (?, ?, ?, ?, ?, 'pending')`,
        [username, String(password), String(name).trim(), String(phone).trim(), ageNum]
      );
      return res.status(201).json({
        message: '申请已提交',
        user: { id: admResult.insertId, username, name: String(name).trim(), phone: String(phone).trim(), role: 'admin' }
      });
    }
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: `该手机号 ${String(phone).trim()} 已被注册，请使用其他手机号` });
    }
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ message: '数据库表不存在，请执行 users_split 及 admin_pending 迁移' });
    }
    console.error('register-staff err', err);
    return res.status(500).json({ message: err.message || '注册失败' });
  }
});

module.exports = router;
