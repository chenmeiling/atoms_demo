import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { CreateRecordInput, UpdateRecordInput } from "@/schemas/api";
import { getEntity, getStatusOptions } from "@/schemas/app-schema";
import { isValidStatus, validateRecordData } from "@/schemas/record-schema";
import { mapRecord, parseStoredSchema } from "@/server/services/mappers";
import { toJsonValue } from "@/server/services/schema-service";
import type { AppRecordDTO } from "@/types/dto";

async function getRecordContext(projectId: string, entityKey?: string) {
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: { currentSchemaVersion: true },
  });
  if (!project) throw new AppError("NOT_FOUND", "项目不存在或已被删除", { status: 404 });

  const schema = parseStoredSchema(project.currentSchemaVersion?.appSchema);
  if (!schema) {
    throw new AppError("VALIDATION_ERROR", "当前项目还没有可用 Schema，请先生成应用", { status: 409 });
  }

  const entity = getEntity(schema);
  if (entityKey && entityKey !== entity.key) {
    throw new AppError("RECORD_VALIDATION_FAILED", `实体 ${entityKey} 与当前 Schema 不一致`, { status: 400 });
  }
  return { schema, entity, versionId: project.currentSchemaVersionId };
}

export async function findTargetRecord(
  projectId: string,
  match?: { title?: string; keyword?: string },
): Promise<AppRecordDTO | null> {
  const { entity } = await getRecordContext(projectId);
  const records = await db.appRecord.findMany({
    where: { projectId, entityKey: entity.key },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  const title = match?.title?.trim();
  if (title) {
    const found = records.find((record) => {
      const data = record.data as Record<string, unknown>;
      const primary = String(data[entity.primaryField] ?? "");
      return primary.includes(title) || title.includes(primary) || JSON.stringify(data).includes(title);
    });
    if (found) return mapRecord(found);
  }

  const keyword = match?.keyword?.trim();
  if (keyword) {
    const found = records.find((record) => JSON.stringify(record.data).includes(keyword));
    if (found) return mapRecord(found);
  }

  return records[0] ? mapRecord(records[0]) : null;
}

function validationDetails(issues: { path: (string | number)[]; message: string }[]) {
  return issues.map((issue) => ({ path: issue.path.join(".") || "data", message: issue.message }));
}

export async function listRecords(
  projectId: string,
  entityKey: string,
  limit: number,
): Promise<AppRecordDTO[]> {
  await getRecordContext(projectId, entityKey);
  const records = await db.appRecord.findMany({
    where: { projectId, entityKey },
    orderBy: { updatedAt: "desc" },
    take: limit,
  });
  return records.map(mapRecord);
}

export async function createRecord(projectId: string, input: CreateRecordInput): Promise<AppRecordDTO> {
  const { schema, entity, versionId } = await getRecordContext(projectId, input.entityKey);
  const statusOptions = getStatusOptions(schema);
  const defaultStatus = statusOptions[0]?.value ?? "active";
  const data: Record<string, unknown> = { ...input.data };

  if (entity.statusField && data[entity.statusField] === undefined) {
    data[entity.statusField] = defaultStatus;
  }

  const parsed = validateRecordData(schema, data);
  if (!parsed.success) {
    throw new AppError("RECORD_VALIDATION_FAILED", "记录数据校验失败", {
      status: 400,
      details: validationDetails(parsed.error.issues),
    });
  }

  const cleanData = parsed.data as Record<string, unknown>;
  const status = entity.statusField ? String(cleanData[entity.statusField] ?? defaultStatus) : defaultStatus;
  const record = await db.appRecord.create({
    data: {
      projectId,
      entityKey: entity.key,
      schemaVersionId: versionId,
      data: toJsonValue(cleanData),
      status,
    },
  });
  return mapRecord(record);
}

export async function updateRecord(recordId: string, input: UpdateRecordInput): Promise<AppRecordDTO> {
  const record = await db.appRecord.findUnique({
    where: { id: recordId },
    include: { project: { include: { currentSchemaVersion: true } } },
  });
  if (!record) throw new AppError("NOT_FOUND", "记录不存在或已被删除", { status: 404 });

  const schema = parseStoredSchema(record.project.currentSchemaVersion?.appSchema);
  if (!schema) throw new AppError("VALIDATION_ERROR", "当前项目还没有可用 Schema", { status: 409 });

  const entity = getEntity(schema);
  if (entity.key !== record.entityKey) {
    throw new AppError("RECORD_VALIDATION_FAILED", "该记录所属实体与当前 Schema 不一致", { status: 400 });
  }

  if (input.status && !isValidStatus(schema, input.status)) {
    throw new AppError("RECORD_VALIDATION_FAILED", "状态值不在当前 Schema 的选项中", { status: 400 });
  }

  const merged: Record<string, unknown> = {
    ...(record.data as Record<string, unknown>),
    ...(input.data ?? {}),
  };
  if (input.status && entity.statusField) merged[entity.statusField] = input.status;

  const allowedKeys = new Set(entity.fields.map((field) => field.key));
  const sanitized = Object.fromEntries(Object.entries(merged).filter(([key]) => allowedKeys.has(key)));
  const statusOptions = getStatusOptions(schema);
  if (entity.statusField && sanitized[entity.statusField] === undefined) {
    sanitized[entity.statusField] = statusOptions[0]?.value ?? "active";
  }

  const parsed = validateRecordData(schema, sanitized);
  if (!parsed.success) {
    throw new AppError("RECORD_VALIDATION_FAILED", "记录数据校验失败", {
      status: 400,
      details: validationDetails(parsed.error.issues),
    });
  }

  const cleanData = parsed.data as Record<string, unknown>;
  const status = entity.statusField
    ? String(cleanData[entity.statusField] ?? record.status)
    : input.status ?? record.status;

  const updated = await db.appRecord.update({
    where: { id: recordId },
    data: { data: toJsonValue(cleanData) as Prisma.InputJsonValue, status, updatedAt: new Date() },
  });
  return mapRecord(updated);
}

export async function deleteRecord(recordId: string): Promise<{ success: true }> {
  const record = await db.appRecord.findUnique({ where: { id: recordId }, select: { id: true } });
  if (!record) throw new AppError("NOT_FOUND", "记录不存在或已被删除", { status: 404 });
  await db.appRecord.delete({ where: { id: recordId } });
  return { success: true };
}
