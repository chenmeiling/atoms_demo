import { describe, expect, it } from "vitest";
import { mockGenerateSchema } from "@/server/ai/mock-generator";
import {
  mapApiDetailsToFormErrors,
  requiredMessage,
  validateFormValues,
} from "@/schemas/record-form";

const schema = mockGenerateSchema("做一个任务管理应用", null);

describe("record form validation", () => {
  it("空表单返回所有必填字段错误，且不产生 payload", () => {
    const { errors, payload } = validateFormValues(schema, {});
    expect(errors.title).toBe("请填写任务标题");
    expect(errors.status).toBe("请选择状态");
    expect(payload).toEqual({});
  });

  it("只填非必填字段仍报必填错误", () => {
    const { errors, payload } = validateFormValues(schema, { description: "说明", priority: "high" });
    expect(errors.title).toBe("请填写任务标题");
    expect(payload).toEqual({});
  });

  it("合法表单返回可提交 payload，无错误", () => {
    const { errors, payload } = validateFormValues(schema, {
      title: "测试任务",
      description: "说明",
      status: "todo",
    });
    expect(errors).toEqual({});
    expect(payload.title).toBe("测试任务");
    expect(payload.status).toBe("todo");
  });

  it("必填文案按字段类型区分", () => {
    expect(requiredMessage({ type: "text", key: "title", label: "任务标题", required: true })).toBe("请填写任务标题");
    expect(
      requiredMessage({
        type: "select",
        key: "status",
        label: "状态",
        required: true,
        options: [{ value: "todo", label: "待开始" }, { value: "done", label: "已完成" }],
      }),
    ).toBe("请选择状态");
  });

  it("后端校验错误 details 映射为字段错误", () => {
    expect(
      mapApiDetailsToFormErrors([
        { path: "title", message: "任务标题不能为空" },
        { path: "data.status", message: "请选择有效选项" },
      ]),
    ).toEqual({ title: "任务标题不能为空", status: "请选择有效选项" });
  });
});
