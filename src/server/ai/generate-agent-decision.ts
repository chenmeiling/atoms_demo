import { AppError } from "@/lib/errors";
import type { AgentDecision } from "@/schemas/agent-schema";
import type { AppSchema } from "@/schemas/app-schema";
import { parseAgentDecisionText } from "@/server/ai/agent-parser";
import { requestAgentDecisionText } from "@/server/ai/openai-compatible-client";
import type { RecordContext } from "@/server/ai/prompts";

export async function generateAgentDecision(
  prompt: string,
  currentSchema: AppSchema | null,
  records: RecordContext[],
): Promise<AgentDecision> {
  const firstOutput = await requestAgentDecisionText(prompt, currentSchema, records);
  const firstResult = parseAgentDecisionText(firstOutput);
  if (firstResult.ok) return firstResult.decision;

  const secondOutput = await requestAgentDecisionText(
    prompt,
    currentSchema,
    records,
    firstOutput,
    firstResult.details,
  );
  const secondResult = parseAgentDecisionText(secondOutput);
  if (secondResult.ok) return secondResult.decision;

  throw new AppError("AGENT_DECISION_FAILED", "操作意图解析失败，请更明确地描述需求", {
    status: 422,
    details: secondResult.details.slice(0, 10),
  });
}
