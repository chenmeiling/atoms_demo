import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { AppError, toAppError } from "@/lib/errors";
import { logError } from "@/lib/logger";

export type RouteContext<P extends Record<string, string> = Record<string, string>> = {
  params: P;
};

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function fail(error: AppError): NextResponse {
  return NextResponse.json(
    {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    },
    { status: error.status },
  );
}

export function createRoute<P extends Record<string, string> = Record<string, string>>(
  handler: (request: NextRequest, context: RouteContext<P>) => Promise<NextResponse>,
) {
  return (request: NextRequest, context: RouteContext<P>): Promise<NextResponse> =>
    Promise.resolve(handler(request, context)).catch((unknownError: unknown) => {
      const error = toAppError(unknownError);
      logError(error.code, error.message, {
        path: request.nextUrl.pathname,
        method: request.method,
      });
      return fail(error);
    });
}

export async function readJson<T>(request: NextRequest, schema: z.ZodSchema<T>): Promise<T> {
  const raw = await request.json().catch(() => {
    throw new AppError("VALIDATION_ERROR", "请求体必须是合法 JSON", { status: 400 });
  });
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new AppError("VALIDATION_ERROR", "请求参数校验失败", {
      status: 400,
      details: result.error.issues.map((issue) => ({
        path: issue.path.join(".") || "body",
        message: issue.message,
      })),
    });
  }
  return result.data;
}
