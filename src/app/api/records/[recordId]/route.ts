import type { NextRequest } from "next/server";
import { createRoute, ok, readJson, type RouteContext } from "@/lib/api-response";
import { updateRecordSchema } from "@/schemas/api";
import { deleteRecord, updateRecord } from "@/server/services/record-service";

export const runtime = "nodejs";

type Context = RouteContext<{ recordId: string }>;

export const PATCH = createRoute<{ recordId: string }>(async (request: NextRequest, context: Context) => {
  const input = await readJson(request, updateRecordSchema);
  return ok(await updateRecord(context.params.recordId, input));
});

export const DELETE = createRoute<{ recordId: string }>(
  async (_request, context: Context) => ok(await deleteRecord(context.params.recordId)),
);
