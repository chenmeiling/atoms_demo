import { describe, expect, it } from "vitest";
import { buildMockAgentDecision, parseFieldValues } from "@/server/ai/intent-parser";
import { mockGenerateSchema } from "@/server/ai/mock-generator";

const baseSchema = mockGenerateSchema("做一个任务管理应用", null);
const schemaWithRemark = mockGenerateSchema("增加一个备注字段", baseSchema);

describe("intent parser", () => {
  it("把带备注等业务字段值的请求识别为 record_create，而不是 schema_update", () => {
    const decision = buildMockAgentDecision(
      "在 v3 新增一条带备注的记录，任务标题：验证 v3 备注任务，任务说明：联调说明，截止日期：2026-12-20，优先级：高，状态：待开始，备注：测试备注",
      schemaWithRemark,
    );
    expect(decision.action).toBe("record_create");
    expect(decision.schema).toBeUndefined();
    expect(decision.data?.title).toBe("验证 v3 备注任务");
    expect(decision.data?.remark).toBe("测试备注");
    expect(decision.data?.status).toBe("todo");
  });

  it("把 2048 游戏请求识别为 unsupported_capability，且不生成 Schema", () => {
    for (const schema of [null, baseSchema]) {
      const decision = buildMockAgentDecision(
        "请使用 React 生成一个可直接运行的 2048 小游戏，支持方向键移动、相同数字合并、分数统计和重新开始，并提供可交互",
        schema,
      );
      expect(decision.action).toBe("unsupported_capability");
      expect(decision.schema).toBeUndefined();
      expect(decision.reply).toContain("暂不支持");
      expect(decision.reply).toContain("结构化数据应用");
    }
  });

  it("普通任务管理请求仍正常生成 Schema", () => {
    const decision = buildMockAgentDecision("做一个任务管理应用，包含标题、说明、截止日期和状态字段", null);
    expect(decision.action).toBe("schema_update");
    expect(decision.schema).toBeDefined();
    expect(decision.schema?.entities[0].key).toBe("task");
  });

  it("只有明确新增字段时才生成新版本", () => {
    const decision = buildMockAgentDecision("增加一个字段", baseSchema);
    expect(decision.action).toBe("schema_update");
    expect(decision.schema).toBeDefined();
  });

  it("把状态、标题和备注修改识别为 record_update", () => {
    const decision = buildMockAgentDecision(
      "修改任务标题：测试记录，备注：新的备注，状态改为已完成",
      schemaWithRemark,
    );
    expect(decision.action).toBe("record_update");
    expect(decision.schema).toBeUndefined();
    expect(decision.match?.title).toBe("测试记录");
    expect(decision.data?.title).toBe("测试记录");
    expect(decision.data?.remark).toBe("新的备注");
    expect(decision.status).toBe("done");
  });

  it("把删除记录识别为 record_delete", () => {
    const decision = buildMockAgentDecision("删除任务标题：测试记录", baseSchema);
    expect(decision.action).toBe("record_delete");
    expect(decision.schema).toBeUndefined();
    expect(decision.match?.title).toBe("测试记录");
  });

  it("只解析当前 Schema 中存在的字段", () => {
    const data = parseFieldValues("标题：测试记录，备注：测试备注，未知字段：忽略", baseSchema);
    expect(data).toEqual({ title: "测试记录" });
  });
});
