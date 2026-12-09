import type { AppRecord, Message, Project, SchemaVersion } from "@prisma/client";
import { parseAppSchema, type AppSchema } from "@/schemas/app-schema";
import type {
  AppRecordDTO,
  MessageDTO,
  ProjectStatus,
  ProjectSummaryDTO,
  SchemaVersionDTO,
} from "@/types/dto";

export function parseStoredSchema(value: unknown): AppSchema | null {
  const result = parseAppSchema(value);
  return result.success ? result.data : null;
}

export function mapMessage(message: Message): MessageDTO {
  return {
    id: message.id,
    role: message.role,
    kind: message.kind,
    content: message.content,
    status: message.status,
    error: message.error,
    schemaVersionId: message.schemaVersionId,
    createdAt: message.createdAt.toISOString(),
  };
}

export function mapSchemaVersion(version: SchemaVersion): SchemaVersionDTO {
  return {
    id: version.id,
    version: version.version,
    status: version.status,
    title: parseStoredSchema(version.appSchema)?.app.title ?? null,
    validationError: version.validationError,
    createdAt: version.createdAt.toISOString(),
  };
}

export function mapRecord(record: AppRecord): AppRecordDTO {
  return {
    id: record.id,
    entityKey: record.entityKey,
    data: record.data as Record<string, unknown>,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function buildProjectSummary(
  project: Project,
  schema: AppSchema | null,
  counts: { messages: number; records: number; failedVersions?: number },
  currentVersion: number | null = null,
): ProjectSummaryDTO {
  const status: ProjectStatus = schema
    ? "READY"
    : counts.failedVersions && counts.failedVersions > 0
      ? "FAILED"
      : "EMPTY";

  return {
    id: project.id,
    name: project.name,
    description: project.description,
    status,
    currentVersion,
    schemaTitle: schema?.app.title ?? null,
    recordCount: counts.records,
    messageCount: counts.messages,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}
