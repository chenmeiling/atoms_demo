import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError, toAppError } from "@/lib/errors";
import type { AgentAction, AgentDecision } from "@/schemas/agent-schema";
import { getEntity } from "@/schemas/app-schema";
import { getPrimaryValue } from "@/schemas/record-schema";
import { generateAgentDecision } from "@/server/ai/generate-agent-decision";
import { buildUserSummary } from "@/server/ai/prompts";
import { mockGenerateSchema } from "@/server/ai/mock-generator";
import { isAppGenerationRequest } from "@/server/ai/app-generation";
import { createGame2048Schema, isGame2048Request } from "@/server/ai/game-2048-schema";
import { isExplicitAppRename, isFieldOperation, validateAndMergeSchemaUpdate } from "@/server/ai/schema-update-guard";
import { extractAppRenameTarget } from "@/server/ai/instruction-parser";
import { detectUnsupportedCapability, UNSUPPORTED_CAPABILITY_REPLY } from "@/server/ai/unsupported-capability";
import type { RecordContext } from "@/server/ai/prompts";
import {
  createRecord,
  deleteRecord,
  findTargetRecord,
  listRecords,
  updateRecord,
} from "@/server/services/record-service";
import { mapMessage, mapSchemaVersion, parseStoredSchema } from "@/server/services/mappers";
import { toJsonValue } from "@/server/services/schema-service";
import type { ChatResponseDTO } from "@/types/dto";
import type { AppSchema } from "@/schemas/app-schema";
import type { Message, SchemaVersion } from "@prisma/client";

type MessageKind = "GENERATE" | "MODIFY" | "CHAT" | "ERROR";

function formatError(error: AppError): string {
  const details = error.details
    ?.slice(0, 3)
    .map((item) => `${item.path}: ${item.message}`)
    .join("；");
  return details ? `${error.message}（${details}）` : error.message;
}

function kindForAction(action: AgentAction, hasSchema: boolean): MessageKind {
  if (action === "schema_update") return hasSchema ? "MODIFY" : "GENERATE";
  if (action.startsWith("record_")) return "CHAT";
  return "CHAT";
}

async function nextVersionNumber(projectId: string): Promise<number> {
  const latest = await db.schemaVersion.findFirst({
    where: { projectId },
    orderBy: { version: "desc" },
  });
  return (latest?.version ?? 0) + 1;
}

function assistantMessage(
  projectId: string,
  content: string,
  kind: MessageKind,
  options?: { error?: string; schemaVersionId?: string },
) {
  return db.message.create({
    data: {
      projectId,
      role: "ASSISTANT",
      kind,
      content,
      status: kind === "ERROR" ? "ERROR" : "SUCCESS",
      error: options?.error ?? null,
      schemaVersionId: options?.schemaVersionId ?? null,
    },
  });
}

async function executeSchemaUpdate(
  projectId: string,
  prompt: string,
  currentSchema: AppSchema | null,
  decision: AgentDecision,
): Promise<ChatResponseDTO> {
  if (!decision.schema) throw new AppError("AGENT_DECISION_FAILED", "结构更新缺少 Schema", { status: 422 });

  const explicitRename = isExplicitAppRename(prompt);
  const targetTitle = explicitRename ? extractAppRenameTarget(prompt)?.trim() : null;
  if (explicitRename && !targetTitle) {
    const reason = "已拒绝：无法从指令中提取准确的应用名称，请明确写出目标名称后重试。";
    const assistant = await assistantMessage(projectId, reason, "ERROR", { error: reason });
    return {
      action: "chat",
      message: mapMessage(assistant),
      schemaVersion: null,
      schema: currentSchema,
      record: null,
      error: reason,
    };
  }

  let nextSchema: AppSchema;
  if (!currentSchema) {
    nextSchema = decision.schema;
  } else {
    const merged = validateAndMergeSchemaUpdate(prompt, currentSchema, decision.schema);
    if (!merged.ok) {
      const assistant = await assistantMessage(projectId, merged.reason, "ERROR", { error: merged.reason });
      return {
        action: "chat",
        message: mapMessage(assistant),
        schemaVersion: null,
        schema: currentSchema,
        record: null,
        error: merged.reason,
      };
    }
    nextSchema = merged.schema;
  }

  if (explicitRename && targetTitle && nextSchema.app.title !== targetTitle) {
    const reason = `已拒绝：应用名称未能写入目标名称「${targetTitle}」，本次未更新任何数据。`;
    const assistant = await assistantMessage(projectId, reason, "ERROR", { error: reason });
    return {
      action: "chat",
      message: mapMessage(assistant),
      schemaVersion: null,
      schema: currentSchema,
      record: null,
      error: reason,
    };
  }

  const result = await db.$transaction(async (tx) => {
    await tx.schemaVersion.updateMany({
      where: { projectId, status: "ACTIVE" },
      data: { status: "DRAFT" },
    });
    const version = await tx.schemaVersion.create({
      data: {
        projectId,
        version: await nextVersionNumber(projectId),
        appSchema: toJsonValue(nextSchema) as Prisma.InputJsonValue,
        status: "ACTIVE",
      },
    });
    const assistant = await tx.message.create({
      data: {
        projectId,
        role: "ASSISTANT",
        kind: kindForAction("schema_update", Boolean(currentSchema)),
        content: buildUserSummary(prompt, nextSchema),
        status: "SUCCESS",
        schemaVersionId: version.id,
      },
    });
    await tx.project.update({
      where: { id: projectId },
      data: {
        currentSchemaVersionId: version.id,
        updatedAt: new Date(),
        ...(explicitRename && targetTitle ? { name: targetTitle } : {}),
      },
    });
    return { version, assistant };
  });

  return {
    action: "schema_update",
    message: mapMessage(result.assistant),
    schemaVersion: mapSchemaVersion(result.version),
    schema: nextSchema,
    record: null,
    error: null,
  };
}

