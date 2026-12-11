import { describe, expect, it } from "vitest";
import {
  extractAddedFieldSpec,
  extractAllAddedFieldLabels,
  extractAppRenameTarget,
  hasRenameIntent,
  toSnakeCaseKey,
} from "@/server/ai/instruction-parser";

describe("instruction parser", () => {
  const cases: [string, string][] = [
    ["中文双引号", "把应用名称改成“周五验收任务板”"],
    ["中文单引号", "把应用名称改成‘周五验收任务板’"],
    ["英文双引号", '把应用名称改成"周五验收任务板"'],
    ["英文单引号", "把应用名称改成'周五验收任务板'"],
    ["书名号", "把应用名称改成《周五验收任务板》"],
    ["日式引号", "把应用名称改成「周五验收任务板」"],
  ];

  for (const [label, prompt] of cases) {
    it(`精确提取${label}中的应用目标名`, () => {
      expect(extractAppRenameTarget(prompt)).toBe("周五验收任务板");
    });
  }

  it("无引号目标名也能提取且保留空格", () => {
    expect(extractAppRenameTarget("把应用名称改成任务管理 Demo")).toBe("任务管理 Demo");
  });

  it("兼容改成/改为/修改为/重命名为/名称改为等句式", () => {
    for (const prompt of [
      "把应用名称改成“周五验收任务板”",
      "把应用名称改为“周五验收任务板”",
      "把应用名称修改为“周五验收任务板”",
      "把应用名称重命名为“周五验收任务板”",
      "名称改为“周五验收任务板”",
      "重命名应用为“周五验收任务板”",
    ]) {
      expect(extractAppRenameTarget(prompt)).toBe("周五验收任务板");
    }
  });

  it("六种引号下复合指令的应用名与字段名分别提取、互不污染", () => {
    const opens = ["“", "‘", '"', "'", "《", "「"];
    const closes = ["”", "’", '"', "'", "》", "」"];
    for (let index = 0; index < opens.length; index += 1) {
      const open = opens[index];
      const close = closes[index];
      const prompt = `把应用名称改成${open}周五验收任务板${close}，并增加一个${open}验收备注${close}多行文本字段，保留原有任务及状态。`;
      expect(extractAppRenameTarget(prompt)).toBe("周五验收任务板");
      expect(extractAddedFieldSpec(prompt)?.label).toBe("验收备注");
      expect(extractAllAddedFieldLabels(prompt)).toEqual(["验收备注"]);
    }
  });

  it("字段名完整保留业务前缀，正确识别多行文本与非必填", () => {
    expect(extractAddedFieldSpec("增加一个‘验收备注’多行文本字段，非必填")).toEqual({
      label: "验收备注",
      multiline: true,
      optional: true,
    });
    expect(toSnakeCaseKey("验收备注")).toBe("acceptance_remark");
  });

  it("无明确重命名时不误取字段名作为应用名", () => {
    expect(extractAppRenameTarget("增加一个‘验收备注’字段")).toBeNull();
  });

  it("精确保留中文/英文括号、数字、英文、空格、单双连字符并去除外层引号", () => {
    for (const prompt of [
      '把应用名称改成 “新增支持2048-整体回归（1211）”',
      '把应用名称改成"新增支持2048--整体回归(1211) Demo"',
      "把应用名称改成“Demo--QA v2.1（回归）”",
    ]) {
      expect(extractAppRenameTarget(prompt)).toMatch(/^[^"'“”‘’《》「」]+$/);
    }
    expect(extractAppRenameTarget('把应用名称改成 “新增支持2048-整体回归（1211）”'))
      .toBe("新增支持2048-整体回归（1211）");
    expect(extractAppRenameTarget('把应用名称改成"新增支持2048--整体回归(1211) Demo"'))
      .toBe("新增支持2048--整体回归(1211) Demo");
  });

  it("不把并增加一个等指令残片写入目标名称", () => {
    expect(extractAppRenameTarget("把应用名称改成“回归看板”，并增加一个“验收备注”字段"))
      .toBe("回归看板");
    expect(extractAppRenameTarget("把应用名称改成 回归看板，并增加一个验收备注字段"))
      .toBe("回归看板");
  });

  it("只有重命名句式但目标为空时仍识别为重命名意图", () => {
    expect(hasRenameIntent("把应用名称改成")).toBe(true);
    expect(extractAppRenameTarget("把应用名称改成")).toBeNull();
    expect(hasRenameIntent("增加一个验收备注字段")).toBe(false);
  });
});
