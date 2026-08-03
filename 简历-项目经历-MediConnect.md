# MediConnect - 简历项目经历

## 技术栈

**前端：** React 18、React Router 6、Ant Design 5、Axios、ECharts、@ant-design/charts、Agora RTC SDK（agora-rtc-react / agora-rtc-sdk-ng）

**后端：** Node.js、Express、MySQL2、Multer、CORS、dotenv、morgan、agora-access-token、Axios（调用 DeepSeek API）

**其他：** 声网 Agora（实时音视频）、DeepSeek API（AI 辅助诊断）

---

## 项目描述

MediConnect 是一款在线医疗平台，包含患者端、医生端与管理端。患者可浏览科室与医生、发起在线问诊、与医生进行实时音视频沟通，并管理个人健康档案与用药咨询；医生端提供问诊队列、患者与处方管理、健康建议下发，以及基于 AI 的辅助诊断建议；管理端负责用户与医生审核、问诊订单管理、药品与健康指标配置、数据统计看板及操作日志等，支持多角色权限与分级管理。

---

## 项目亮点

1. **实时音视频问诊**：集成声网 Agora，实现医患一对一实时音视频通话，后端使用 agora-access-token 签发 Token，保障通话安全与鉴权。
2. **AI 辅助诊断**：接入 DeepSeek 大模型 API，根据患者病情描述与医患沟通记录生成结构化诊断参考建议（诊断思路、用药与检查建议、生活方式建议等），供医生参考；接口侧实现按医生+订单维度的简单限流，避免滥用。
3. **多角色权限体系**：实现患者、医生、管理员、超管四级角色，通过中间件（requireAuth、requirePatient、requireDoctor、requireAdmin、requireSuperAdmin）控制接口与前端路由访问，形成完整 RBAC 能力。
4. **健康档案与数据可视化**：患者端与医生端支持健康档案录入与查看；患者端使用 ECharts 展示健康趋势折线图，管理端使用 @ant-design/charts 展示问诊趋势折线图与类型分布饼图，支撑数据化运营。
5. **电子处方全流程**：支持处方创建、编辑、提交、取消及状态流转；支持处方 HTML 格式导出（含患者信息、诊断、药品明细、用法用量、医生签名等），便于存档与打印。
6. **药品与用药咨询闭环**：维护药品库与药品信息，患者可发起用药咨询，医生/药师可回复，形成咨询记录与统计，管理端可查看药品与咨询相关数据。
7. **文件上传与静态资源**：支持头像、医生执业证、处方签名、问诊资料等上传，后端使用 Multer 处理 multipart，并通过 Express 静态服务提供 `/uploads` 访问，与业务接口解耦。
