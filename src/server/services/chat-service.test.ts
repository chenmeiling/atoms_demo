import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentDecision } from "@/schemas/agent-schema";
import { mockGenerateSchema } from "@/server/ai/mock-generator";

const hoisted = vi.hoisted(() => ({
  decision: null as AgentDecision | null,
  versions: [] as {
    id: string;
    projectId: string;
    version: number;
    appSchema: unknown;
    status: "DRAFT" | "ACTIVE" | "FAILED";
    validationError: string | null;
    createdAt: Date;
  }[],
  messages: [] as {
    id: string;
    projectId: string;
    role: "USER" | "ASSISTANT" | "SYSTEM";
    kind: "GENERATE" | "MODIFY" | "CHAT" | "ERROR";
    content: string;
    status: "PENDING" | "SUCCESS" | "ERROR";
    error: string | null;
    schemaVersionId: string | null;
    createdAt: Date;
  }[],
  projectUpdate: null as Record<string, unknown> | null,
}));

vi.mock("@/lib/db", () => {
  const db = {
    project: {
      findUnique: vi.fn(async () => ({
        id: "p1",
        name: "Demo",
        description: null,
        currentSchemaVersionId: "v1",
        currentSchemaVersion: {
          id: "v1",
          projectId: "p1",
          version: 1,
          appSchema: hoisted.versions[0]?.appSchema ?? mockGenerateSchema("生成任务管理应用", null),
          status: "ACTIVE",
          validationError: null,
          createdAt: new Date("2026-12-01T00:00:00.000Z"),
        },
        createdAt: new Date("2026-12-01T00:00:00.000Z"),
        updatedAt: new Date("2026-12-01T00:00:00.000Z"),
      })),
      update: vi.fn(async (args: { data: Record<string, unknown> }) => {
        hoisted.projectUpdate = args.data;
        return {};
      }),
    },
    appRecord: {
      findMany: vi.fn(async () => []),
    },
    message: {
      create: vi.fn(async (args: { data: Record<string, unknown> }) => {
        const message = {
          id: `m-${hoisted.messages.length + 1}`,
          projectId: "p1",
          role: args.data.role as "USER" | "ASSISTANT" | "SYSTEM",
          kind: args.data.kind as "GENERATE" | "MODIFY" | "CHAT" | "ERROR",
          content: String(args.data.content),
          status: args.data.status as "PENDING" | "SUCCESS" | "ERROR",
          error: (args.data.error as string | null) ?? null,
          schemaVersionId: (args.data.schemaVersionId as string | null) ?? null,
          createdAt: new Date("2026-12-10T00:00:00.000Z"),
        };
        hoisted.messages.push(message);
        return message;
      }),
    },
    schemaVersion: {
      findFirst: vi.fn(async () => hoisted.versions.at(-1) ?? null),
      create: vi.fn(async (args: { data: Record<string, unknown> }) => {
        const version = {
          id: `v-${hoisted.versions.length + 1}`,
          projectId: "p1",
          version: Number(args.data.version),
          appSchema: args.data.appSchema,
          status: args.data.status as "DRAFT" | "ACTIVE" | "FAILED",
          validationError: (args.data.validationError as string | null) ?? null,
          createdAt: new Date("2026-12-10T00:00:00.000Z"),
        };
        hoisted.versions.push(version);
        return version;
      }),
      updateMany: vi.fn(async () => {
        for (const version of hoisted.versions) {
          if (version.status === "ACTIVE") version.status = "DRAFT";
        }
        return { count: 1 };
      }),
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(db)),
  };
  return { db };
});

vi.mock("@/server/ai/generate-agent-decision", () => ({
  generateAgentDecision: vi.fn(async () => {
    if (hoisted.decision) return hoisted.decision;
    return {
      action: "chat",
      reply: "我已收到你的需求。",
    } as AgentDecision;
  }),
}));

import { handleChatMessage } from "@/server/services/chat-service";

