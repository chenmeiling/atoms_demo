import type { AppSchema } from "@/schemas/app-schema";

export function createGame2048Schema(title?: string): AppSchema {
  const appTitle = title?.trim() || "2048 小游戏";
  return {
    version: 1,
    app: {
      title: appTitle,
      description: "方向键合并相同数字，目标 2048",
      pageType: "game_2048",
    },
    entities: [{
      key: "game_2048",
      name: "游戏",
      primaryField: "score",
      fields: [
        { type: "number", key: "score", label: "分数", required: false, min: 0 },
        { type: "number", key: "best", label: "最高分", required: false, min: 0 },
      ],
    }],
    views: [{
      type: "crudList",
      entityKey: "game_2048",
      title: title?.trim() ? `${appTitle}列表` : "2048 游戏",
      columns: ["score", "best"],
    }],
  };
}

export function isGame2048Request(prompt: string): boolean {
  return /2048/i.test(prompt);
}
