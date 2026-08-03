# MediConnect 在线医疗平台

一个基于 **React + Node.js** 的前后端分离在线医疗平台，支持**患者 / 医生 / 管理员**三种角色，覆盖在线问诊、健康管理、药品咨询、电子处方等完整医疗服务流程。

## ✨ 功能特性

### 患者端
- **在线问诊**：按科室选择医生，图文 / 语音 / 视频三种问诊方式，问诊室实时文字聊天 + 文件传输
- **实时音视频**：基于声网（Agora）RTC SDK，问诊中可一键加入语音 / 视频通话
- **健康管理**：记录血压、血糖、心率、体重等健康数据，ECharts 趋势图可视化，超出参考区间自动标色
- **药品咨询**：查询药品说明书，向药师发起咨询
- **电子处方**：查看医生开具的处方详情

### 医生端
- **问诊接诊**：待接诊队列，接诊 / 拒绝，填写诊断建议
- **AI 辅助诊断**：接入 DeepSeek API，根据病情自动生成诊断思路、用药与生活建议（可一键填入）
- **患者管理**：查看已接诊患者档案与健康记录
- **处方管理**：创建 / 审核 / 打印电子处方（含签名）

### 管理员端
- **用户管理**：患者 / 医生 / 管理员账号启用禁用
- **资质审核**：医生执业资质、管理员申请审核（终极管理员专属）
- **订单监管**：问诊订单查询与数据统计
- **药品 / 健康指标配置**、操作日志

## 🛠️ 技术栈

| 层 | 技术 |
|----|------|
| 前端 | React 18、Ant Design 5、ECharts、Agora RTC SDK、Axios、React Router |
| 后端 | Node.js、Express、MySQL、multer（文件上传）、agora-access-token |
| AI | DeepSeek API（AI 辅助诊断） |
| 部署 | 单端口托管（Express 托管 React build）、PM2 |

## 🚀 快速开始

### 环境要求
- Node.js ≥ 18
- MySQL ≥ 5.7

### 1. 配置后端环境变量

复制 `backend/.env.example` 为 `backend/.env` 并填写：

```bash
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=你的数据库密码
MYSQL_DATABASE=mediconnect

# DeepSeek API Key（AI 辅助诊断，可选）
DEEPSEEK_API_KEY=sk-xxxx

# 声网 Agora（视频通话，可选）
AGORA_APP_ID=your_app_id
AGORA_APP_CERTIFICATE=your_app_certificate
```

### 2. 初始化数据库

将数据库备份导入（含建表与示例数据）：

```bash
mysql -u root -p mediconnect < 数据库备份文件.sql
```

### 3. 启动后端

```bash
cd backend
npm install
node src/app.js
# 或 PM2 守护：pm2 start src/app.js --name mediconnect
```

后端默认运行在 `http://localhost:4000`。

### 4. 启动前端（开发模式）

```bash
cd mediconnect
npm install
npm start
```

访问 `http://localhost:3000`。

## 📦 生产部署（单端口）

采用 **Express 托管 React build** 的单端口方案，页面与 API 统一由 4000 端口提供：

```
浏览器 → http://8.138.40.228:4000/
              ├── /       → 前端页面（build/index.html）
              └── /api/*  → 接口数据
```

部署步骤：

```bash
# 1. 打包前端
cd mediconnect
npm run build

# 2. 上传 backend/ 与 mediconnect/build/ 到服务器

# 3. 服务器上安装依赖并启动
cd backend
npm install
node src/app.js
```

> 后端 `src/app.js` 会自动检测 `mediconnect/build` 目录并托管前端页面。

## 🔐 权限设计

三层权限控制：

1. **前端路由层**：三个角色使用独立 URL 前缀（`/patient`、`/doctor`、`/admin`）
2. **前端布局层**：`MainLayout` 角色守卫，登录角色与路由不符自动重定向
3. **后端 API 层**：`requireAuth` / `requirePatient` / `requireDoctor` / `requireAdmin` 中间件校验请求头角色

## 📁 项目结构

```
├── backend/                 # Node.js 后端
│   ├── src/
│   │   ├── app.js           # Express 入口（含单端口托管）
│   │   ├── middleware/      # 认证与权限中间件
│   │   ├── routes/          # 各业务模块路由
│   │   └── db.js            # MySQL 连接
│   └── .env.example         # 环境变量模板
└── mediconnect/             # React 前端
    └── src/
        ├── pages/           # 页面组件（patient / doctor / admin / landing）
        ├── api/             # 接口封装（基于统一 request.js）
        ├── utils/           # 工具函数（request / constants / format / user）
        ├── components/      # 公共组件（含 AgoraCallView 视频通话）
        └── router/          # 路由配置
```

## 📝 说明

- 本平台为毕设演示项目，认证采用简化的请求头方式（`x-user-id` / `x-user-role`），生产环境建议替换为 JWT / Session
- 在线问诊仅作健康咨询参考，不构成医疗诊断