describe("chat service schema generation", () => {
  beforeEach(() => {
    hoisted.decision = null;
    hoisted.versions = [{
      id: "v1",
      projectId: "p1",
      version: 1,
      appSchema: mockGenerateSchema("生成任务管理应用", null),
      status: "ACTIVE",
      validationError: null,
      createdAt: new Date("2026-12-01T00:00:00.000Z"),
    }];
    hoisted.messages = [];
    hoisted.projectUpdate = null;
  });

  it("客户线索管理请求创建新版本并写回 schemaVersionId", async () => {
    const result = await handleChatMessage("p1", { content: "帮我管理客户线索，要有公司、邮箱和跟进状态" });

    expect(result.action).toBe("schema_update");
    expect(result.schema?.app.title).toBe("客户线索管理");
    expect(result.schemaVersion?.version).toBe(2);
    expect(result.message.schemaVersionId).toBe("v-2");
    expect(result.message.content).toContain("客户线索管理");
    expect(result.message.content).not.toBe("我已收到你的需求。");
    expect(hoisted.versions).toHaveLength(2);
    expect(hoisted.projectUpdate?.name).toBeUndefined();
  });

  it("重命名与新增字段复合请求创建新版本并返回精确结果", async () => {
    const result = await handleChatMessage("p1", {
      content: "把应用名称改成‘周五验收任务板’，并增加一个‘验收备注’多行文本字段，保留原有任务及状态。",
    });

    expect(result.action).toBe("schema_update");
    expect(result.schema?.app.title).toBe("周五验收任务板");
    const field = result.schema?.entities[0].fields.find((item) => item.label === "验收备注");
    expect(field?.type).toBe("textarea");
    expect(result.schema?.views[0].columns).toContain(field?.key);
    expect(result.schemaVersion?.version).toBe(2);
    expect(result.message.schemaVersionId).toBe("v-2");
    expect(result.message.content).toContain("周五验收任务板");
    expect(hoisted.versions).toHaveLength(2);
    expect(hoisted.versions[1].status).toBe("ACTIVE");
    expect(hoisted.versions[0].status).toBe("DRAFT");
    expect(hoisted.projectUpdate?.name).toBe("周五验收任务板");
  });

  it("模型只返回确认语时兜底生成，不作为成功 chat 处理", async () => {
    hoisted.decision = { action: "chat", reply: "我已收到你的需求。" };

    const result = await handleChatMessage("p1", { content: "生成任务管理应用" });

    expect(result.action).toBe("schema_update");
    expect(result.schemaVersion).not.toBeNull();
    expect(result.message.schemaVersionId).not.toBeNull();
    expect(result.message.content).not.toBe("我已收到你的需求。");
  });

  it("中文引号复合指令创建版本并返回一致的项目标题与字段", async () => {
    const result = await handleChatMessage("p1", {
      content: "把应用名称改成“周五验收任务板”，并增加一个“验收备注”多行文本字段，保留原有任务及状态。",
    });

    expect(result.action).toBe("schema_update");
    expect(result.schema?.app.title).toBe("周五验收任务板");
    expect(result.schema?.entities[0].fields.find((item) => item.label === "验收备注")?.type).toBe("textarea");
    expect(result.schemaVersion?.version).toBe(2);
    expect(result.message.schemaVersionId).toBe("v-2");
    expect(hoisted.projectUpdate?.name).toBe("周五验收任务板");
    expect(hoisted.versions).toHaveLength(2);
    expect(hoisted.versions[1].status).toBe("ACTIVE");
  });

  it("字段名不匹配时拒绝成功且不创建版本", async () => {
    hoisted.decision = {
      action: "schema_update",
      schema: mockGenerateSchema("增加一个‘备注’字段", hoisted.versions[0].appSchema as never),
      reply: "",
    };

    const result = await handleChatMessage("p1", {
      content: "增加一个“验收备注”多行文本字段",
    });

    expect(result.action).toBe("chat");
    expect(result.schemaVersion).toBeNull();
    expect(result.message.schemaVersionId).toBeNull();
    expect(result.error).toContain("验收备注");
    expect(hoisted.versions).toHaveLength(1);
  });

  it("2048 游戏请求创建内置游戏版本，不再是能力边界提示", async () => {
    const result = await handleChatMessage("p1", {
      content: "请使用 React 生成一个可直接运行的 2048 小游戏，支持方向键移动和分数统计",
    });

    expect(result.action).toBe("schema_update");
    expect(result.schema?.app.pageType).toBe("game_2048");
    expect(result.schemaVersion?.version).toBe(2);
    expect(result.message.schemaVersionId).toBe("v-2");
    expect(result.message.content).toContain("2048");
    expect(hoisted.versions).toHaveLength(2);
  });
});
