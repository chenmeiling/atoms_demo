import { describe, expect, it } from "vitest";
import { extractJsonText, parseSchemaText } from "@/server/ai/schema-parser";

const schemaJson = JSON.stringify({
  version: 1,
  app: { title: "客户线索" },
  entities: [{
    key: "customer",
    name: "客户",
    primaryField: "name",
    statusField: "status",
    fields: [
      { type: "text", key: "name", label: "客户姓名", required: true },
      {
        type: "select",
        key: "status",
        label: "状态",
        required: true,
        options: [{ value: "lead", label: "新线索" }, { value: "won", label: "已成交" }],
      },
    ],
  }],
  views: [{ type: "crudList", entityKey: "customer", title: "客户列表", columns: ["name", "status"] }],
});

describe("schema parser", () => {
  it("能从 Markdown 代码块中提取 JSON", () => {
    expect(extractJsonText("```json\n" + schemaJson + "\n```")).toBe(schemaJson);
  });

  it("能校验合法 Schema 文本", () => {
    const result = parseSchemaText(schemaJson);
    expect(result.ok).toBe(true);
  });

  it("对非法 JSON 返回可读错误而非抛异常", () => {
    const result = parseSchemaText("这不是 JSON");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.details[0].message).toContain("合法 JSON");
  });
});
