import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { CreateProjectInput } from "@/schemas/api";
import { buildProjectSummary, mapMessage, mapSchemaVersion, parseStoredSchema } from "@/server/services/mappers";
import type { ProjectDetailDTO, ProjectSummaryDTO } from "@/types/dto";

export async function listProjects(): Promise<ProjectSummaryDTO[]> {
  const projects = await db.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      currentSchemaVersion: true,
      schemaVersions: { select: { status: true } },
      _count: { select: { messages: true, records: true } },
    },
  });

  return projects.map((project) =>
    buildProjectSummary(
      project,
      parseStoredSchema(project.currentSchemaVersion?.appSchema),
      {
        messages: project._count.messages,
        records: project._count.records,
        failedVersions: project.schemaVersions.filter((version) => version.status === "FAILED").length,
      },
      project.currentSchemaVersion?.version ?? null,
    ),
  );
}

export async function createProject(input: CreateProjectInput): Promise<ProjectSummaryDTO> {
  const project = await db.project.create({
    data: { name: input.name, description: input.description || null },
  });
  return buildProjectSummary(project, null, { messages: 0, records: 0 });
}

export async function getProjectDetail(projectId: string): Promise<ProjectDetailDTO> {
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: {
      currentSchemaVersion: true,
      messages: { orderBy: { createdAt: "desc" }, take: 50 },
      schemaVersions: { orderBy: { version: "desc" }, take: 20 },
      _count: { select: { messages: true, records: true } },
    },
  });

  if (!project) throw new AppError("NOT_FOUND", "项目不存在或已被删除", { status: 404 });

  const schema = parseStoredSchema(project.currentSchemaVersion?.appSchema);
  return {
    ...buildProjectSummary(
      project,
      schema,
      {
        messages: project._count.messages,
        records: project._count.records,
      },
      project.currentSchemaVersion?.version ?? null,
    ),
    schema,
    messages: [...project.messages].reverse().map(mapMessage),
    schemaVersions: project.schemaVersions.map(mapSchemaVersion),
  };
}
