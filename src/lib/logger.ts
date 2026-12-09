import { truncate } from "@/lib/utils";

export function logError(
  code: string,
  message: string,
  context?: Record<string, unknown>,
): void {
  const safeContext = Object.fromEntries(
    Object.entries(context ?? {}).map(([key, value]) => [
      key,
      typeof value === "string" ? truncate(value, 200) : value,
    ]),
  );

  console.error(
    JSON.stringify({
      level: "error",
      code,
      message: truncate(message, 300),
      context: safeContext,
      timestamp: new Date().toISOString(),
    }),
  );
}

export function logInfo(
  code: string,
  message: string,
  context?: Record<string, unknown>,
): void {
  console.info(
    JSON.stringify({
      level: "info",
      code,
      message: truncate(message, 200),
      context: context ?? {},
      timestamp: new Date().toISOString(),
    }),
  );
}
