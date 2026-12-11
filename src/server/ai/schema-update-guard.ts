import type { AppSchema } from "@/schemas/app-schema";
import { isAppGenerationRequest } from "@/server/ai/app-generation";
import { isGame2048Request } from "@/server/ai/game-2048-schema";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const APP_RENAME_PATTERN =
  /(?:把|将|给)?\s*(?:应用|项目)(?:名称|名字|标题)?\s*(?:改成|改为|修改为|重命名为|命名为|设为|叫|为)\s*["“‘']?([^"”’'，。；,.;\n]{1,60})["”’']?|(?:重命名|改名)(?:应用|项目)(?:名称|名字)?\s*(?:为|成)\s*["“‘']?([^"”’'，。；,.;\n]{1,60})["”’']?/;

const DESCRIPTION_CHANGE_PATTERN = /(?:应用|项目)?描述\s*(?:改成|改为|修改为)\s*["“‘']?([^"”’'，。；,.;\n]{2,200})["”’']?/;

export function isFieldOperation(prompt: string): boolean {
  return /(?:字段|属性|列)/.test(prompt) && /(?:新增|增加|添加|加上|删除|移除|去掉|修改|更改|调整|改)/.test(prompt);
}

export function isExplicitAppRename(prompt: string): boolean {
  return APP_RENAME_PATTERN.test(prompt);
}

export function extractAddedFieldLabels(prompt: string): string[] {
  const labels: string[] = [];
  const patterns = [
    /(?:新增|增加|添加|加上)\s*(?:一个|个|一条)?\s*["“‘']\s*([^”’'"\s，。；,.;]{1,20})\s*["”’']\s*字段/g,
    /(?:新增|增加|添加|加上)\s*(?:一个|个|一条)?\s*([\u4e00-\u9fa5A-Za-z][\u4e00-\u9fa5A-Za-z0-9_]{0,19})\s*字段/g,
  ];
  for (const pattern of patterns) {
    for (const match of prompt.matchAll(pattern)) {
      if (match[1]) labels.push(match[1].trim());
    }
  }
  return Array.from(new Set(labels));
}

export type SchemaUpdateGuardResult =
  | { ok: true; schema: AppSchema }
  | { ok: false; reason: string };

export function validateAndMergeSchemaUpdate(
  prompt: string,
  current: AppSchema,
  candidate: AppSchema,
): SchemaUpdateGuardResult {
  const fieldOperation = isFieldOperation(prompt);
  const explicitRename = isExplicitAppRename(prompt);
  const generatingNewApp = isAppGenerationRequest(prompt) || isGame2048Request(prompt);
  const addedLabels = extractAddedFieldLabels(prompt);

  if (generatingNewApp) {
    return { ok: true, schema: clone(candidate) };
  }

  if (candidate.app.title !== current.app.title && !explicitRename) {
    const pollutedByField = addedLabels.includes(candidate.app.title) ||
      (fieldOperation && /(?:增加|新增|添加|加上)[^。；\n]{0,20}字段/.test(prompt));
    return {
      ok: false,
      reason: pollutedByField
        ? `已拒绝：应用名称不能改成新增字段名“${candidate.app.title}”。请只描述字段操作，或明确说“把应用名称改成…”。`
        : "已拒绝：只有明确说“把应用名称改成…”时才能修改应用名称，当前结构已保留。",
    };
  }

  if (candidate.entities[0].name !== current.entities[0].name) {
    return { ok: false, reason: "已拒绝：字段操作不能修改实体名称，当前结构已保留。" };
  }

  if (fieldOperation && candidate.app.description !== current.app.description) {
    return { ok: false, reason: "已拒绝：字段操作不能修改应用描述，当前结构已保留。" };
  }

  const next = clone(current);
  next.entities[0].fields = clone(candidate.entities[0].fields);
  next.views[0].columns = clone(candidate.views[0].columns);

  if (explicitRename) {
    next.app.title = candidate.app.title;
    next.views[0].title = `${candidate.app.title}列表`;
  }
  if (!fieldOperation && DESCRIPTION_CHANGE_PATTERN.test(prompt)) {
    next.app.description = candidate.app.description;
  }

  return { ok: true, schema: next };
}
