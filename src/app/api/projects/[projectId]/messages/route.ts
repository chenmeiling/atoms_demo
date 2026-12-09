import type { NextRequest } from "next/server";
import { createRoute, ok, readJson, type RouteContext } from "@/lib/api-response";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { limitQuerySchema, sendMessageSchema } from "@/schemas/api";
import { handleChatMessage } from "@/server/services/chat-service";
import { mapMessage } from "@/server/services/mappers";

export const runtime = "nodejs";

type Context = RouteContext<{ projectId: string }>;

export const GET = createRoute<{ projectId: string }>(async (request: NextRequest, context: Context) => {
  const query = limitQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
  const project = await db.project.findUnique({ where: { id: context.params.projectId }, select: { id: true } });
  if (!project) throw new AppError("NOT_FOUND", "项目不存在或已被删除", { status: 404 });

  const messages = await db.message.findMany({
    where: { projectId: context.params.projectId },
    orderBy: { createdAt: "desc" },
    take: query.limit,
  });
  return ok([...messages].reverse().map(mapMessage));
});

export const POST = createRoute<{ projectId: string }>(async (request: NextRequest, context: Context) => {
  const input = await readJson(request, sendMessageSchema);
  return ok(await handleChatMessage(context.params.projectId, input));
});
