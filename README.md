# AI App Builder Studio

> 一个可运行、可体验、可部署的 AI Native 全栈笔试 Demo。用户用自然语言描述需求，服务端调用大模型生成受约束的 JSON Schema，前端通过通用渲染器实时预览可交互的迷你应用，并支持多轮对话修改、Schema 版本管理与业务数据持久化。

本项目面向 **ROOT / AI Native 全栈工程师**笔试提交场景，重点展示：AI 能力如何被**约束**到安全可控的结构化输出、自然语言意图如何被**路由**到正确执行分支、以及如何用一个轻量技术栈完成从需求到可交互应用的完整闭环。

---

## 目录

- [项目定位与交付亮点](#项目定位与交付亮点)
- [已完成能力](#已完成能力)
- [技术栈](#技术栈)
- [快速开始](#快速开始)
- [体验路径（Demo 脚本）](#体验路径demo-脚本)
- [环境变量](#环境变量)
- [常用命令](#常用命令)
- [目录结构](#目录结构)
- [核心架构与请求链路](#核心架构与请求链路)
- [数据模型](#数据模型)
- [核心 API](#核心-api)
- [安全设计](#安全设计)
- [界面截图](#界面截图)
- [限制与扩展方向](#限制与扩展方向)
- [部署说明](#部署说明)
- [本地验证结果](#本地验证结果)
- [提交到 GitHub（命令模板）](#提交到-github命令模板)
- [验收清单](#验收清单)

---

## 项目定位与交付亮点

传统低代码平台要求用户先理解表单/字段概念，本 Demo 尝试把入口收敛为**一句话**：

> "帮我做一个任务管理应用，包含标题、说明、截止日期、优先级和状态。"

系统随后完成三件事：

1. **结构生成**：模型只输出受 Zod 约束的 JSON Schema，不输出可执行代码。
2. **结构渲染**：前端根据 Schema 渲染通用 CRUD 列表，无需为每个应用写页面。
3. **数据闭环**：业务记录按当前启用 Schema 校验后写入 SQLite，可新增、编辑、删除、切换状态。

笔试视角下的关键设计取舍：

| 关注点 | 本项目的做法 |
| --- | --- |
| AI 输出可控 | 模型输出 JSON，服务端用 `agentDecisionSchema` / `appSchema` 严格校验，失败重试一次 |
| 意图正确路由 | 用显式 `action` 区分结构修改与业务数据操作，避免"备注/状态"等词误触发建版本 |
| 版本安全 | 结构变更生成新版本，失败只保留 `FAILED` 快照，不覆盖当前启用版本 |
| 数据一致 | 记录按当前 Schema 动态校验；顶部计数与列表实时同步 |
| 密钥安全 | AI Key 仅服务端读取，前端不接触 |
| 部署简单 | 单容器 + SQLite 持久卷，无外部服务依赖 |

---

## 已完成能力

### 1. 对话式构建

- 自然语言生成应用 Schema（项目初始为空）。
- 多轮自然语言修改结构：新增/删除字段、改类型、改选项、改必填规则。
- 每次结构变更生成新版本（v1、v2…），保留完整历史。
- 版本历史支持启用任意历史版本，启用后项目指针即时切换并持久化。
- 模型解析失败时保存 `FAILED` 版本与可读错误，当前启用版本不变。

### 2. 意图识别与执行路由

模型/规则层输出明确的 `action`，后端据此走不同分支：

| action | 含义 | 是否生成新版本 |
| --- | --- | --- |
| `schema_update` | 明确修改字段、实体、类型、选项、必填规则 | 是 |
| `record_create` | 新增一条业务记录 | 否 |
| `record_update` | 修改某条记录的状态/标题/备注等 | 否 |
| `record_delete` | 删除某条记录 | 否 |
| `query` | 查询/统计当前数据 | 否 |
| `chat` | 普通对话 | 否 |

业务记录操作**不会**误生成新 Schema 版本，也不会误写结构。该规则在 `AI_MOCK_MODE=true` 的规则解析器和真实模型的 Prompt 约束中保持一致。

### 3. 通用 CRUD 预览

- 按 Schema 渲染表单与列表，支持 5 种字段类型：`text`、`textarea`、`date`、`number`、`select`。
- 新增、编辑、删除、状态下拉框快捷切换。
- 顶部记录数与列表实时同步（增删改后自动更新）。
- 状态列只保留一个可交互下拉框，不重复渲染状态标签。
- 加载中、空数据、错误三态齐备。

### 4. 持久化与工程化

- Prisma + SQLite 持久化：项目、消息、Schema 版本、业务记录。
- 统一响应结构：`{ "data": ... }` / `{ "error": { "code", "message", "details" } }`。
- Vitest 单元测试覆盖 Schema 校验、解析器、Mock 生成器、意图分类。
- TypeScript 类型检查、生产构建、Docker 多阶段构建均通过。

---

## 技术栈

| 层次 | 技术 |
| --- | --- |
| 前端 | Next.js 14 App Router、React 18、TypeScript、Tailwind CSS、shadcn/ui（Radix UI）、lucide-react、sonner |
| 服务端 | Next.js Route Handlers、Zod、Prisma |
| 数据库 | SQLite（Prisma ORM） |
| AI | OpenAI 兼容 Chat Completions 接口，服务端原生 `fetch` 调用；支持 Mock 模式 |
| 测试 | Vitest |
| 部署 | 多阶段 Dockerfile + 持久磁盘（Railway / Render / Fly.io 等） |

---

## 快速开始

```bash
git clone https://github.com/chenmeiling/atoms_demo.git
cd atoms_demo
npm install
cp .env.example .env
npx prisma migrate dev --name init
npm run dev
```

打开 <http://localhost:3000>。

首次运行建议保持 `AI_MOCK_MODE=true`，无需 API Key 即可完整体验生成、修改、版本历史和 CRUD 持久化。接入真实模型时，将 `AI_MOCK_MODE` 设为 `false`，并填写 `AI_BASE_URL`、`AI_API_KEY`、`AI_MODEL`。

---

## 体验路径（Demo 脚本）

按以下步骤可在 2 分钟内走完核心链路，适合笔试演示或截图：

1. **创建项目**：首页点击「新建项目」，填写名称如 `任务管理 Demo`。
2. **生成结构**：在项目详情页输入
   `帮我做一个任务管理应用，包含标题、说明、截止日期、优先级和状态字段`
   → 生成 v1，右侧出现通用 CRUD 预览。
3. **新增业务记录**：输入
   `新增一条记录，任务标题：验证 v3 备注任务，任务说明：检查意图识别，截止日期：2026-12-20，优先级：高，状态：待开始，备注：这条只应新增记录`
   → 列表新增一行，**版本历史不会新增**，顶部计数 +1。
4. **结构修改**：输入
   `把状态字段的选项改成待开始、进行中、已完成`
   → 生成 v2，并自动设为当前启用版本。
5. **切换版本**：在版本历史点击启用 v1，提示应为「已切换到 v1」；再切回 v2，提示「已切换到 v2」。
6. **行内操作**：用状态下拉框切换状态，再编辑标题、删除一条记录 → 顶部计数同步变化。
7. **刷新验证**：刷新页面，当前版本、业务记录、版本历史均保持不变。
8. **失败分支（可选）**：把 `AI_MOCK_MODE=false` 且故意填错 Key，触发解析失败，观察 `FAILED` 版本与可读错误，当前启用版本不受影响。
9. **2048 游戏**：新建空白项目后输入「请使用 React 生成一个可直接运行的 2048 小游戏，支持方向键移动、相同数字合并、分数统计和重新开始」，工作台直接进入可玩棋盘。方向键移动，相同数字合并计分。刷新页面或点击「重新开始」会重置当前对局与分数，最高分保留（仅存浏览器 `localStorage`，不写 SQLite）。

> 布局说明：项目详情页采用固定视口 + 左右双栏独立滚动。对话变长时左栏滚动，右侧预览独立滚动，缩小窗口不会出现整页滚动或横向溢出。

---

## 环境变量

复制 `.env.example` 为 `.env` 后按需修改：

| 变量 | 示例 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | `file:./dev.db` | SQLite 连接串；容器内为 `file:/app/data/app.db`。 |
| `AI_BASE_URL` | `https://api.openai.com/v1` | OpenAI 兼容接口地址，可切换 DeepSeek、通义千问等。 |
| `AI_API_KEY` | 空 | 仅服务端使用，禁止添加 `NEXT_PUBLIC_` 前缀。 |
| `AI_MODEL` | `gpt-4o-mini` | 模型名称。 |
| `AI_REQUEST_TIMEOUT_MS` | `30000` | 模型请求超时时间（毫秒）。 |
| `AI_MOCK_MODE` | `true` | 为 `true` 或无 Key 时，使用服务端确定性规则生成器，方便离线演示。 |

`.env`、`*.db` 已在 `.gitignore` 中排除，不会被提交。

---

## 常用命令

```bash
npm run dev          # 本地开发（监听 0.0.0.0:3000）
npm run build        # 生产构建
npm run start        # 生产启动（监听 0.0.0.0:3000）
npm run lint         # Next.js ESLint 检查
npm run typecheck    # TypeScript 类型检查
npm run test         # Vitest 运行一次
npm run test:watch   # Vitest 监听模式
npm run db:generate  # Prisma Client 生成
npm run db:migrate   # 创建并应用迁移（开发）
npm run db:push      # 直接同步 Schema 到数据库
npm run db:studio    # 打开 Prisma Studio
```

`npm install` 会通过 `postinstall` 自动执行 `prisma generate`。

---

## 目录结构

```text
src/
├── app/
│   ├── page.tsx                        # 项目列表首页
│   ├── layout.tsx                      # 根布局
│   ├── projects/[projectId]/page.tsx   # Studio 工作台（固定视口双栏布局）
│   └── api/                            # 9 个 Route Handlers（见 API 表）
├── components/
│   ├── ui/                             # shadcn/ui 基础组件
│   ├── common/                         # 加载 / 空 / 错误状态
│   ├── projects/                       # 项目列表与创建
│   ├── chat/                           # 对话面板、输入区、消息气泡
│   ├── preview/                        # Schema 预览、CRUD 渲染器、状态切换
│   └── schema/                         # Schema 摘要、版本历史
├── hooks/                              # use-projects / use-project / use-chat / use-records
├── lib/                                # db、日志、错误码、统一响应、客户端请求工具
├── schemas/
│   ├── app-schema.ts                   # 应用 Schema 的 Zod 定义与约束
│   ├── agent-schema.ts                 # AgentDecision / AgentAction 定义
│   ├── record-schema.ts                # 按当前 Schema 动态构建记录校验
│   └── api.ts                          # API 入参校验
├── server/
│   ├── ai/
│   │   ├── openai-compatible-client.ts # 服务端模型调用
│   │   ├── prompts.ts                  # 系统提示词（含 action 约束）
│   │   ├── agent-parser.ts             # 模型输出解析
│   │   ├── generate-agent-decision.ts  # 决策生成 + 失败重试
│   │   ├── intent-parser.ts            # Mock / 规则意图分类与字段值解析
│   │   ├── mock-generator.ts           # Mock Schema 生成器
│   │   └── schema-parser.ts            # Schema 解析与校验
│   └── services/
│       ├── chat-service.ts             # 对话执行链路与 action 路由
│       ├── schema-service.ts           # 版本创建、启用、校验
│       ├── record-service.ts           # 业务记录 CRUD 与目标定位
│       ├── project-service.ts          # 项目列表 / 详情
│       └── mappers.ts                  # DTO 映射
└── types/dto.ts                        # API DTO 类型
prisma/
├── schema.prisma
└── migrations/
docs/
└── screenshots/                        # 实际截图目录（见「界面截图」）
```

---

## 核心架构与请求链路

### 分层架构

```mermaid
flowchart TD
    UI["前端 UI<br/>App Router 页面 + 组件"] --> API["API 层<br/>Route Handlers + Zod 入参校验"]
    API --> SVC["服务层<br/>project / chat / schema / record service"]
    SVC --> AI["AI 层<br/>client / prompts / decision / parser / mock"]
    SVC --> DB["数据层<br/>Prisma + SQLite"]
    AI -->|"JSON（受约束）"| SVC
    DB -->|"当前 Schema + 记录"| SVC
    SVC -->|"DTO"| API
    API -->|"统一响应"| UI
```

### 对话请求链路

```text
用户输入
  → POST /api/projects/:projectId/messages
      （sendMessageSchema 校验）
  → handleChatMessage
      1. 读取项目、当前启用 Schema、最近 20 条记录
      2. generateAgentDecision
         → requestAgentDecisionText（服务端调用模型 / Mock）
         → parseAgentDecisionText（Zod 严格校验；失败自动重试一次）
         → AgentDecision { action, reply, schema?, data?, status?, match?, recordId? }
      3. executeDecision 按 action 分支执行
         ├─ schema_update → 事务：旧 ACTIVE 转 DRAFT → 新建 ACTIVE 版本
         │                  → 更新项目指针 → 写助手消息
         ├─ record_create → createRecord（按当前 Schema 校验）→ 写助手消息
         ├─ record_update → findTargetRecord → updateRecord → 写助手消息
         ├─ record_delete → findTargetRecord → deleteRecord → 写助手消息
         ├─ query         → listRecords → 生成统计回复
         └─ chat          → 直接回复
      4. 失败处理：仅 schema_update 保存 FAILED 版本；
         其余 action 只写 ERROR 消息，不产生版本
  → ChatResponseDTO { action, message, schemaVersion, schema, record, error }
  → 前端 use-chat 按 action 展示 toast，并刷新版本 / 记录 / 计数
```

### 意图分类规则

Mock / 规则模式（`intent-parser.ts`）按以下优先级判定，真实模型模式由 Prompt 约束输出同样的 `action`：

1. 无当前 Schema → `schema_update`（首次生成）。
2. 出现结构词（字段 / 实体 / 类型 / 选项 / 必填 / 结构 / schema）**且**出现变更动词 → `schema_update`。
3. 新增记录句式 → `record_create`，并用 `parseFieldValues` 解析字段值。
4. 删除记录句式 → `record_delete`。
5. 更新记录句式 → `record_update`（可带 `status` 与 `match`）。
6. 查询句式 → `query`。
7. 其他 → `chat`。

因此「新增一条记录，备注：……」只会走 `record_create`，不会因为出现「备注」二字被误判为结构修改。

### Schema 约束

`appSchema` 用 Zod `.strict()` 约束，关键规则：

- `version` 固定为 `1`；仅支持 **1 个实体**、**1 个 crudList 视图**。
- 每个实体 2–8 个字段；字段 key 只能含小写字母、数字、下划线。
- 字段类型：`text` / `textarea` / `date` / `number` / `select`。
- `select` 至少 2 个选项、最多 12 个；`statusField` 必须是 `select` 且 2–6 个选项。
- `primaryField` 必须存在于字段列表；视图列必须全部存在于字段列表且不重复。

---

## 数据模型

| 表 | 作用 |
| --- | --- |
| `Project` | 项目主体，含名称、描述与当前 Schema 版本指针 `currentSchemaVersionId`。 |
| `Message` | 用户与助手消息，含 `role`、`kind`、`status`、错误信息与关联版本。 |
| `SchemaVersion` | 每次生成/修改的 Schema 快照，含 `DRAFT` / `ACTIVE` / `FAILED` 状态与校验错误。 |
| `AppRecord` | 预览器中的业务数据，按 `projectId` + `entityKey` 存储 JSON 数据，关联生成它的版本。 |

枚举：`MessageRole`（USER/ASSISTANT/SYSTEM）、`MessageKind`（GENERATE/MODIFY/CHAT/ERROR）、`MessageStatus`（PENDING/SUCCESS/ERROR）、`SchemaStatus`（DRAFT/ACTIVE/FAILED）。

---

## 核心 API

统一成功响应为 `{ "data": ... }`，错误响应为 `{ "error": { "code", "message", "details" } }`。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 健康检查 |
| `GET` / `POST` | `/api/projects` | 项目列表 / 创建项目 |
| `GET` | `/api/projects/:projectId` | 项目详情（含 Schema、消息、版本历史） |
| `GET` / `POST` | `/api/projects/:projectId/messages` | 消息列表 / 发送对话（触发生成、修改或记录操作） |
| `GET` | `/api/projects/:projectId/schema` | 当前启用 Schema |
| `GET` | `/api/projects/:projectId/schema-versions` | 版本历史 |
| `POST` | `/api/projects/:projectId/schema-versions/:versionId/activate` | 启用指定历史版本 |
| `GET` / `POST` | `/api/projects/:projectId/records` | 业务记录列表 / 创建记录 |
| `PATCH` / `DELETE` | `/api/records/:recordId` | 更新记录（含状态切换）/ 删除记录 |

`POST /api/projects/:projectId/messages` 的响应带 `action` 字段，前端据此区分是结构变更还是数据操作。

---

## 安全设计

- LLM 只输出受约束 JSON，不输出 HTML / CSS / JavaScript。
- App Schema 与 AgentDecision 均使用 Zod `.strict()` 校验，禁止未知字段；前端不执行模型返回内容，不使用 `dangerouslySetInnerHTML`。
- 决策解析失败自动重试一次；仍失败时返回 `AGENT_DECISION_FAILED` 可读错误。
- 结构生成失败时保存 `FAILED` 版本和错误详情，当前启用版本指针不变。
- 业务记录按当前启用 Schema 动态校验，拒绝未知字段和非法状态值。
- AI Key 只在服务端环境变量读取，前端无法访问；日志只记录错误码、路径与耗时，不记录完整 Key 或 Prompt。

---

## 界面截图

以下 7 张截图均来自本地实际运行，按体验路径顺序排列，存放于 `docs/screenshots/`。

**01 · 项目列表首页（对应步骤 1）**

![项目列表首页](docs/screenshots/01-project-list.png)

> 首页展示「新建项目」入口与项目卡片，卡片上可见当前版本、对话数与记录数。

**02 · 项目列表空状态（创建项目前）**

![项目列表空状态](docs/screenshots/02-studio-empty.png)

> 首次进入首页时显示「共 0 个项目」与骨架占位卡片，可从右上角「新建项目」开始。

**03 · 生成 v1 后的预览（对应步骤 2）**

![生成 v1 后的预览](docs/screenshots/03-schema-generated.png)

> 输入自然语言后生成 v1，右侧出现由 Schema 动态渲染的新任务表单。

**04 · 新增业务记录（对应步骤 3）**

![新增业务记录](docs/screenshots/04-record-created.png)

> 对话新增业务记录后，任务列表与顶部记录数实时同步，状态列为唯一的下拉框。

**05 · 版本历史（对应步骤 4–5）**

![版本历史](docs/screenshots/05-version-history.png)

> 「结构与历史」面板显示当前版本与已归档版本，每个历史版本均可点击「启用」切换。

**06 · 状态下拉框（对应步骤 6）**

![状态下拉框](docs/screenshots/06-status-toggle.png)

> 任务列表的状态列展开下拉框，显示「待开始 / 进行中 / 已完成」三个选项，可行内切换。

**07 · 窄窗口布局（对应体验路径末尾的布局说明）**

![窄窗口布局](docs/screenshots/07-narrow-layout.png)

> 缩小窗口后左侧版本历史与右侧预览各自独立滚动，页面无横向溢出。

---

## 限制与扩展方向

当前版本有意控制范围（P0），明确限制如下：

| 限制 | 说明 | 扩展方向 |
| --- | --- | --- |
| 单实体、单视图 | `appSchema` 限制 1 个实体、1 个 crudList 视图 | 支持多实体、表单/看板/图表等视图类型 |
| Schema 版本固定 1 | 结构协议不做迁移 | 引入版本化迁移与向后兼容校验 |
| SQLite 单机 | 不适合多实例或 Serverless 水平扩展 | 切换 PostgreSQL / Supabase，复用业务表与 API 层 |
| 无用户体系 | 无登录、多租户与权限控制 | 接入认证、按用户隔离项目与数据 |
| Mock 规则有限 | 离线模式仅识别常见句式 | 增强字段别名与复杂表达解析 |
| 非流式输出 | 等待完整响应后渲染 | 接入 SSE 流式回复与阶段性进度 |
| 无 E2E 自动化 | 目前以单元测试为主 | 增加 Playwright 覆盖关键体验路径 |

---

## 部署说明

项目使用多阶段 `Dockerfile`：构建阶段执行 `npm ci`、`prisma generate`、`npm run build`；运行阶段只保留生产依赖、`.next` 与 `prisma` 目录。

```bash
docker build -t atoms-demo .
docker run -d -p 3000:3000 \
  -v atoms-data:/app/data \
  -e AI_MOCK_MODE=true \
  atoms-demo
```

部署注意事项：

1. **必须挂载持久卷到 `/app/data`**。容器内数据库固定为 `file:/app/data/app.db`，容器重建后未挂载会丢失全部数据。
2. 启动命令会自动执行 `npx prisma migrate deploy && npm start`，无需手动迁移。
3. 运行时环境变量需设置 `DATABASE_URL`（容器内默认已设）、`AI_BASE_URL`、`AI_API_KEY`、`AI_MODEL`、`AI_MOCK_MODE`。
4. 镜像基于 `node:20-alpine`，已安装 `openssl` 供 Prisma 使用。
5. 部署完成后先访问 `/api/health`，再进入首页。
6. 修改代码后需重新构建镜像；修改数据库 Schema 需新增迁移文件。
7. 多实例部署时 SQLite 文件不共享，如需水平扩展请先迁移到 PostgreSQL。

以 Railway 为例：连接 GitHub 仓库 → 自动识别 `Dockerfile` → 配置环境变量 → 添加 Volume 挂载 `/app/data` → 部署后检查 `/api/health`。Render、Fly.io 同理。

---

## 本地验证结果

以下命令在提交前本地执行，结果如下：

| 命令 | 结果 |
| --- | --- |
| `npm run typecheck` | 通过（`tsc --noEmit`，无错误） |
| `npm run test` | 通过，5 个测试文件、15 项测试全部通过 |
| `npm run build` | 通过（Next.js 14.2.35，6 个静态页面生成，12 条路由编译成功） |

> 说明：以上结果来自本地 Node / npm 环境。Docker 构建与公网平台部署未在本次提交中实测，建议按「部署说明」自行复核。

---

## 提交到 GitHub（命令模板）

以下命令仅作模板参考，不在文档中自动执行：

```bash
git add .
git commit -m "feat: AI App Builder Studio P0"
git remote add origin https://github.com/chenmeiling/atoms_demo.git
git push -u origin main
```

提交前确认 `.env`、`*.db`、`node_modules`、`.next`、`.codebuddy` 均已被 `.gitignore` 排除。

---

## 验收清单

- [x] 本地 `npm run dev` 可启动，首页显示空状态
- [x] 可创建项目，列表和详情刷新后数据仍在
- [x] 输入自然语言可生成合法 Schema，右侧出现预览
- [x] 可新增、编辑、删除记录并切换状态，刷新后仍保留
- [x] 多轮修改生成新版本，历史版本可启用且提示版本号正确
- [x] 业务记录操作不生成新版本，仅结构修改生成新版本
- [x] Schema 校验失败时保留旧版本并显示可读错误
- [x] 顶部记录数与列表实时同步；状态列只保留一个下拉框
- [x] 项目详情页固定视口、左右面板独立滚动，窄屏无横向溢出
- [x] 所有页面具有加载、空数据和错误状态
- [x] `npm run typecheck`、`npm run test`、`npm run build` 全部通过
- [ ] Docker 构建成功并可在公网平台访问（需在有容器环境的机器上复核）
- [x] `docs/screenshots/` 已收录 7 张实际截图（见「界面截图」）
