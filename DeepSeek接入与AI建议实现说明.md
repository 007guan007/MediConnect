# MediConnect：DeepSeek 接入与 AI 建议实现说明

## 1. 目标与范围

本文档说明本项目中 AI 能力的技术实现，重点覆盖：

- DeepSeek 在网站中的接入方式（前后端如何调用）
- 医患沟通信息如何被采集并用于推理
- AI 建议如何返回并由医生使用
- 鉴权、限流、异常处理等工程方案
- 可落地的部署与优化建议

当前实现定位为：**医生辅助决策工具**，AI 输出仅供参考，不直接自动下诊断结论。

---

## 2. 总体架构

项目采用“前端 -> 业务后端 -> DeepSeek API”的后端代理模式：

1. 医生端页面点击“获取 AI 建议”
2. 前端调用后端接口 `POST /api/ai/suggest`
3. 后端读取问诊订单与沟通记录，拼接 Prompt
4. 后端使用 `axios` 调用 DeepSeek `chat/completions`
5. 后端解析模型返回，转成结构化字段
6. 前端展示并允许医生一键填入诊断表单

该方案的核心优势：

- API Key 不暴露在前端
- 可在后端统一做权限、限流、日志、降级
- 可控输出格式（JSON），便于前端渲染与二次处理

---

## 3. 代码位置总览

### 3.1 后端（Node.js + Express）

- AI 路由：`backend/src/routes/ai.js`
- 路由挂载：`backend/src/app.js`
- 问诊消息接口：`backend/src/routes/consultation.js`
- 认证中间件：`backend/src/middleware/auth.js`

### 3.2 前端（React）

- AI API 封装：`mediconnect/src/api/ai.js`
- 医生问诊页：`mediconnect/src/pages/doctor/ConsultationRoom.js`

---

## 4. DeepSeek 接入实现（代码级）

## 4.1 路由挂载

在后端入口中注册 AI 路由：

- `app.use('/api/ai', aiRoutes)`

因此医生端调用地址为：

- `POST /api/ai/suggest`

## 4.2 DeepSeek 接口配置

在 `backend/src/routes/ai.js` 中定义：

- `DEEPSEEK_URL = https://api.deepseek.com/v1/chat/completions`
- `model = deepseek-chat`
- `temperature = 0.6`
- `max_tokens = 1024`
- `stream = false`

调用方式为服务端 `axios.post(...)`，并在 Header 中设置：

- `Authorization: Bearer ${process.env.DEEPSEEK_API_KEY}`

## 4.3 环境变量

`backend/.env.example` 已给出配置项：

- `DEEPSEEK_API_KEY=sk-xxxxxxxx`

建议仅在服务器或本地私有环境变量中配置真实密钥，不应提交到仓库。

---

## 5. “监听”医患沟通信息的实现方式

本项目不是 WebSocket 实时流式监听，而是“**调用时按订单拉取消息上下文**”。

## 5.1 消息来源

问诊消息由以下接口写入数据库：

- `POST /api/consultation/orders/:orderId/messages`

数据落库到 `consultation_messages` 表，字段包括：

- `order_id`
- `sender_role`（patient/doctor）
- `content_type`（text/image/video）
- `content`
- `created_at`

## 5.2 AI 侧消息读取规则

AI 生成前，后端按 `order_id` 查询历史消息并构建上下文：

1. 查询该订单全部消息（按时间升序）
2. 仅保留文本消息（`content_type === 'text'`）
3. 只取最近 N 条（当前 `MESSAGE_LIMIT = 10`）
4. 按“患者/医生：内容”拼接进 Prompt

同时还会拼接订单中的病情结构化字段：

- 主要症状、持续时间、严重程度
- 是否有诱因、是否已用药
- 补充描述

---

## 6. Prompt 设计与结构化输出

## 6.1 系统提示词（System Prompt）

系统提示词要求模型：

- 仅作辅助参考，不替代医生判断
- 不给明确医学结论
- 不推荐具体药品名
- 信息不足时提示继续问诊
- 疑似急症时建议线下就诊

## 6.2 输出格式约束

要求模型输出合法 JSON，目标字段：

- `diagnosis_hint`
- `medication_hint`
- `lifestyle_hint`
- `summary`（可选）

## 6.3 返回解析

后端通过 `parseAiResponse()` 解析模型文本：

- 优先提取 JSON 段并 `JSON.parse`
- 解析成功：映射为前端字段
  - `diagnosisHint`
  - `medicationHint`
  - `lifestyleHint`
