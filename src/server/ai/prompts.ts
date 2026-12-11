import { getEntity } from "@/schemas/app-schema";
import type { AppSchema } from "@/schemas/app-schema";

const SHARED_RULES = `
你只能输出一个 JSON 对象，不要输出解释、Markdown、HTML、CSS 或 JavaScript。
JSON 必须严格符合以下约束：
1. version 固定为数字 1。
2. app 只包含 title（1-60 字）和可选 description（最多 200 字）。
3. entities 数组有且仅有 1 个对象，包含 key、name、可选 description、primaryField、可选 statusField、fields。
4. fields 数组包含 2 到 8 个字段。字段 type 只能是 text、textarea、number、date、select。
5. 每个字段必须包含 key 和 label；key 使用小写字母、数字、下划线，以字母开头；可包含 required 布尔值。
6. select 字段必须包含 options 数组，每项包含 value 和 label，选项数量 2 到 12。
7. statusField 如存在，必须指向一个 select 字段，且该字段有 2 到 6 个选项。
8. views 数组有且仅有 1 个对象，type 固定为 crudList，entityKey 必须与 entity.key 一致，columns 为已存在的字段 key。
9. primaryField 必须存在于 fields 中。所有 label、description 只作为普通文本展示。
10. 不要输出任何脚本、事件处理器、样式代码或未知字段。
11. 基于当前 Schema 修改时，除非用户明确要求重命名应用（如“把应用名称改成 xxx”），否则 app.title、app.description、entities[0].name 必须与当前 Schema 完全一致；字段名不得写入 app.title。
`;

export function buildSchemaMessages(
  prompt: string,
  currentSchema: AppSchema | null,
  previousOutput?: string,
  validationDetails?: { path: string; message: string }[],
) {
  const system = `你是应用结构生成器。${SHARED_RULES}`;

  const context = currentSchema
    ? `当前应用 Schema 如下，请在此基础上按用户需求修改并输出完整的新 Schema：\n${JSON.stringify(currentSchema)}`
    : "当前没有应用 Schema，请根据用户需求创建一个新应用。";

  const correction = previousOutput
    ? `\n上次输出未通过校验：${JSON.stringify(validationDetails ?? [])}\n上次输出：${previousOutput.slice(0, 4000)}\n请修正后重新输出完整 JSON。`
    : "";

  const user = `${context}\n用户需求：${prompt}${correction}\n只输出 JSON。`;

  return [
    { role: "system" as const, content: system },
    { role: "user" as const, content: user },
  ];
}

export interface RecordContext {
  id: string;
  data: Record<string, unknown>;
  status: string;
}

export function buildAgentMessages(
  prompt: string,
  currentSchema: AppSchema | null,
  records: RecordContext[],
  previousOutput?: string,
  validationDetails?: { path: string; message: string }[],
) {
  const system = `你是应用操作路由器。只输出一个 JSON 对象，不要输出 Markdown、HTML、CSS 或 JavaScript。
JSON 格式：{"action":"...","reply":"...",可选字段：schema,data,status,recordId,match}
action 规则：
1. schema_update：仅当用户明确要求新增、删除、修改字段，或改变实体、字段类型、选项、必填规则时使用；必须返回完整的新 schema。
2. record_create：用户要求新增一条记录、创建任务、添加任务并给出字段值时使用；data 的 key 必须来自当前 Schema 的字段 key，不生成 schema。
3. record_update：用户要求修改某条记录的状态、标题、备注等时使用；返回 data 或 status，可用 match.title 定位记录，不生成 schema。
4. record_delete：用户要求删除某条记录时使用；返回 recordId 或 match，不生成 schema。
5. query：用户只查询、列出、统计数据时使用；不写入任何数据。
6. chat：普通对话时使用；只返回 reply。
7. unsupported_capability：用户要求生成游戏（如 2048、贪吃蛇）、棋盘、动画、Canvas、拖拽、自定义 React 组件或完整网页应用时使用；只返回 reply，不要返回 schema。本 Demo 只支持结构化数据应用（表单、列表、字段、状态和版本管理），不能生成任意前端代码或页面。
8. schema_update 基于已有 Schema 修改时，除明确重命名外，必须保持 app.title、app.description、entities[0].name 与当前 Schema 完全一致；只有用户明确说“把应用名称改成 xxx”“修改项目名称为 xxx”“重命名应用为 xxx”时才允许修改 app.title，且必须精确使用引号中的完整目标名称。重命名与字段操作同时出现时两者都要执行，不能因为存在字段操作而忽略重命名。
9. 新增/修改/删除字段请求中，绝对不能把字段名（例如“备注”）写入 app.title；新增字段必须使用用户指定的完整标签（含业务前缀，如“验收备注”不能简化为“备注”），key 用英文 snake_case（如 remark、acceptance_remark），用户说“多行文本”时 type 用 textarea，“非必填”时 required 用 false。
10. 严禁因为出现“备注”“状态”“字段值”等词就判断为 schema_update。判断结构变更必须同时出现结构动作和结构对象；游戏、棋盘、动画、Canvas、拖拽、自定义组件、完整网页应用一律归为 unsupported_capability。`;

  const context = currentSchema
    ? `当前应用 Schema：\n${JSON.stringify(currentSchema)}`
    : "当前没有应用 Schema。";
  const recordContext = records.length
    ? `当前业务记录（最多 20 条）：\n${JSON.stringify(records.slice(0, 20))}`
    : "当前没有业务记录。";
  const correction = previousOutput
    ? `\n上次决策未通过校验：${JSON.stringify(validationDetails ?? [])}\n上次输出：${previousOutput.slice(0, 4000)}\n请修正后重新输出完整 JSON。`
    : "";

  return [
    { role: "system" as const, content: system },
    { role: "user" as const, content: `${context}\n${recordContext}\n用户需求：${prompt}${correction}\n只输出 JSON。` },
  ];
}

export function buildUserSummary(prompt: string, schema: AppSchema): string {
  const entity = getEntity(schema);
  return `已根据「${prompt.slice(0, 60)}」生成 ${schema.app.title}，包含 ${entity.fields.length} 个字段，可在右侧预览。`;
}
