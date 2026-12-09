import { createRoute, ok, type RouteContext } from "@/lib/api-response";
import { activateSchemaVersion } from "@/server/services/schema-service";

export const runtime = "nodejs";

type Context = RouteContext<{ projectId: string; versionId: string }>;

export const POST = createRoute<{ projectId: string; versionId: string }>(
  async (_request, context: Context) =>
    ok(await activateSchemaVersion(context.params.projectId, context.params.versionId)),
);
