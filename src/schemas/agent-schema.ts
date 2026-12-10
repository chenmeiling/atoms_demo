import { z } from "zod";
import { appSchema } from "@/schemas/app-schema";

export const agentActions = [
  "schema_update",
  "record_create",
  "record_update",
  "record_delete",
  "query",
  "chat",
  "unsupported_capability",
] as const;

export const agentActionSchema = z.enum(agentActions);
export type AgentAction = z.infer<typeof agentActionSchema>;

export const recordMatchSchema = z
  .object({
    title: z.string().trim().max(120).optional(),
    keyword: z.string().trim().max(120).optional(),
  })
  .strict();

export const agentDecisionSchema = z
  .object({
    action: agentActionSchema,
    reply: z.string().trim().max(500).optional(),
    schema: appSchema.optional(),
    data: z.record(z.unknown()).optional(),
    status: z.string().trim().max(60).optional(),
    recordId: z.string().max(100).optional(),
    match: recordMatchSchema.optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.action === "schema_update" && !value.schema) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["schema"], message: "schema_update 必须返回完整 Schema" });
    }
    if (value.action === "record_create" && !value.data) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["data"], message: "record_create 必须返回字段值" });
    }
    if (value.action === "record_update" && !value.data && !value.status) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["data"], message: "record_update 必须返回 data 或 status" });
    }
    if (value.action === "record_delete" && !value.recordId && !value.match) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["match"], message: "record_delete 必须返回目标记录信息" });
    }
  });

export type AgentDecision = z.infer<typeof agentDecisionSchema>;

export function parseAgentDecision(raw: unknown) {
  return agentDecisionSchema.safeParse(raw);
}

export function toAgentDecisionDetails(error: z.ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join(".") || "action",
    message: issue.message,
  }));
}
