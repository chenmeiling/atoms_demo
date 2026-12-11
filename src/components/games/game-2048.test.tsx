import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Game2048 } from "@/components/games/game-2048";

const BEST_SCORE_KEY = "atoms-demo-2048-best";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function tileValues(container: HTMLElement): number[] {
  return Array.from(container.querySelectorAll("[data-row]")).map((node) => Number(node.textContent || 0));
}

function scoreText(): string {
  return screen.getByText(/^分数/).textContent ?? "";
}

function bestText(): string {
  return screen.getByText(/^最高分/).textContent ?? "";
}

describe("Game2048 component", () => {
  it("渲染 16 个格子、分数和重开按钮", () => {
    const { container } = render(<Game2048 />);
    expect(container.querySelectorAll("[data-row]")).toHaveLength(16);
    expect(screen.getByText(/^分数/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /重新开始/ })).toBeTruthy();
  });

  it("方向键可移动棋盘，无效方向不改变棋盘", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { container } = render(<Game2048 />);
    const before = tileValues(container);

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    const afterLeft = tileValues(container);
    expect(afterLeft).not.toEqual(before);

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(tileValues(container)).toEqual(afterLeft);
  });

  it("重新开始后棋盘重置、当前分数归零，最高分保留", () => {
    window.localStorage.setItem(BEST_SCORE_KEY, "4200");
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { container } = render(<Game2048 />);

    expect(bestText()).toContain("4200");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(scoreText()).not.toBe("分数 0");

    fireEvent.click(screen.getByRole("button", { name: /重新开始/ }));

    expect(tileValues(container).filter((value) => value !== 0)).toHaveLength(2);
    expect(scoreText()).toContain("0");
    expect(bestText()).toContain("4200");
    expect(window.localStorage.getItem(BEST_SCORE_KEY)).toBe("4200");
  });

  it("刷新（卸载重挂载）后棋盘与当前分数重置，最高分保留", () => {
    window.localStorage.setItem(BEST_SCORE_KEY, "4200");
    vi.spyOn(Math, "random").mockReturnValue(0);
    const first = render(<Game2048 />);

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(scoreText()).not.toBe("分数 0");
    first.unmount();

    const second = render(<Game2048 />);
    expect(tileValues(second.container).filter((value) => value !== 0)).toHaveLength(2);
    expect(scoreText()).toContain("0");
    expect(bestText()).toContain("4200");
    expect(window.localStorage.getItem(BEST_SCORE_KEY)).toBe("4200");
  });

  it("得分超过历史最高分时更新 localStorage 中的最高分", () => {
    window.localStorage.setItem(BEST_SCORE_KEY, "0");
    vi.spyOn(Math, "random").mockReturnValue(0);
    render(<Game2048 />);

    fireEvent.keyDown(window, { key: "ArrowLeft" });

    expect(Number(window.localStorage.getItem(BEST_SCORE_KEY))).toBeGreaterThan(0);
  });

  it("刷新与重开后没有旧棋盘残留、异常方块或控制台错误", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    window.localStorage.setItem(BEST_SCORE_KEY, "4200");
    vi.spyOn(Math, "random").mockReturnValue(0);
    const first = render(<Game2048 />);

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    first.unmount();

    const second = render(<Game2048 />);
    const tiles = tileValues(second.container);
    expect(tiles).toHaveLength(16);
    expect(tiles.every((value) => value === 0 || value === 2 || value === 4)).toBe(true);
    expect(tiles.filter((value) => value !== 0)).toHaveLength(2);
    expect(scoreText()).toContain("0");
    expect(bestText()).toContain("4200");
    expect(errorSpy).not.toHaveBeenCalled();
  });
});