- 解析失败：保留原文到 `suggestion` 字段，避免接口不可用

---

## 7. 前端交互与医生工作流

## 7.1 前端 API 封装

`mediconnect/src/api/ai.js` 通过 `fetch` 调用：

- `POST ${BASE}/api/ai/suggest`

并携带头信息：

- `x-user-id`
- `x-user-role`

用于后端认证中间件识别用户角色。

## 7.2 医生端页面行为

`ConsultationRoom.js` 中流程：

1. 医生点击“获取 AI 建议”
2. 调用 `getAiSuggestion(orderId)`
3. 页面展示“诊断思路 / 用药建议 / 生活建议”
4. 医生可点击“填入诊断/用药/生活建议”追加到表单
5. 医生人工确认后提交“结束问诊”

这属于典型的 Human-in-the-loop（人工在环）闭环，避免 AI 直接替代医疗判断。

---

## 8. 权限、安全与稳定性设计

## 8.1 权限控制

`/api/ai/suggest` 采用双重限制：

- `requireAuth`：必须登录
- `requireDoctor`：仅医生可调用

并且校验：

- 订单是否存在
- 订单状态是否为 `pending / in_progress`
- 若订单已有接诊医生，必须与当前医生一致

## 8.2 频率限制

在 `ai.js` 内存级限流：

- 维度：`doctorId + orderId`
- 窗口：1 分钟
- 上限：3 次

超限返回 `429`，防止短时高频调用和误触发。

## 8.3 异常处理与降级

已覆盖典型异常：

- 未配置 API Key -> `503`
- DeepSeek 401 -> 认证失败提示
- DeepSeek 429 -> 服务受限提示
- 请求超时（`ECONNABORTED`）-> `504`
- 其他错误 -> `500`

即使模型输出不规范，也能通过 `suggestion` 字段兜底返回。

---

## 9. 时序说明（简版）

1. 医生在问诊页发起“获取 AI 建议”
2. 前端请求 `POST /api/ai/suggest`
3. 后端鉴权、校验订单与医生权限
4. 后端查询订单信息 + 最近文本沟通
5. 后端拼装 `system + user` 消息体
6. 后端调用 DeepSeek Chat Completions
7. 后端解析并返回结构化建议
8. 前端展示建议，医生手动采纳并提交诊断

---

## 10. 部署接入步骤（可执行）

## 10.1 获取 DeepSeek Key

1. 在 DeepSeek 平台创建 API Key
2. 将 Key 写入后端环境变量 `DEEPSEEK_API_KEY`

## 10.2 启动后端

确保后端环境包含：

- 数据库连接参数
- `DEEPSEEK_API_KEY`

启动后，检查：

- `GET /api/health/db` 返回数据库正常
- `POST /api/ai/suggest` 可在医生身份下返回建议

## 10.3 前端联调

确保前端 `REACT_APP_API_URL` 指向后端地址，医生问诊页可见“获取 AI 建议”按钮并正常回填。

---

## 11. 当前方案的边界与优化建议

## 11.1 已实现边界

- 仅支持文本消息纳入 AI 上下文（图片/视频暂未做多模态分析）
- AI 非实时流式输出（`stream=false`）
- 限流为单机内存 Map，重启后会清空，不适合集群共享

## 11.2 可迭代方向

1. **会话记忆优化**：按 token 预算做摘要压缩，而非固定最近 10 条
2. **多模态增强**：接入图片病灶分析（需合规评估）
3. **持久化限流**：改为 Redis 限流，支持多实例
4. **可观测性**：增加请求耗时、成功率、错误类型指标
5. **敏感信息保护**：发送给模型前做脱敏（手机号、证件号等）
6. **审计留痕**：记录 AI 输入摘要、输出版本、医生采纳情况

---

## 12. 合规与安全提醒

- 严禁将真实 `DEEPSEEK_API_KEY` 提交到 Git 仓库
- 医疗场景需明确提示“AI 仅供医生参考”
- 对外展示应保留“最终诊疗结论由医生确认”声明
- 建议为 AI 接口增加访问日志与审计策略

---

## 13. 一句话总结

本项目通过“后端代理 DeepSeek + 订单与沟通文本拼 Prompt + 结构化建议回填 + 医生人工确认”的方式，实现了可落地、可控且具备基础安全策略的 AI 问诊辅助能力。

