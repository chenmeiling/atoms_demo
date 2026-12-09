export type AppErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "AI_CONFIG_ERROR"
  | "AI_REQUEST_FAILED"
  | "SCHEMA_PARSE_FAILED"
  | "SCHEMA_VALIDATION_FAILED"
  | "AGENT_DECISION_FAILED"
  | "RECORD_VALIDATION_FAILED"
  | "INTERNAL_ERROR";

export interface AppErrorDetail {
  path: string;
  message: string;
}

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  readonly details?: AppErrorDetail[];

  constructor(
    code: AppErrorCode,
    message: string,
    options?: { status?: number; details?: AppErrorDetail[] },
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = options?.status ?? 500;
    this.details = options?.details;
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  const record = error as { code?: string; message?: string };
  if (record?.code === "P2025") {
    return new AppError("NOT_FOUND", "请求的数据不存在", { status: 404 });
  }
  if (record?.code === "P2002") {
    return new AppError("CONFLICT", "数据已存在，请刷新后重试", { status: 409 });
  }

  return new AppError(
    "INTERNAL_ERROR",
    record?.message || "服务暂时不可用，请稍后重试",
    { status: 500 },
  );
}
