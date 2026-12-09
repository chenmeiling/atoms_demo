import { createRoute, ok, type RouteContext } from "@/lib/api-response";
import { getProjectDetail } from "@/server/services/project-service";

export const runtime = "nodejs";

export const GET = createRoute<{ projectId: string }>(
  async (_request, context: RouteContext<{ projectId: string }>) =>
    ok(await getProjectDetail(context.params.projectId)),
);
