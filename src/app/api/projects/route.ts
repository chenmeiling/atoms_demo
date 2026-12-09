import type { NextRequest } from "next/server";
import { createRoute, ok, readJson } from "@/lib/api-response";
import { createProjectSchema } from "@/schemas/api";
import { createProject, listProjects } from "@/server/services/project-service";

export const runtime = "nodejs";

export const GET = createRoute(async () => ok(await listProjects()));

export const POST = createRoute(async (request: NextRequest) => {
  const input = await readJson(request, createProjectSchema);
  return ok(await createProject(input), 201);
});
