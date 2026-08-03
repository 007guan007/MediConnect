const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { query } = require('./db');

const authRoutes = require('./routes/auth');
const consultationRoutes = require('./routes/consultation');
const healthRoutes = require('./routes/health');
const patientRoutes = require('./routes/patient');
const doctorRoutes = require('./routes/doctor');
const prescriptionRoutes = require('./routes/prescription');
const patientPrescriptionRoutes = require('./routes/patientPrescription');
const adminRoutes = require('./routes/admin');
const medicineRoutes = require('./routes/medicine');
const uploadRoutes = require('./routes/upload');
const aiRoutes = require('./routes/ai');
const { router: notificationRoutes } = require('./routes/notification');

const app = express();
const PORT = process.env.PORT || 4000;

// CORS 白名单：优先读取环境变量 CORS_ORIGIN（逗号分隔），未配置时使用常见线上/本地来源
const corsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const defaultAllowedOrigins = [
  'http://mediconnect.cn',
  'https://mediconnect.cn',
  'http://www.mediconnect.cn',
  'https://www.mediconnect.cn',
  'http://8.138.40.228',
  'http://8.138.40.228:4000',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];

const allowedOrigins = corsOrigins.length > 0 ? corsOrigins : defaultAllowedOrigins;

const corsOptions = {
  origin(origin, callback) {
    // 允许无 Origin 的请求（如 curl / 同机健康检查）
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS origin not allowed: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'x-user-role'],
  credentials: false,
  optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json());
app.use(morgan('dev'));

// 问诊图片/视频静态文件
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// 健康检查：测试数据库连接，便于排查 500
app.get('/api/health/db', async (req, res) => {
  try {
    await query('SELECT 1');
    res.json({ ok: true, message: '数据库连接正常' });
  } catch (err) {
    console.error('DB health check failed:', err.message);
    res.status(500).json({
      ok: false,
      error: err.message,
      code: err.code,
      hint: err.code === 'ECONNREFUSED' ? 'MySQL 未启动或端口错误' : err.code === 'ER_ACCESS_DENIED_ERROR' ? '请检查 .env 中 MYSQL_USER / MYSQL_PASSWORD' : err.code === 'ER_BAD_DB_ERROR' ? '请先创建数据库 mediconnect' : ''
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/consultation', consultationRoutes);
app.use('/api', healthRoutes);
app.use('/api', patientRoutes);
app.use('/api', doctorRoutes);
app.use('/api', prescriptionRoutes);
app.use('/api', patientPrescriptionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', medicineRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api', notificationRoutes);

// 单端口部署：托管前端构建产物（SPA 兜底路由，需在所有 API 路由之后）
const frontendBuild = path.join(__dirname, '..', '..', 'mediconnect', 'build');
if (fs.existsSync(frontendBuild)) {
  app.use(express.static(frontendBuild));
  app.get('*', (req, res, next) => {
    if (/^\/(api|uploads)(\/|$)/.test(req.path)) return next();
    res.sendFile(path.join(frontendBuild, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on http://0.0.0.0:${PORT}`);
});

