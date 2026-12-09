import { describe, expect, it } from "vitest";
import { parseAppSchema } from "@/schemas/app-schema";

const validSchema = {
  version: 1,
  app: { title: "任务管理", description: "管理日常任务" },
  entities: [{
    key: "task",
    name: "任务",
    primaryField: "title",
    statusField: "status",
    fields: [
      { type: "text", key: "title", label: "任务标题", required: true },
      { type: "date", key: "due_date", label: "截止日期", required: false },
      {
        type: "select",
        key: "status",
        label: "状态",
        required: true,
        options: [
          { value: "todo", label: "待开始" },
          { value: "done", label: "已完成" },
        ],
      },
    ],
  }],
  views: [{ type: "crudList", entityKey: "task", title: "任务列表", columns: ["title", "status"] }],
};

describe("appSchema", () => {
  it("接受符合约束的 Schema", () => {
    expect(parseAppSchema(validSchema).success).toBe(true);
  });

  it("拒绝不存在的 statusField", () => {
    const result = parseAppSchema({
      ...validSchema,
      entities: [{ ...validSchema.entities[0], statusField: "missing" }],
    });
    expect(result.success).toBe(false);
  });

  it("拒绝未知字段，防止注入扩展属性", () => {
    const result = parseAppSchema({ ...validSchema, script: "alert(1)" });
    expect(result.success).toBe(false);
  });

  it("拒绝视图中引用不存在的列", () => {
    const result = parseAppSchema({
      ...validSchema,
      views: [{ ...validSchema.views[0], columns: ["title", "notExist"] }],
    });
    expect(result.success).toBe(false);
  });
});
