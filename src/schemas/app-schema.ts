import { z } from "zod";

export const schemaKey = z
  .string()
  .regex(/^[a-z][a-z0-9_]{0,29}$/, "只能使用小写字母、数字和下划线，且必须以字母开头");

const optionSchema = z
  .object({
    value: z.string().regex(/^[a-zA-Z0-9_-]{1,30}$/, "选项值只能包含字母、数字、下划线和短横线"),
    label: z.string().trim().min(1, "请填写选项名称").max(30),
  })
  .strict();

const fieldBase = {
  key: schemaKey,
  label: z.string().trim().min(1).max(30),
  placeholder: z.string().trim().max(80).optional(),
  required: z.boolean().default(true),
};

const textField = z.object({ ...fieldBase, type: z.literal("text") }).strict();
const textareaField = z.object({ ...fieldBase, type: z.literal("textarea") }).strict();
const dateField = z.object({ ...fieldBase, type: z.literal("date") }).strict();
const numberField = z
  .object({
    ...fieldBase,
    type: z.literal("number"),
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
  })
  .strict();
const selectField = z
  .object({
    ...fieldBase,
    type: z.literal("select"),
    options: z.array(optionSchema).min(2, "下拉字段至少需要 2 个选项").max(12),
  })
  .strict();

export const appFieldSchema = z.discriminatedUnion("type", [
  textField,
  textareaField,
  dateField,
  numberField,
  selectField,
]);

export type AppField = z.infer<typeof appFieldSchema>;
export type SelectAppField = Extract<AppField, { type: "select" }>;

export const appEntitySchema = z
  .object({
    key: schemaKey,
    name: z.string().trim().min(1).max(40),
    description: z.string().trim().max(160).optional(),
    primaryField: schemaKey,
    statusField: schemaKey.optional(),
    fields: z.array(appFieldSchema).min(2, "至少需要 2 个字段").max(8, "最多支持 8 个字段"),
  })
  .strict();

export const appViewSchema = z
  .object({
    type: z.literal("crudList"),
    entityKey: schemaKey,
    title: z.string().trim().min(1).max(50),
    description: z.string().trim().max(160).optional(),
    columns: z.array(schemaKey).min(1).max(8),
  })
  .strict();

export const appSchema = z
  .object({
    version: z.literal(1),
    app: z
      .object({
        title: z.string().trim().min(1).max(60),
        description: z.string().trim().max(200).optional(),
        pageType: z.enum(["crudList", "game_2048"]).optional(),
      })
      .strict(),
    entities: z.array(appEntitySchema).min(1).max(1),
    views: z.array(appViewSchema).min(1).max(1),
  })
  .strict()
  .superRefine((value, ctx) => {
    const entity = value.entities[0];
    const view = value.views[0];
    const fieldKeys = entity.fields.map((field) => field.key);

    if (new Set(fieldKeys).size !== fieldKeys.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["entities", 0, "fields"], message: "字段 key 不能重复" });
    }
    if (!fieldKeys.includes(entity.primaryField)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["entities", 0, "primaryField"], message: "primaryField 必须存在于 fields 中" });
    }

    if (entity.statusField) {
      const statusField = entity.fields.find((field) => field.key === entity.statusField);
      if (!statusField) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["entities", 0, "statusField"], message: "statusField 必须存在于 fields 中" });
      } else if (statusField.type !== "select") {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["entities", 0, "statusField"], message: "statusField 必须是 select 类型" });
      } else if (statusField.options.length < 2 || statusField.options.length > 6) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["entities", 0, "statusField"], message: "状态字段需要 2 到 6 个选项" });
      } else if (new Set(statusField.options.map((option) => option.value)).size !== statusField.options.length) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["entities", 0, "statusField"], message: "状态选项值不能重复" });
      }
    }

    if (view.entityKey !== entity.key) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["views", 0, "entityKey"], message: "视图 entityKey 必须与实体 key 一致" });
    }
    if (new Set(view.columns).size !== view.columns.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["views", 0, "columns"], message: "列字段不能重复" });
    }
    for (const column of view.columns) {
      if (!fieldKeys.includes(column)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["views", 0, "columns"], message: `列字段 ${column} 不存在` });
      }
    }
  });

export type AppSchema = z.infer<typeof appSchema>;

export function parseAppSchema(value: unknown): z.SafeParseReturnType<unknown, AppSchema> {
  return appSchema.safeParse(value);
}

export function toSchemaDetails(error: z.ZodError): { path: string; message: string }[] {
  return error.issues.map((issue) => ({
    path: issue.path.join(".") || "schema",
    message: issue.message,
  }));
}

export function getEntity(schema: AppSchema) {
  return schema.entities[0];
}

export function getView(schema: AppSchema) {
  return schema.views[0];
}

export function getStatusField(schema: AppSchema): SelectAppField | null {
  const entity = getEntity(schema);
  if (!entity.statusField) return null;
  const field = entity.fields.find((item) => item.key === entity.statusField);
  return field?.type === "select" ? field : null;
}

export function getStatusOptions(schema: AppSchema): { value: string; label: string }[] {
  return getStatusField(schema)?.options ?? [];
}