async function executeRecordAction(
  projectId: string,
  currentSchema: AppSchema,
  decision: AgentDecision,
): Promise<ChatResponseDTO> {
  const entity = getEntity(currentSchema);

  if (decision.action === "record_create") {
    const record = await createRecord(projectId, {
      entityKey: entity.key,
      data: decision.data ?? {},
    });
    const label = getPrimaryValue(currentSchema, record.data);
    const assistant = await assistantMessage(projectId, `已新增记录「${label}」，未生成新版本。`, "CHAT");
    return {
      action: "record_create",
      message: mapMessage(assistant),
      schemaVersion: null,
      schema: currentSchema,
      record,
      error: null,
    };
  }

  if (decision.action === "record_update") {
    const target = await findTargetRecord(projectId, decision.match);
    if (!target) throw new AppError("NOT_FOUND", "没有找到可更新的记录", { status: 404 });
    const record = await updateRecord(target.id, {
      data: decision.data,
      status: decision.status,
    });
    const label = getPrimaryValue(currentSchema, record.data);
    const assistant = await assistantMessage(projectId, `已更新记录「${label}」，未生成新版本。`, "CHAT");
    return {
      action: "record_update",
      message: mapMessage(assistant),
      schemaVersion: null,
      schema: currentSchema,
      record,
      error: null,
    };
  }

  const target = await findTargetRecord(projectId, decision.match);
  if (!target) throw new AppError("NOT_FOUND", "没有找到可删除的记录", { status: 404 });
  const label = getPrimaryValue(currentSchema, target.data);
  await deleteRecord(target.id);
  const assistant = await assistantMessage(projectId, `已删除记录「${label}」，未生成新版本。`, "CHAT");
  return {
    action: "record_delete",
    message: mapMessage(assistant),
    schemaVersion: null,
    schema: currentSchema,
    record: null,
    error: null,
  };
}

async function executeConversationAction(
  projectId: string,
  currentSchema: AppSchema | null,
  decision: AgentDecision,
): Promise<ChatResponseDTO> {
  let content = decision.reply ?? "我已收到你的需求。";
  if (decision.action === "query" && currentSchema) {
    const records = await listRecords(projectId, getEntity(currentSchema).key, 20);
    content = decision.reply ?? `当前共有 ${records.length} 条记录。`;
  }
  const assistant = await assistantMessage(projectId, content, "CHAT");
  return {
    action: decision.action,
    message: mapMessage(assistant),
    schemaVersion: null,
    schema: currentSchema,
    record: null,
    error: null,
  };
}

async function executeUnsupportedCapability(
  projectId: string,
  currentSchema: AppSchema | null,
): Promise<ChatResponseDTO> {
  const assistant = await assistantMessage(projectId, UNSUPPORTED_CAPABILITY_REPLY, "CHAT");
  return {
    action: "unsupported_capability",
    message: mapMessage(assistant),
    schemaVersion: null,
    schema: currentSchema,
    record: null,
    error: null,
  };
}

function executeDecision(
  projectId: string,
  prompt: string,
  currentSchema: AppSchema | null,
  decision: AgentDecision,
): Promise<ChatResponseDTO> {
  return Promise.resolve().then(() => {
    if (detectUnsupportedCapability(prompt) || decision.action === "unsupported_capability") {
      return executeUnsupportedCapability(projectId, currentSchema);
    }
    if (decision.action === "schema_update") {
      return executeSchemaUpdate(projectId, prompt, currentSchema, decision);
    }
    if (!currentSchema) {
      throw new AppError("VALIDATION_ERROR", "请先生成应用，再操作业务数据", { status: 409 });
    }
    if (decision.action.startsWith("record_")) {
      return executeRecordAction(projectId, currentSchema, decision);
    }
    return executeConversationAction(projectId, currentSchema, decision);
  });
}

