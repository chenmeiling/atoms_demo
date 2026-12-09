# AI App Builder Studio

一个可运行、可体验、可部署的 AI Native 全栈笔试 Demo：用户输入自然语言需求，服务端调用大模型生成受约束的 JSON Schema，前端通过通用渲染器实时预览可交互的迷你应用，并支持多轮自然语言修改与数据持久化。

## 功能范围（P0）

- 项目创建、列表、详情。
- 对话式生成应用 Schema。
- 右侧实时预览通用 CRUD 列表：新增、编辑、删除、状态切换。
- 多轮自然语言修改 Schema，保留版本历史，失败时保留旧版本。
- 项目、消息、Schema 版本、业务数据持久化到 SQLite。
- 服务端调用 AI，接口密钥不暴露给前端。
- 所有页面覆盖加载中、空数据、错误状态。
- Docker 容器化，支持 Railway / Render / Fly 公网部署。

## 技术栈

| 层次 | 技术 |
| --- | --- |
| 前端 | Next.js 14 App Router、TypeScript、Tailwind CSS、shadcn/ui、lucide-react |
| 服务端 | Next.js Route Handlers、Zod、Prisma |
| 数据库 | SQLite，Prisma ORM |
| AI | OpenAI 兼容 Chat Completions 接口，服务端原生 fetch 调用 |
| 测试 | Vitest |
| 部署 | Docker + 持久磁盘 |

## 快速开始

```bash
cd d:/atoms_demo
npm install
cp .env.example .env
npx prisma migrate dev --name init
npm run dev
```

打开 <http://localhost:3000>。

首次运行建议保持 `AI_MOCK_MODE=true`，这样无需 API Key 也能完整体验生成、修改、版本历史和 CRUD 持久化。配置真实模型后，将 `AI_MOCK_MODE` 设为 `false` 并填写 `AI_API_KEY`。

## 环境变量

| 变量 | 示例 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | `file:./dev.db` | SQLite 连接串。容器内使用 `file:/app/data/app.db`。 |
| `AI_BASE_URL` | `https://api.openai.com/v1` | OpenAI 兼容接口地址，可切换 DeepSeek、通义千问等。 |
| `AI_API_KEY` | 空 | 仅服务端使用，禁止添加 `NEXT_PUBLIC_` 前缀。 |
| `AI_MODEL` | `gpt-4o-mini` | 模型名称。 |
| `AI_REQUEST_TIMEOUT_MS` | `30000` | 模型请求超时时间。 |
| `AI_MOCK_MODE` | `true` | 为 `true` 或无 Key 时，使用服务端确定性 Schema 生成器。 |

## 常用命令

```bash
npm run dev         # 本地开发
npm run build       # 生产构建
npm run start       # 生产启动
npm run typecheck   # TypeScript 类型检查
npm run test        # Vitest 单元测试
npm run db:studio   # Prisma Studio
```

## 目录结构

```text
src/
├── app/
│   ├── page.tsx                       # 项目列表
│   ├── projects/[projectId]/page.tsx  # Studio 工作台
│   └── api/                           # Route Handlers
├── components/
│   ├── ui/                            # shadcn/ui 基础组件
│   ├── common/                        # 加载、空、错误状态
│   ├── projects/                      # 项目列表与创建
│   ├── chat/                          # 对话构建
│   ├── preview/                       # 通用 CRUD 渲染器
│   └── schema/                        # Schema 摘要与版本历史
├── hooks/                             # 前端请求状态封装
├── lib/                               # 数据库、错误、统一响应、工具
├── schemas/                           # Zod Schema
├── server/
│   ├── ai/                            # AI 客户端、提示词、解析器、mock 生成器
│   └── services/                      # 业务服务层
└── types/dto.ts                       # API DTO
prisma/
├── schema.prisma
└── migrations/
```

## 数据模型

