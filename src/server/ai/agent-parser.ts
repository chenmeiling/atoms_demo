import { parseAgentDecision, toAgentDecisionDetails, type AgentDecision } from "@/schemas/agent-schema";
import { extractJsonText } from "@/server/ai/schema-parser";

export interface AgentParseSuccess {
  ok: true;
  decision: AgentDecision;
}

export interface AgentParseFailure {
  ok: false;
  details: { path: string; message: string }[];
  raw: unknown;
}

export type AgentParseResult = AgentParseSuccess | AgentParseFailure;

export function parseAgentDecisionText(text: string): AgentParseResult {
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

  const result = parseAgentDecision(raw);
  if (result.success) return { ok: true, decision: result.data };
  return { ok: false, details: toAgentDecisionDetails(result.error), raw };
}
