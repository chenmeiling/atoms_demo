import { AppError } from "@/lib/errors";
import { logInfo } from "@/lib/logger";
import type { AppSchema } from "@/schemas/app-schema";
import { buildMockAgentDecision } from "@/server/ai/intent-parser";
import { mockGenerateSchema } from "@/server/ai/mock-generator";
import { buildAgentMessages, buildSchemaMessages, type RecordContext } from "@/server/ai/prompts";

interface ChatCompletionResponse {
  choices?: { message?: { content?: string | { type: string; text?: string }[] } }[];
  error?: { message?: string };
}

function useMockMode(): boolean {
  return process.env.AI_MOCK_MODE === "true" || !process.env.AI_API_KEY;
}

function readEnv(): { baseUrl: string; apiKey: string; model: string; timeout: number } {
  return {
    baseUrl: (process.env.AI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, ""),
    apiKey: process.env.AI_API_KEY ?? "",
    model: process.env.AI_MODEL ?? "gpt-4o-mini",
    timeout: Number(process.env.AI_REQUEST_TIMEOUT_MS ?? 30000),
  };
}

function readContent(response: ChatCompletionResponse): string {
  const content = response.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => (part.type === "text" ? part.text ?? "" : "")).join("");
  }
  throw new AppError("AI_REQUEST_FAILED", "模型未返回可解析的内容", { status: 502 });
}

function requestChatText(
  messages: { role: "system" | "user"; content: string }[],
): Promise<string> {
  const { baseUrl, apiKey, model, timeout } = readEnv();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Number.isFinite(timeout) ? timeout : 30000);

  return fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.2,
      response_format: { type: "json_object" },
    }),
    signal: controller.signal,
    cache: "no-store",
  })
    .then((response) =>
      response
        .json()
        .catch(() => {
          throw new AppError("AI_REQUEST_FAILED", "模型服务返回了无法解析的内容", { status: 502 });
        })
        .then((payload: ChatCompletionResponse) => {
          if (!response.ok) {
            throw new AppError(
              "AI_REQUEST_FAILED",
              `模型服务请求失败（HTTP ${response.status}）${payload.error?.message ? `：${payload.error.message.slice(0, 120)}` : ""}`,
              { status: 502 },
            );
          }
          return readContent(payload);
        }),
    )
    .catch((error: unknown) => {
      if (error instanceof AppError) throw error;
      const aborted = error instanceof Error && error.name === "AbortError";
      throw new AppError(
        "AI_REQUEST_FAILED",
        aborted ? "模型响应超时，请稍后重试" : "无法连接模型服务，请检查服务端配置",
        { status: 502 },
      );
    })
    .finally(() => clearTimeout(timer));
}

export async function requestSchemaText(
  prompt: string,
  currentSchema: AppSchema | null,
  previousOutput?: string,
  validationDetails?: { path: string; message: string }[],
): Promise<string> {
  if (useMockMode()) {
    logInfo("AI_MOCK", "使用服务端确定性 Schema 生成器", { promptLength: prompt.length });
    return JSON.stringify(mockGenerateSchema(prompt, currentSchema));
  }
  return requestChatText(buildSchemaMessages(prompt, currentSchema, previousOutput, validationDetails));
}

export async function requestAgentDecisionText(
  prompt: string,
  currentSchema: AppSchema | null,
  records: RecordContext[],
  previousOutput?: string,
  validationDetails?: { path: string; message: string }[],
): Promise<string> {
  if (useMockMode()) {
    logInfo("AI_MOCK", "使用服务端确定性意图分类器", { promptLength: prompt.length });
    return JSON.stringify(buildMockAgentDecision(prompt, currentSchema));
  }
  return requestChatText(buildAgentMessages(prompt, currentSchema, records, previousOutput, validationDetails));
}
