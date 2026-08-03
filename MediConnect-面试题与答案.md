# MediConnect 项目面试题与答案（10 道）

---

## 1. 请先简单介绍一下 MediConnect 这个项目，以及你在其中的角色和主要贡献。

**答：** MediConnect 是一款在线医疗平台，包含患者端、医生端和管理端三端。患者可以浏览科室与医生、发起在线问诊、与医生进行实时音视频沟通，并管理个人健康档案与用药咨询；医生端提供问诊队列、处方管理、健康建议下发，以及基于 AI 的辅助诊断建议；管理端负责用户与医生审核、问诊订单管理、药品与健康指标配置、数据统计看板及操作日志等。  
我在项目中负责/参与了前后端开发：前端使用 React 18 + Ant Design 5 + React Router 6，后端使用 Node.js + Express + MySQL，并集成了声网 Agora 做实时音视频、DeepSeek API 做 AI 辅助诊断。主要贡献包括：设计并实现了多角色权限中间件（患者/医生/管理员/超管）、Agora Token 签发与鉴权接口、AI 辅助诊断接口及按医生+订单维度的限流、处方 HTML 导出、以及健康数据与问诊统计的可视化等。

---

## 2. 实时音视频问诊是如何实现的？Token 是怎么生成和鉴权的？

**答：** 我们使用声网 Agora 做实时音视频。流程是：前端在进入问诊房间前，先请求后端接口 `GET /api/consultation/orders/:orderId/agora-token`，后端校验当前用户必须是该订单的患者或接诊医生（或管理员），且订单状态为待接诊或进行中，然后使用 `agora-access-token` 的 `RtcTokenBuilder.buildTokenWithUid` 生成 Token。参数包括：channel 用订单 ID、uid 用当前用户 ID、角色为 PUBLISHER、过期时间 1 小时。返回给前端 `token、channel、uid、appId`，前端用这些参数加入 Agora 频道进行音视频通话。这样 Token 由我们自己的后端签发，避免把 App Certificate 暴露给前端，保证鉴权安全。

---

## 3. AI 辅助诊断功能是如何接入的？如何防止被滥用？

**答：** 我们接入的是 DeepSeek 的 chat/completions API。医生在问诊中点击获取 AI 建议时，前端请求 `POST /api/ai/suggest` 并传 `orderId`。后端先做权限校验：仅医生可调、且仅该订单的接诊医生可获取；再查订单表取患者主诉、症状时长、严重程度等，以及最近 10 条医患文本消息，拼成 user prompt，加上固定的 system prompt（要求输出结构化 JSON：诊断思路、用药/检查建议、生活方式建议等，且不替代医生判断、不推荐具体药品）。调用 DeepSeek 后解析返回的 JSON 给前端展示。  
防滥用方面：做了按「医生 ID + 订单 ID」维度的简单限流，1 分钟内同一医生对同一订单最多 3 次请求，超过则返回 429，避免单医生对单订单刷接口。

---

## 4. 项目的权限体系是怎么设计的？如何区分患者、医生、管理员？

**答：** 采用基于角色的访问控制（RBAC）。后端通过请求头 `x-user-id` 和 `x-user-role` 识别当前用户（前端登录后设置或由网关/token 解析后设置）。我们写了一套中间件：`requireAuth` 校验是否已登录并解析出 `req.user`；`requirePatient`、`requireDoctor`、`requireAdmin` 分别校验角色是否为 patient、doctor、admin；`requireSuperAdmin` 在 admin 基础上再查数据库 `admins` 表的 `is_super` 字段，只有超管能审核管理员等操作。每个需要权限的接口按需链式挂载，例如处方相关接口用 `requireAuth, requireDoctor`，管理员统计接口用 `requireAuth, requireAdmin`，这样接口与前端路由都能按角色做访问控制。

---

## 5. 电子处方的状态流转和导出是怎么做的？

**答：** 处方有草稿、已提交、已完成、已取消等状态。医生可以创建、编辑、提交、取消处方；提交后状态变更，部分接口会校验状态（例如只有非 completed/cancelled 的处方可以取消）。处方号我们按日期生成唯一编号，格式如 `RX20250312` + 5 位序号，通过查询当天最大序号自增。  
导出方面：提供 `GET /api/doctor/prescriptions/:id/pdf`，实际返回的是 HTML 格式的处方单（接口名叫 pdf 是沿用习惯），包含患者信息、诊断、药品明细表（序号、名称、规格、用法用量、数量）、医嘱、有效期、医生签名图。签名图通过 `signature_url` 存的是相对路径，生成 HTML 时用当前请求的 host 拼成完整 URL，便于打印或存档。

