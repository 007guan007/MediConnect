const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const { requireAuth } = require('../middleware/auth');
const { execute } = require('../db');

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '../../uploads/doctor-license');
const AVATAR_DIR = path.join(__dirname, '../../uploads/avatars');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(AVATAR_DIR)) fs.mkdirSync(AVATAR_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = (file.originalname && path.extname(file.originalname)) || '';
    const safeExt = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext.toLowerCase())
      ? ext.toLowerCase()
      : '.jpg';
    cb(null, `license-${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExt}`);
  }
});

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, AVATAR_DIR),
  filename: (req, file, cb) => {
    const ext = (file.originalname && path.extname(file.originalname)) || '';
    const safeExt = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext.toLowerCase())
      ? ext.toLowerCase()
      : '.jpg';
    const { id, role } = req.user || {};
    cb(null, `avatar-${role}-${id}-${Date.now()}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    const allowed = /^image\/(jpeg|jpg|png|gif|webp)$/.test(mime);
    cb(null, !!allowed);
  }
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    const allowed = /^image\/(jpeg|jpg|png|gif|webp)$/.test(mime);
    cb(null, !!allowed);
  }
});

const TABLE_BY_ROLE = { patient: 'patients', doctor: 'doctors', admin: 'admins' };

/** 头像上传（需登录，患者/医生/管理员均可） */
router.post('/avatar', requireAuth, uploadAvatar.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: '请选择图片文件' });
  }
  const { id, role } = req.user;
  const table = TABLE_BY_ROLE[role];
  if (!table) {
    return res.status(403).json({ message: '角色不支持头像上传' });
  }
  const url = `/uploads/avatars/${req.file.filename}`;
  try {
    await execute(`UPDATE ${table} SET avatar_url = ? WHERE id = ?`, [url, id]);
    return res.json({ avatar_url: url });
  } catch (err) {
    console.error('avatar update err', err);
    return res.status(500).json({ message: '保存失败' });
  }
});

/** 执业证图片上传（注册时使用，无需登录） */
router.post('/doctor-license', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: '请选择图片文件' });
  }
  const url = `/uploads/doctor-license/${req.file.filename}`;
  return res.json({ url, filename: req.file.filename });
});

module.exports = router;
