import { parseAppSchema, toSchemaDetails, type AppSchema } from "@/schemas/app-schema";

export interface SchemaParseSuccess {
  ok: true;
  schema: AppSchema;
}

export interface SchemaParseFailure {
  ok: false;
  details: { path: string; message: string }[];
  raw: unknown;
}

export type SchemaParseResult = SchemaParseSuccess | SchemaParseFailure;

export function extractJsonText(text: string): string {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return cleaned;
  return cleaned.slice(start, end + 1);
}

export function parseSchemaText(text: string): SchemaParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(extractJsonText(text));
  } catch {
    return {
      ok: false,
      details: [{ path: "root", message: "模型输出不是合法 JSON" }],
      raw: text.slice(0, 2000),
    };
  }

  return validateSchemaValue(raw);
}

export function validateSchemaValue(raw: unknown): SchemaParseResult {
  const result = parseAppSchema(raw);
  if (result.success) return { ok: true, schema: result.data };
  return { ok: false, details: toSchemaDetails(result.error), raw };
}
