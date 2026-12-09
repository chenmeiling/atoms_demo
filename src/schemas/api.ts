import { z } from "zod";
import { schemaKey } from "@/schemas/app-schema";

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "请输入项目名称").max(60, "项目名称最多 60 个字符"),
  description: z.string().trim().max(200, "项目描述最多 200 个字符").optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1, "请输入需求描述").max(4000, "需求描述最多 4000 个字符"),
  mode: z.enum(["generate", "modify", "chat"]).default("chat"),
});

export const limitQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const recordsQuerySchema = z.object({
  entityKey: schemaKey,
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

export const createRecordSchema = z.object({
  entityKey: schemaKey,
  data: z.record(z.unknown()),
});

export const updateRecordSchema = z
  .object({
    data: z.record(z.unknown()).optional(),
    status: z.string().trim().min(1).max(60).optional(),
  })
  .refine((value) => Boolean(value.data || value.status), {
    message: "data 和 status 至少提供一个",
  });

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type CreateRecordInput = z.infer<typeof createRecordSchema>;
export type UpdateRecordInput = z.infer<typeof updateRecordSchema>;
