import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CrudRenderer } from "@/components/preview/crud-renderer";
import { mockGenerateSchema } from "@/server/ai/mock-generator";

const schema = mockGenerateSchema("做一个任务管理应用", null);

const hoisted = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  records: [] as {
    id: string;
    entityKey: string;
    data: Record<string, unknown>;
    status: string;
    createdAt: string;
    updatedAt: string;
  }[],
}));

vi.mock("@/hooks/use-records", () => ({
  useRecords: () => ({
    records: hoisted.records,
    loading: false,
    error: null,
    create: hoisted.create,
    update: hoisted.update,
    remove: hoisted.remove,
    load: vi.fn(),
  }),
}));

afterEach(() => {
  cleanup();
  hoisted.create.mockReset();
  hoisted.update.mockReset();
});

describe("DynamicForm validation in CrudRenderer", () => {
  it("空表单点击提交时显示必填错误且不调用创建接口", async () => {
    hoisted.records = [];
    render(<CrudRenderer schema={schema} projectId="p1" refreshKey={0} onRecordsChange={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /新增记录/ }));

    expect(await screen.findByText("请填写任务标题")).toBeTruthy();
    expect(screen.getByLabelText(/任务标题/).getAttribute("aria-invalid")).toBe("true");
    expect(hoisted.create).not.toHaveBeenCalled();
  });

  it("只填非必填字段时仍阻止提交", async () => {
    hoisted.records = [];
    render(<CrudRenderer schema={schema} projectId="p1" refreshKey={0} onRecordsChange={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/任务说明/), { target: { value: "说明" } });
    fireEvent.click(screen.getByRole("button", { name: /新增记录/ }));

    expect(await screen.findByText("请填写任务标题")).toBeTruthy();
    expect(hoisted.create).not.toHaveBeenCalled();
  });

  it("合法表单提交后调用创建接口、清空表单并刷新列表与计数", async () => {
    const onRecordsChange = vi.fn();
    hoisted.records = [];
    hoisted.create.mockImplementation(async (data: Record<string, unknown>) => {
      const record = {
        id: "record-1",
        entityKey: "task",
        data,
        status: "active",
        createdAt: "2026-12-10T00:00:00.000Z",
        updatedAt: "2026-12-10T00:00:00.000Z",
      };
      hoisted.records = [record];
      return record;
    });
    render(<CrudRenderer schema={schema} projectId="p1" refreshKey={0} onRecordsChange={onRecordsChange} />);

    const titleInput = screen.getByLabelText(/任务标题/);
    fireEvent.change(titleInput, { target: { value: "验收任务" } });
    fireEvent.click(screen.getByRole("button", { name: /新增记录/ }));

    await waitFor(() => expect(hoisted.create).toHaveBeenCalledTimes(1));
    expect(hoisted.create.mock.calls[0][0].title).toBe("验收任务");
    await waitFor(() => expect(screen.getByText("验收任务")).toBeTruthy());
    await waitFor(() => expect(onRecordsChange).toHaveBeenCalledWith(1));
    await waitFor(() => expect(screen.queryByText("请填写任务标题")).toBeNull());
  });
});
