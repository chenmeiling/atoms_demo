import { describe, expect, it } from "vitest";
import {
  addRandomTile,
  createInitialBoard,
  hasMoves,
  hasWon,
  moveBoard,
  type Board,
} from "@/lib/game-2048";

const board = (rows: number[][]): Board => rows.map((row) => [...row]);

describe("2048 game logic", () => {
  it("四个方向都能移动", () => {
    const initial = board([
      [0, 0, 0, 0],
      [0, 2, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
    for (const direction of ["left", "right", "up", "down"] as const) {
      const result = moveBoard(initial, direction);
      expect(result.moved).toBe(true);
      expect(result.board.flat().filter((value) => value !== 0)).toHaveLength(1);
    }
  });

  it("两个 2 合成 4 并加 4 分", () => {
    const result = moveBoard(board([
      [2, 2, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]), "left");
    expect(result.board[0]).toEqual([4, 0, 0, 0]);
    expect(result.gained).toBe(4);
  });

  it("一行四个 2 向左只合成两个 4，不连锁成 8", () => {
    const result = moveBoard(board([
      [2, 2, 2, 2],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]), "left");
    expect(result.board[0]).toEqual([4, 4, 0, 0]);
    expect(result.gained).toBe(8);
  });

  it("无效方向不改变棋盘、不计分，也不应新增方块", () => {
    const current = board([
      [2, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
    const result = moveBoard(current, "left");
    expect(result.moved).toBe(false);
    expect(result.gained).toBe(0);
    expect(result.board).toEqual(current);
  });

  it("向上合并与向下合并同样遵守单次合并规则", () => {
    const column = board([
      [2, 0, 0, 0],
      [2, 0, 0, 0],
      [2, 0, 0, 0],
      [2, 0, 0, 0],
    ]);
    expect(moveBoard(column, "up").board.map((row) => row[0])).toEqual([4, 4, 0, 0]);
    expect(moveBoard(column, "down").board.map((row) => row[0])).toEqual([0, 0, 4, 4]);
  });

  it("初始棋盘有两枚 2 或 4 的方块", () => {
    const initial = createInitialBoard(() => 0);
    const tiles = initial.flat().filter((value) => value !== 0);
    expect(tiles).toHaveLength(2);
    expect(tiles.every((value) => value === 2 || value === 4)).toBe(true);
  });

  it("有效移动后才新增一枚方块", () => {
    const current = board([
      [2, 2, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
    const merged = moveBoard(current, "left");
    expect(addRandomTile(merged.board, () => 0).flat().filter((value) => value !== 0)).toHaveLength(2);
  });

  it("胜利与结束判定", () => {
    expect(hasWon(board([
      [2048, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]))).toBe(true);
    expect(hasMoves(board([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ]))).toBe(false);
  });
});
