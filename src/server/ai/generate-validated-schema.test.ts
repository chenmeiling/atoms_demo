import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

vi.mock("@/server/ai/openai-compatible-client", () => ({
  requestSchemaText: vi.fn().mockResolvedValue("模型输出了非法 JSON"),
}));

import { generateValidatedSchema } from "@/server/ai/generate-validated-schema";

describe("generateValidatedSchema", () => {
  it("两次解析失败后抛出可读的 SCHEMA_VALIDATION_FAILED 错误", async () => {
    const error = await generateValidatedSchema("生成一个应用", null).catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe("SCHEMA_VALIDATION_FAILED");
    expect((error as AppError).message).toContain("保留当前版本");
  });
});