---

## 6. 文件上传（头像、执业证、处方签名等）是如何实现的？如何保证安全？

**答：** 后端使用 Multer 处理 multipart 上传。不同业务用不同路由和存储目录：头像存 `uploads/avatars`，医生执业证存 `uploads/doctor-license`，问诊资料存 `uploads/consultation`，处方签名存 `uploads/prescription-signature`。通过 `multer.diskStorage` 指定目录和文件名（例如签名用时间戳+随机串+原扩展名），并设置 `limits.fileSize` 和 `fileFilter`（如签名只允许 image/jpeg、png、webp）。上传成功后接口返回文件在站内的访问路径（如 `/uploads/avatars/xxx.jpg`），前端存到业务表。静态文件通过 `express.static` 挂载 `/uploads` 目录对外访问，与业务接口解耦。安全方面：上传接口都加了 `requireAuth` 或角色校验，限制文件类型和大小，避免恶意大文件或非图片类型；生产环境还可以加白名单、病毒扫描等。

---

## 7. 健康档案与数据可视化是如何做的？用了什么图表库？

**答：** 患者端和医生端都能录入、查看健康档案（如血压、血糖等指标记录）。患者端用 ECharts 做健康趋势折线图，展示某一指标随时间的变化；医生端同样用 ECharts（如 `DoctorHealthTrendChart`）做患者健康趋势分析。管理端用 @ant-design/charts 做运营看板：问诊趋势用折线图、问诊类型分布用饼图等，数据来自后端统计接口（如按日期的问诊量、按类型的统计）。前后端约定好指标类型与时间范围，后端从 MySQL 聚合后返回，前端按图表库的 option 格式组装即可。

---

## 8. 后端 API 是如何组织的？数据库用的什么？如何保证接口可维护性？

**答：** 后端是 Express 应用，按业务模块拆成多个路由文件：auth、consultation（问诊与订单、Agora token）、health、patient、doctor、prescription、admin、medicine（药品与用药咨询）、upload、ai，在 `app.js` 里分别挂到 `/api`、`/api/consultation`、`/api/admin` 等。数据库用 MySQL，通过 `mysql2` 做查询，封装了 `query`、`execute` 等，统一在 `db` 模块。可维护性上：路由按领域划分、中间件复用（auth、角色校验）、环境变量用 dotenv 管理（如 DB、Agora、DeepSeek 的配置），并有健康检查接口 `/api/health/db` 便于排查数据库连接问题。

---

## 9. 前端是如何区分患者端、医生端、管理端的？路由和权限如何配合？

**答：** 前端是 React 单页应用，用 React Router 6 做路由。按角色划分路由：患者相关页面（如选医生、发起问诊、健康档案）、医生相关页面（问诊队列、处方、患者管理、AI 建议）、管理端页面（用户与医生审核、订单与药品管理、统计看板、操作日志）。登录后把用户角色存到前端状态（或从接口持久化），路由守卫或布局层根据角色判断：未登录跳登录页，患者不能访问医生/管理端路由，医生不能访问管理端等，与后端 `requirePatient/requireDoctor/requireAdmin` 一一对应，避免越权访问。

---

## 10. 在做这个项目时遇到过什么技术难点？你是如何解决的？

**答：** 举两个例子：  
（1）**Agora Token 与业务鉴权**：Token 必须由服务端用 App Certificate 生成，不能把证书给前端。我们设计了「先校验订单归属与状态，再按订单 ID 和用户 ID 生成 Token」的流程，这样只有该订单的医患（及管理员）能拿到 Token，且仅当订单处于可通话状态时才发放，避免 Token 被滥用到其他频道。  
（2）**AI 返回格式不稳定**：DeepSeek 有时返回带 markdown 或多余文字的 JSON。我们在后端用正则提取 `{...}` 再 `JSON.parse`，解析失败时把整段内容当作 `suggestion` 返回，保证前端总能拿到可展示的文案，同时尽量解析出结构化的 diagnosis_hint、medication_hint 等字段供表单回填，兼顾鲁棒性和可用性。

---

**使用建议：** 面试时可根据面试官追问展开某一块（如只问 Agora 或只问权限），把上述答案中的实现细节（接口路径、中间件名、表名字段）按自己实际写的说清楚即可；若项目是多人协作，说明你负责的模块即可。
