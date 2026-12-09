import { describe, expect, it } from "vitest";
import { parseAppSchema } from "@/schemas/app-schema";
import { mockGenerateSchema } from "@/server/ai/mock-generator";

describe("mock schema generator", () => {
  it("根据任务关键词生成合法 Schema", () => {
    const schema = mockGenerateSchema("做一个任务管理应用，包含标题和状态", null);
    expect(parseAppSchema(schema).success).toBe(true);
    expect(schema.entities[0].key).toBe("task");
  });

  it("修改已有 Schema 时新增优先级字段仍保持合法", () => {
    const current = mockGenerateSchema("做一个任务管理应用", null);
    const modified = mockGenerateSchema("增加一个优先级字段", current);
    expect(parseAppSchema(modified).success).toBe(true);
    expect(modified.entities[0].fields.some((field) => field.key === "priority")).toBe(true);
  });
});
