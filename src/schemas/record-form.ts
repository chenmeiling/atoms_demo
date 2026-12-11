import { getEntity, type AppField, type AppSchema } from "@/schemas/app-schema";

export type FormValues = Record<string, string | number>;
export type FormErrors = Record<string, string>;

export function requiredMessage(field: AppField): string {
  return field.type === "select" ? `请选择${field.label}` : `请填写${field.label}`;
}

export function validateFormValues(
  schema: AppSchema,
  values: FormValues,
): { errors: FormErrors; payload: Record<string, unknown> } {
  const errors: FormErrors = {};
  const payload: Record<string, unknown> = {};

  for (const field of getEntity(schema).fields) {
    const value = values[field.key];
    const empty = value === undefined || value === null || value === "";

    if (empty) {
      if (field.required) errors[field.key] = requiredMessage(field);
      continue;
    }

    if (field.type === "number") {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) {
        errors[field.key] = "请输入数字";
        continue;
      }
      if (typeof field.min === "number" && numeric < field.min) {
        errors[field.key] = `不能小于 ${field.min}`;
        continue;
      }
      if (typeof field.max === "number" && numeric > field.max) {
        errors[field.key] = `不能大于 ${field.max}`;
        continue;
      }
      payload[field.key] = numeric;
      continue;
    }

    payload[field.key] = value;
  }

  return Object.keys(errors).length > 0 ? { errors, payload: {} } : { errors, payload };
}

export function mapApiDetailsToFormErrors(
  details?: { path: string; message: string }[],
): FormErrors {
  const errors: FormErrors = {};
  if (!details) return errors;
  for (const detail of details) {
    const segments = detail.path.split(".");
    const key = segments[segments.length - 1];
    if (key && !errors[key]) errors[key] = detail.message;
  }
  return errors;
}