| 表 | 作用 |
| --- | --- |
| `Project` | 项目主体、名称、描述、当前 Schema 版本指针 |
| `Message` | 用户与助手消息，含状态、错误、关联版本 |
| `SchemaVersion` | 每次生成/修改的 Schema 快照，含成功、失败、归档状态 |
| `AppRecord` | 预览器中的业务数据，按项目和实体键存储 JSON |

## 核心 API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 健康检查 |
| `GET/POST` | `/api/projects` | 项目列表 / 创建 |
| `GET` | `/api/projects/:projectId` | 项目详情 |
| `GET/POST` | `/api/projects/:projectId/messages` | 消息列表 / 生成或修改 Schema |
| `GET` | `/api/projects/:projectId/schema` | 当前 Schema |
| `GET` | `/api/projects/:projectId/schema-versions` | 版本历史 |
| `POST` | `/api/projects/:projectId/schema-versions/:versionId/activate` | 启用历史版本 |
| `GET/POST` | `/api/projects/:projectId/records` | 业务记录列表 / 创建 |
| `PATCH/DELETE` | `/api/records/:recordId` | 记录编辑与状态切换 / 删除 |

统一成功响应为 `{ "data": ... }`，错误响应为 `{ "error": { "code", "message", "details" } }`。

## 安全设计

- LLM 只能输出受约束 JSON，不输出 HTML、CSS、JavaScript。
- App Schema 使用 Zod 严格校验，禁止未知字段；前端不执行模型返回内容，不使用 `dangerouslySetInnerHTML`。
- 解析失败先重试一次；仍失败时保存 `FAILED` 版本和可读错误，当前版本指针不变。
- 业务记录按当前 Schema 动态校验，拒绝未知字段和非法状态值。
- AI Key 只在服务端环境变量读取，前端无法访问。
- 服务端日志只记录错误码、路径和耗时，不记录完整 Key 或完整 Prompt。

## SQLite 与 Supabase 取舍

当前 P0 选择 Prisma + SQLite：本地开发最快、无额外账号与网络依赖、单容器部署简单。若后续部署到 Vercel Serverless 或需要多实例与托管数据库，可将 Prisma provider 切换为 PostgreSQL，并将 `DATABASE_URL` 指向 Supabase；业务表和 API 层基本可复用。

## 公网部署

项目使用多阶段 Dockerfile，生产镜像将 SQLite 数据放在 `/app/data/app.db`。部署时请挂载持久磁盘到 `/app/data`，否则容器重建后数据会丢失。

以 Railway 为例：

1. Fork 或上传源码到 GitHub，并连接 Railway 项目。
2. Railway 识别 `Dockerfile` 后自动构建。
3. 设置环境变量：`DATABASE_URL=file:/app/data/app.db`、`AI_BASE_URL`、`AI_API_KEY`、`AI_MODEL`、`AI_MOCK_MODE`。
4. 在服务设置中添加 Volume，挂载路径 `/app/data`。
5. 部署完成后访问 Railway 提供的公网域名，先检查 `/api/health`。

Render 和 Fly.io 同理：使用 Dockerfile 构建，挂载 `/app/data`，配置相同环境变量。

## 提交 GitHub

```bash
git init
git add .
git commit -m "feat: AI App Builder Studio P0"
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

`.env`、`*.db` 与 `node_modules` 已在 `.gitignore` 中排除。

## 验收清单

- [ ] 本地 `npm run dev` 可启动，首页显示空状态。
- [ ] 可创建项目，列表和详情刷新后数据仍在。
- [ ] 输入自然语言可生成合法 Schema，右侧出现预览。
- [ ] 可新增、编辑、删除记录并切换状态，刷新后仍保留。
- [ ] 多轮修改生成新版本，历史版本可启用。
- [ ] Schema 校验失败时保留旧版本并显示可读错误。
- [ ] 所有页面具有加载、空数据和错误状态。
- [ ] `npm run typecheck`、`npm run test`、`npm run build` 全部通过。
- [ ] Docker 构建成功并可在公网平台访问。
