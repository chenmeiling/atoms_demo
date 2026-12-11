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

  it("字段操作不会把字段名误写为应用名", () => {
    const current = mockGenerateSchema("做一个任务管理应用", null);
    const modified = mockGenerateSchema("给任务增加一个‘备注’字段，使用多行文本，非必填。注意不是改任务名称", current);
    expect(modified.app.title).toBe(current.app.title);
    expect(modified.entities[0].name).toBe(current.entities[0].name);
    expect(modified.entities[0].fields.find((field) => field.key === "remark")).toMatchObject({
      type: "textarea",
      label: "备注",
      placeholder: "补充额外信息",
      required: false,
    });
  });

  it("明确重命名应用时才修改 app.title", () => {
    const current = mockGenerateSchema("做一个任务管理应用", null);
    const renamed = mockGenerateSchema("把应用名称改成任务管理 Demo", current);
    expect(renamed.app.title).toBe("任务管理 Demo");
    expect(renamed.entities[0].name).toBe(current.entities[0].name);
  });

  it("重命名与新增指定字段同时发生时两者都完整落地", () => {
    const current = mockGenerateSchema("做一个 HR复测待办应用", null);
    const modified = mockGenerateSchema(
      "把应用名称改成‘周五验收任务板’，并增加一个‘验收备注’多行文本字段，保留原有任务及状态。",
      current,
    );

    expect(modified.app.title).toBe("周五验收任务板");
    expect(modified.app.description).toBe(current.app.description);
    expect(modified.entities[0].name).toBe(current.entities[0].name);
    const field = modified.entities[0].fields.find((item) => item.label === "验收备注");
    expect(field).toMatchObject({ type: "textarea", required: false });
    expect(field?.key).toMatch(/^[a-z][a-z0-9_]*$/);
    expect(modified.views[0].columns).toContain(field?.key);
    expect(parseAppSchema(modified).success).toBe(true);
  });
});
