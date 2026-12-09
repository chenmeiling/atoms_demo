import { z } from "zod";
import { getEntity, getStatusOptions, type AppField, type AppSchema } from "@/schemas/app-schema";

const dateValue = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式应为 YYYY-MM-DD");

function fieldValueSchema(field: AppField): z.ZodTypeAny {
  switch (field.type) {
    case "number": {
      let schema = z.number({ invalid_type_error: "请输入数字" }).finite();
      if (typeof field.min === "number") schema = schema.min(field.min, `不能小于 ${field.min}`);
      if (typeof field.max === "number") schema = schema.max(field.max, `不能大于 ${field.max}`);
      return schema;
    }
    case "select":
      return z.enum(field.options.map((option) => option.value) as [string, ...string[]], {
        invalid_type_error: "请选择有效选项",
      });
    case "date":
      return dateValue;
    case "textarea":
    case "text":
      return z.string().trim().min(1, `${field.label}不能为空`).max(500);
  }
}

function withRequired(schema: z.ZodTypeAny, required: boolean): z.ZodTypeAny {
  return required ? schema : schema.optional().or(z.literal(""));
}

export function buildRecordSchema(schema: AppSchema): z.ZodType<Record<string, unknown>> {
  const entity = getEntity(schema);
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of entity.fields) {
    shape[field.key] = withRequired(fieldValueSchema(field), field.required);
  }

  return z.object(shape).strict();
}

export function validateRecordData(schema: AppSchema, data: unknown) {
  return buildRecordSchema(schema).safeParse(data);
}

export function isValidStatus(schema: AppSchema, status: string): boolean {
  return getStatusOptions(schema).some((option) => option.value === status);
}

export function getPrimaryValue(schema: AppSchema, data: Record<string, unknown>): string {
  const primaryField = getEntity(schema).primaryField;
  const value = data[primaryField];
  return typeof value === "string" || typeof value === "number" ? String(value) : "未命名记录";
}
