import { createRoute, ok, type RouteContext } from "@/lib/api-response";
import { findCurrentSchema } from "@/server/services/schema-service";

export const runtime = "nodejs";

export const GET = createRoute<{ projectId: string }>(
  async (_request, context: RouteContext<{ projectId: string }>) => {
    const { schema, version } = await findCurrentSchema(context.params.projectId);
    return ok({
      schema,
      versionId: version?.id ?? null,
      version: version?.version ?? null,
    });
  },
);
