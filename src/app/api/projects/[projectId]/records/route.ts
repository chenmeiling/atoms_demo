import type { NextRequest } from "next/server";
import { createRoute, ok, readJson, type RouteContext } from "@/lib/api-response";
import { createRecordSchema, recordsQuerySchema } from "@/schemas/api";
import { createRecord, listRecords } from "@/server/services/record-service";

export const runtime = "nodejs";

type Context = RouteContext<{ projectId: string }>;

export const GET = createRoute<{ projectId: string }>(async (request: NextRequest, context: Context) => {
  const query = recordsQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
  return ok(await listRecords(context.params.projectId, query.entityKey, query.limit));
});

export const POST = createRoute<{ projectId: string }>(async (request: NextRequest, context: Context) => {
  const input = await readJson(request, createRecordSchema);
  return ok(await createRecord(context.params.projectId, input), 201);
});
