import type { AppSchema } from "@/schemas/app-schema";
import { isAppGenerationRequest } from "@/server/ai/app-generation";
import { isGame2048Request } from "@/server/ai/game-2048-schema";
import { extractAllAddedFieldLabels, extractAppRenameTarget, hasRenameIntent, stripRenameClause } from "@/server/ai/instruction-parser";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const DESCRIPTION_CHANGE_PATTERN = /(?:应用|项目)?描述\s*(?:改成|改为|修改为)\s*["“‘'《「]?([^"”’'》」，。；,.;\n]{2,200})["”’'》」]?/;

export function isFieldOperation(prompt: string): boolean {
  const searchable = stripRenameClause(prompt);
  return /(?:字段|属性|列)/.test(searchable) && /(?:新增|增加|添加|加上|删除|移除|去掉|修改|更改|调整|改)/.test(searchable);
}

export function isExplicitAppRename(prompt: string): boolean {
  return hasRenameIntent(prompt);
}

export function extractAddedFieldLabels(prompt: string): string[] {
  return extractAllAddedFieldLabels(prompt);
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
  const generatingNewApp = (isAppGenerationRequest(prompt) || isGame2048Request(prompt)) && !explicitRename;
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
    const target = extractAppRenameTarget(prompt);
    if (!target) {
      return { ok: false, reason: "已拒绝：无法从指令中提取准确的应用名称，请明确写出目标名称后重试。" };
    }
    next.app.title = target;
    next.views[0].title = `${target}列表`;
  }

  if (addedLabels.length > 0) {
    const candidateLabels = candidate.entities[0].fields.map((field) => field.label);
    const missing = addedLabels.filter((label) => !candidateLabels.includes(label));
    if (missing.length > 0) {
      return {
        ok: false,
        reason: `已拒绝：未能按指令添加字段「${missing.join("、")}」，请换一种说法重试。`,
      };
    }
  }
  if (!fieldOperation && DESCRIPTION_CHANGE_PATTERN.test(prompt)) {
    next.app.description = candidate.app.description;
  }

  return { ok: true, schema: next };
}
