import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { parseStoredSchema, mapSchemaVersion } from "@/server/services/mappers";
import { getProjectDetail } from "@/server/services/project-service";
import type { ActivateVersionResponseDTO, SchemaVersionDTO } from "@/types/dto";

export async function listSchemaVersions(projectId: string): Promise<SchemaVersionDTO[]> {
  const versions = await db.schemaVersion.findMany({
    where: { projectId },
    orderBy: { version: "desc" },
    take: 50,
  });
  return versions.map(mapSchemaVersion);
}

export async function activateSchemaVersion(
  projectId: string,
  versionId: string,
): Promise<ActivateVersionResponseDTO> {
  const version = await db.schemaVersion.findFirst({ where: { id: versionId, projectId } });
  if (!version) throw new AppError("NOT_FOUND", "该 Schema 版本不存在", { status: 404 });
  if (version.status === "FAILED") {
    throw new AppError("SCHEMA_VALIDATION_FAILED", "失败版本不能启用", { status: 422 });
  }

  const schema = parseStoredSchema(version.appSchema);
  if (!schema) {
    throw new AppError("SCHEMA_VALIDATION_FAILED", "该版本 Schema 已损坏，无法启用", { status: 422 });
  }

  await db.$transaction([
    db.schemaVersion.updateMany({
      where: { projectId, status: "ACTIVE" },
      data: { status: "DRAFT" },
    }),
    db.schemaVersion.update({ where: { id: versionId }, data: { status: "ACTIVE" } }),
    db.project.update({
      where: { id: projectId },
      data: { currentSchemaVersionId: versionId, updatedAt: new Date() },
    }),
  ]);

  const project = await getProjectDetail(projectId);
  return { project, schema };
}

export async function findCurrentSchema(projectId: string) {
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: { currentSchemaVersion: true },
  });
  if (!project) throw new AppError("NOT_FOUND", "项目不存在或已被删除", { status: 404 });

  const schema = parseStoredSchema(project.currentSchemaVersion?.appSchema);
  return { project, schema, version: project.currentSchemaVersion };
}

export function toJsonValue(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}
