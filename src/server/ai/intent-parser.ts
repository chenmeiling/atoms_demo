import type { AgentDecision } from "@/schemas/agent-schema";
import { getEntity, getStatusField, type AppField, type AppSchema } from "@/schemas/app-schema";
import { mockGenerateSchema } from "@/server/ai/mock-generator";
import { detectUnsupportedCapability, UNSUPPORTED_CAPABILITY_REPLY } from "@/server/ai/unsupported-capability";
import { isAppGenerationRequest } from "@/server/ai/app-generation";
import { createGame2048Schema, isGame2048Request } from "@/server/ai/game-2048-schema";
import { extractAppRenameTarget } from "@/server/ai/instruction-parser";

const schemaPattern = /(字段|属性|列|实体|字段类型|类型|选项|必填|结构|schema)/i;
const changePattern = /(新增|增加|添加|加上|创建|删除|移除|去掉|修改|更改|改变|调整|改)/;
const createPattern = /(新增|创建|添加|加一条|建一条|录入).*(记录|任务|条目|客户|订单|笔记)|(记录|任务|条目).*(新增|创建|添加)/;
const deletePattern = /(删除|移除|去掉).*(记录|任务|那条|这条)|(记录|任务).*(删除|移除|去掉)/;
const updatePattern = /(修改|更新|改|切换|设置|标记).*(记录|任务|状态|标题|备注)|(记录|任务).*(修改|更新|改|切换|设置|标记)/;
const queryPattern = /(查询|列出|查看|显示|统计|有多少)/;

function aliasesFor(field: AppField, schema: AppSchema): string[] {
  const entity = getEntity(schema);
  const aliases = [field.label, field.key];
  if (field.key === entity.primaryField) aliases.push("标题", "名称");
  if (/说明|描述/.test(field.label)) aliases.push("说明", "描述");
  if (field.type === "date") aliases.push("日期", "截止日期");
  if (field.key === entity.statusField) aliases.push("状态");
  if (field.key === "priority" || /优先级/.test(field.label)) aliases.push("优先级");
  if (/备注|remark/i.test(`${field.key}${field.label}`)) aliases.push("备注");
  return Array.from(new Set(aliases.filter(Boolean)));
}

function normalizeSelect(field: Extract<AppField, { type: "select" }>, raw: string): string {
  const option = field.options.find(
    (item) => item.value === raw || item.label === raw || item.label.includes(raw) || raw.includes(item.label),
  );
  return option?.value ?? raw;
}

function normalizeValue(field: AppField, raw: string): string | number {
  const value = raw.replace(/^[“"']|[”"']$/g, "").trim();
  if (field.type === "number") {
    const number = Number(value);
    return Number.isFinite(number) ? number : value;
  }
  if (field.type === "select") return normalizeSelect(field, value);
  if (field.type === "date") {
    const matched = value.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (matched) return `${matched[1]}-${matched[2].padStart(2, "0")}-${matched[3].padStart(2, "0")}`;
  }
  return value;
}

export function parseFieldValues(text: string, schema: AppSchema): Record<string, unknown> {
  const candidates = getEntity(schema)
    .fields.flatMap((field) => aliasesFor(field, schema).map((alias) => ({ field, alias })))
    .sort((a, b) => b.alias.length - a.alias.length);
  const data: Record<string, unknown> = {};

  for (const segment of text.split(/[，,；;\n]+/)) {
    const matched = segment.match(/^\s*([^：:]{1,24})\s*[：:]\s*(.+?)\s*$/);
    if (!matched) continue;
    const label = matched[1].trim();
    const field = candidates.find((item) => label === item.alias || label.includes(item.alias))?.field;
    if (!field) continue;
    data[field.key] = normalizeValue(field, matched[2]);
  }

  return data;
}

function parseStatusValue(text: string, schema: AppSchema): string | undefined {
  const field = getStatusField(schema);
  if (!field) return undefined;
  const matched = text.match(/(?:状态|status)\s*(?:改为|改成|设为|切换为|更新为|为)\s*([^\s，。；,.;]+)/i);
  return matched ? normalizeSelect(field, matched[1]) : undefined;
}

function parseRecordMatch(text: string, schema: AppSchema): { title?: string } {
  const values = parseFieldValues(text, schema);
  const primaryKey = getEntity(schema).primaryField;
  const fromField = values[primaryKey];
  const quoted = text.match(/[“"「']([^”"」']{2,60})[”"」']/)?.[1];
  const titled = text.match(/标题(?:改为|改成|为)\s*([^\s，。；,.;]+)/)?.[1];
  const title = [fromField, quoted, titled].find((value) => typeof value === "string" && value.trim());
  return title ? { title: String(title).trim() } : {};
}

export function buildMockAgentDecision(prompt: string, schema: AppSchema | null): AgentDecision {
  const text = prompt.trim();

  if (detectUnsupportedCapability(text)) {
    return { action: "unsupported_capability", reply: UNSUPPORTED_CAPABILITY_REPLY };
  }

  const renameTarget = extractAppRenameTarget(text);
  if (isGame2048Request(text) && !(schema && renameTarget)) {
    return {
      action: "schema_update",
      schema: createGame2048Schema(renameTarget ?? undefined),
      reply: renameTarget ? `已按指令更新应用名称为 ${renameTarget}。` : "已生成 2048 小游戏。",
    };
  }

  if (renameTarget && schema) {
    return { action: "schema_update", schema: mockGenerateSchema(prompt, schema), reply: "应用结构已更新。" };
  }

  if (!schema || isAppGenerationRequest(text)) {
    return { action: "schema_update", schema: mockGenerateSchema(text, null), reply: "已生成应用结构。" };
  }

  if (schemaPattern.test(text) && changePattern.test(text)) {
    return { action: "schema_update", schema: mockGenerateSchema(prompt, schema), reply: "应用结构已更新。" };
  }

  if (createPattern.test(text)) {
    return { action: "record_create", data: parseFieldValues(text, schema), reply: "已识别为新增业务记录。" };
  }

  if (deletePattern.test(text)) {
    return { action: "record_delete", match: parseRecordMatch(text, schema), reply: "已识别为删除业务记录。" };
  }

  if (updatePattern.test(text)) {
    return {
      action: "record_update",
      match: parseRecordMatch(text, schema),
      data: parseFieldValues(text, schema),
      status: parseStatusValue(text, schema),
      reply: "已识别为更新业务记录。",
    };
  }

  if (queryPattern.test(text)) {
    return { action: "query", reply: "已识别为数据查询。" };
  }

  return { action: "chat", reply: "我已收到你的需求。" };
}
