"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  addRandomTile,
  createInitialBoard,
  hasMoves,
  hasWon,
  moveBoard,
  type Board,
  type Direction,
} from "@/lib/game-2048";

const BEST_SCORE_KEY = "atoms-demo-2048-best";

const TILE_COLORS: Record<number, string> = {
  0: "bg-slate-100 text-transparent",
  2: "bg-slate-200 text-slate-700",
  4: "bg-amber-100 text-amber-900",
  8: "bg-orange-200 text-orange-900",
  16: "bg-orange-300 text-white",
  32: "bg-rose-300 text-white",
  64: "bg-rose-400 text-white",
  128: "bg-amber-300 text-amber-950",
  256: "bg-amber-400 text-white",
  512: "bg-yellow-500 text-white",
  1024: "bg-emerald-500 text-white",
  2048: "bg-indigo-600 text-white",
};

function readBestScore(): number {
  if (typeof window === "undefined") return 0;
  const value = Number(window.localStorage.getItem(BEST_SCORE_KEY));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function Game2048() {
  const [board, setBoard] = useState<Board>(() => createInitialBoard());
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBestScore);
  const [won, setWon] = useState(false);
  const [lost, setLost] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const move = useCallback((direction: Direction) => {
    setBoard((current) => {
      const result = moveBoard(current, direction);
      if (!result.moved) return current;
      const next = addRandomTile(result.board);
      setScore((value) => {
        const updated = value + result.gained;
        setBest((previous) => {
          if (updated <= previous) return previous;
          if (typeof window !== "undefined") window.localStorage.setItem(BEST_SCORE_KEY, String(updated));
          return updated;
        });
        return updated;
      });
      if (hasWon(next)) setWon(true);
      if (!hasMoves(next)) setLost(true);
      return next;
    });
  }, []);

  const restart = useCallback(() => {
    setBoard(createInitialBoard());
    setScore(0);
    setWon(false);
    setLost(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const map: Record<string, Direction> = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
      };
      const direction = map[event.key];
      if (!direction) return;
      event.preventDefault();
      move(direction);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [move]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/70 bg-white/70 p-4 shadow-card">
        <div className="flex gap-4 text-sm">
          <span className="text-slate-600">分数 <strong className="text-slate-900">{score}</strong></span>
          <span className="text-slate-600">最高分 <strong className="text-slate-900">{best}</strong></span>
        </div>
        <Button type="button" variant="outline" onClick={restart}>
          <RotateCcw className="mr-1 h-4 w-4" />
          重新开始
        </Button>
      </div>

      {won ? (
        <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          <Trophy className="h-4 w-4" /> 已达 2048，可以继续移动挑战更高分。
        </p>
      ) : null}
      {lost ? (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          游戏结束，没有可移动方向了。点击「重新开始」再来一局。
        </p>
      ) : null}

      <div
        className="grid max-w-md grid-cols-4 gap-2 rounded-2xl bg-slate-300 p-3 shadow-soft"
        onTouchStart={(event) => {
          const touch = event.touches[0];
          touchStart.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          if (!start) return;
          const touch = event.changedTouches[0];
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          touchStart.current = null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
          else move(dy > 0 ? "down" : "up");
        }}
      >
        {board.flatMap((row, rowIndex) =>
          row.map((value, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              data-row={rowIndex}
              data-col={colIndex}
              className={`flex aspect-square items-center justify-center rounded-lg text-xl font-bold ${TILE_COLORS[value] ?? "bg-indigo-600 text-white"}`}
            >
              {value === 0 ? "" : value}
            </div>
          )),
        )}
      </div>

      <div className="grid max-w-md grid-cols-3 gap-2 md:hidden">
        <span />
        <Button type="button" variant="outline" onClick={() => move("up")}>↑</Button>
        <span />
        <Button type="button" variant="outline" onClick={() => move("left")}>←</Button>
        <Button type="button" variant="outline" onClick={() => move("down")}>↓</Button>
        <Button type="button" variant="outline" onClick={() => move("right")}>→</Button>
      </div>

      <p className="text-xs text-muted-foreground">桌面端使用方向键；移动端可滑动棋盘或点击方向按钮。</p>
      <p className="text-xs text-muted-foreground">刷新页面或点击「重新开始」会重置当前对局与分数；最高分会保留。</p>
    </div>
  );
}
