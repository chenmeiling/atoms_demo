import { createRoute, ok, type RouteContext } from "@/lib/api-response";
import { listSchemaVersions } from "@/server/services/schema-service";

export const runtime = "nodejs";

export const GET = createRoute<{ projectId: string }>(
  async (_request, context: RouteContext<{ projectId: string }>) =>
    ok(await listSchemaVersions(context.params.projectId)),
);
