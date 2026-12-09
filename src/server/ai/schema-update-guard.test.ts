import { describe, expect, it } from "vitest";
import { parseAppSchema, type AppSchema } from "@/schemas/app-schema";
import { mockGenerateSchema } from "@/server/ai/mock-generator";
import { validateAndMergeSchemaUpdate } from "@/server/ai/schema-update-guard";

const baseSchema = () => mockGenerateSchema("做一个任务管理应用", null);

function pollutedSchema(current: AppSchema, title: string): AppSchema {
  const candidate = JSON.parse(JSON.stringify(current)) as AppSchema;
  candidate.app.title = title;
  candidate.entities[0].fields.push({
    type: "textarea",
    key: "remark",
    label: "备注",
    placeholder: "补充额外信息",
    required: false,
  });
  candidate.views[0].columns.push("remark");
  return candidate;
}

describe("schema update guard", () => {
  it("给任务增加一个‘备注’字段不得修改 app.title 或描述", () => {
    const current = baseSchema();
    const prompt = "给任务增加一个‘备注’字段，使用多行文本，非必填。注意不是改任务名称";
    const decisionSchema = mockGenerateSchema(prompt, current);
    const result = validateAndMergeSchemaUpdate(prompt, current, decisionSchema);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.schema.app.title).toBe(current.app.title);
    expect(result.schema.app.description).toBe(current.app.description);
    expect(result.schema.entities[0].name).toBe(current.entities[0].name);
    const remark = result.schema.entities[0].fields.find((field) => field.key === "remark");
    expect(remark).toMatchObject({
      type: "textarea",
      label: "备注",
      placeholder: "补充额外信息",
      required: false,
    });
    expect(result.schema.views[0].columns).toContain("remark");
    expect(parseAppSchema(result.schema).success).toBe(true);
  });

  it("把应用名称改成任务管理 Demo 才允许修改 app.title", () => {
    const current = baseSchema();
    const prompt = "把应用名称改成任务管理 Demo";
    const decisionSchema = pollutedSchema(current, "任务管理 Demo");
    const result = validateAndMergeSchemaUpdate(prompt, current, decisionSchema);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.schema.app.title).toBe("任务管理 Demo");
    expect(result.schema.entities[0].name).toBe(current.entities[0].name);
  });

  it("AI 把 app.title 改成新增字段 label 时拒绝并回退当前 Schema", () => {
    const current = baseSchema();
    const prompt = "给任务增加一个‘备注’字段";
    const decisionSchema = pollutedSchema(current, "备注");
    const result = validateAndMergeSchemaUpdate(prompt, current, decisionSchema);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toContain("备注");
    expect(result.reason).toContain("拒绝");
  });

  it("新增 textarea 字段后表单字段与列表列都能正确渲染", () => {
    const current = baseSchema();
    const prompt = "给任务增加一个‘备注’字段，使用多行文本，非必填";
    const decisionSchema = mockGenerateSchema(prompt, current);
    const result = validateAndMergeSchemaUpdate(prompt, current, decisionSchema);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const field = result.schema.entities[0].fields.find((item) => item.key === "remark");
    expect(field?.type).toBe("textarea");
    expect(result.schema.views[0].columns).toContain("remark");
    expect(parseAppSchema(result.schema).success).toBe(true);
  });
});