async function createFailure(
  projectId: string,
  action: AgentAction,
  readable: string,
  currentSchema: AppSchema | null,
  saveFailedVersion: boolean,
): Promise<ChatResponseDTO> {
  let failedVersion: SchemaVersion | null = null;
  let assistant: Message;

  if (saveFailedVersion) {
    const result = await db.$transaction(async (tx) => {
      const version = await tx.schemaVersion.create({
        data: {
          projectId,
          version: await nextVersionNumber(projectId),
          appSchema: toJsonValue(currentSchema ?? {
            version: 1,
            app: { title: "生成失败" },
            entities: [],
            views: [],
          }),
          status: "FAILED",
          validationError: readable.slice(0, 1000),
        },
      });
      const message = await tx.message.create({
        data: {
          projectId,
          role: "ASSISTANT",
          kind: "ERROR",
          content: `本次生成未通过校验，已保留上一版本。原因：${readable}`,
          status: "ERROR",
          error: readable.slice(0, 1000),
          schemaVersionId: version.id,
        },
      });
      return { version, message };
    });
    failedVersion = result.version;
    assistant = result.message;
  } else {
    assistant = await assistantMessage(projectId, `操作未完成：${readable}`, "ERROR", { error: readable });
  }

  return {
    action,
    message: mapMessage(assistant),
    schemaVersion: failedVersion ? mapSchemaVersion(failedVersion) : null,
    schema: currentSchema,
    record: null,
    error: readable,
  };
}

export async function handleChatMessage(
  projectId: string,
  input: { content: string; mode?: "generate" | "modify" | "chat" },
): Promise<ChatResponseDTO> {
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: { currentSchemaVersion: true },
  });
  if (!project) throw new AppError("NOT_FOUND", "项目不存在或已被删除", { status: 404 });

  const currentSchema = parseStoredSchema(project.currentSchemaVersion?.appSchema);
  const recordRows = await db.appRecord.findMany({
    where: { projectId },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });
  const records: RecordContext[] = recordRows.map((record) => ({
    id: record.id,
    data: record.data as Record<string, unknown>,
    status: record.status,
  }));

  const decisionResult = await generateAgentDecision(input.content, currentSchema, records)
    .then((decision) => ({ ok: true as const, decision }))
    .catch((error: unknown) => ({ ok: false as const, error: toAppError(error) }));

  const rawDecision = decisionResult.ok ? decisionResult.decision : null;
  const explicitRename = isExplicitAppRename(input.content);
  const renameTarget = explicitRename ? extractAppRenameTarget(input.content)?.trim() ?? null : null;
  const game2048 = isGame2048Request(input.content) && !(Boolean(currentSchema) && explicitRename);
  const rebuildApp = isAppGenerationRequest(input.content) || game2048;
  const schemaRequest = rebuildApp || isFieldOperation(input.content) || explicitRename;
  const decision: AgentDecision | null =
    rawDecision &&
    schemaRequest &&
    !detectUnsupportedCapability(input.content) &&
    (rawDecision.action !== "schema_update" || !rawDecision.schema)
      ? {
          action: "schema_update",
          schema: game2048
            ? createGame2048Schema(renameTarget ?? undefined)
            : mockGenerateSchema(input.content, rebuildApp ? null : currentSchema),
          reply: game2048
            ? renameTarget
              ? `已按指令更新应用名称为 ${renameTarget}。`
              : "已生成 2048 小游戏。"
            : "已生成应用结构。",
        }
      : rawDecision;

  const action: AgentAction = decision?.action ?? "chat";
  await db.message.create({
    data: {
      projectId,
      role: "USER",
      kind: kindForAction(action, Boolean(currentSchema)),
      content: input.content,
      status: "SUCCESS",
    },
  });

  if (!decisionResult.ok) {
    if (detectUnsupportedCapability(input.content)) {
      return executeUnsupportedCapability(projectId, currentSchema);
    }
    return createFailure(projectId, action, formatError(decisionResult.error), currentSchema, false);
  }

  if (!decision) {
    return createFailure(projectId, action, "操作意图解析失败，请更明确地描述需求", currentSchema, false);
  }

  return executeDecision(projectId, input.content, currentSchema, decision)
    .then((value) => ({ ok: true as const, value }))
    .catch((error: unknown) => {
      const appError = toAppError(error);
      return createFailure(
        projectId,
        action,
        formatError(appError),
        currentSchema,
        action === "schema_update",
      ).then((value) => ({ ok: false as const, value }));
    })
    .then((result) => result.value);
}
