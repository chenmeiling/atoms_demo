import { AppError } from "@/lib/errors";
import type { AppSchema } from "@/schemas/app-schema";
import { requestSchemaText } from "@/server/ai/openai-compatible-client";
import { parseSchemaText } from "@/server/ai/schema-parser";

export async function generateValidatedSchema(
  prompt: string,
  currentSchema: AppSchema | null,
): Promise<AppSchema> {
  const firstOutput = await requestSchemaText(prompt, currentSchema);
  const firstResult = parseSchemaText(firstOutput);
  if (firstResult.ok) return firstResult.schema;

  const secondOutput = await requestSchemaText(
    prompt,
    currentSchema,
    firstOutput,
    firstResult.details,
  );
  const secondResult = parseSchemaText(secondOutput);
  if (secondResult.ok) return secondResult.schema;

  throw new AppError("SCHEMA_VALIDATION_FAILED", "Schema 校验失败，已保留当前版本", {
    status: 422,
    details: secondResult.details.slice(0, 10),
  });
}
