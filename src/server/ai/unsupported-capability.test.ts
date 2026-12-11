import { describe, expect, it } from "vitest";
import { detectUnsupportedCapability, UNSUPPORTED_CAPABILITY_REPLY } from "@/server/ai/unsupported-capability";

describe("unsupported capability detection", () => {
  it("识别游戏、棋盘、动画、Canvas、拖拽、自定义组件和完整网页应用", () => {
    const prompts = [
      "做一个贪吃蛇游戏页面",
      "生成一个棋盘界面",
      "用 Canvas 画动画特效",
      "实现拖拽排序功能",
      "写一个自定义 React 组件",
      "生成一个完整网页应用",
    ];
    for (const prompt of prompts) {
      expect(detectUnsupportedCapability(prompt)).toBe(true);
    }
  });

  it("不会误判普通结构化数据应用请求", () => {
    const prompts = [
      "做一个任务管理应用，包含标题和状态字段",
      "增加一个备注字段，使用多行文本，非必填",
      "新增一条记录，任务标题：验证，状态：待开始",
      "把应用名称改成任务管理 Demo",
      "统计当前有多少条记录",
    ];
    for (const prompt of prompts) {
      expect(detectUnsupportedCapability(prompt)).toBe(false);
    }
  });

  it("2048 请求不再被能力边界拦截", () => {
    expect(detectUnsupportedCapability("请使用 React 生成一个可直接运行的 2048 小游戏")).toBe(false);
  });

  it("提供明确的用户可见提示", () => {
    expect(UNSUPPORTED_CAPABILITY_REPLY).toContain("表单、列表、字段、状态和版本管理");
    expect(UNSUPPORTED_CAPABILITY_REPLY).toContain("2048");
  });
});
