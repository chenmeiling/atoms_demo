export type Direction = "left" | "right" | "up" | "down";
export type Board = number[][];

const SIZE = 4;

function emptyBoard(): Board {
  return Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => 0));
}

function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

export function addRandomTile(board: Board, random: () => number = Math.random): Board {
  const empty: { row: number; col: number }[] = [];
  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      if (board[row][col] === 0) empty.push({ row, col });
    }
  }
  if (empty.length === 0) return cloneBoard(board);
  const target = empty[Math.floor(random() * empty.length) % empty.length];
  const next = cloneBoard(board);
  next[target.row][target.col] = random() < 0.9 ? 2 : 4;
  return next;
}

export function createInitialBoard(random: () => number = Math.random): Board {
  return addRandomTile(addRandomTile(emptyBoard(), random), random);
}

function mergeLine(line: number[]): { line: number[]; gained: number } {
  const tiles = line.filter((value) => value !== 0);
  const merged: number[] = [];
  let gained = 0;

  for (let index = 0; index < tiles.length;) {
    if (index + 1 < tiles.length && tiles[index] === tiles[index + 1]) {
      const value = tiles[index] * 2;
      merged.push(value);
      gained += value;
      index += 2;
    } else {
      merged.push(tiles[index]);
      index += 1;
    }
  }

  while (merged.length < SIZE) merged.push(0);
  return { line: merged, gained };
}

function transpose(board: Board): Board {
  return board[0].map((_, col) => board.map((row) => row[col]));
}

function reverseRows(board: Board): Board {
  return board.map((row) => [...row].reverse());
}

function orient(board: Board, direction: Direction): Board {
  if (direction === "left") return cloneBoard(board);
  if (direction === "right") return reverseRows(board);
  if (direction === "up") return transpose(board);
  return reverseRows(transpose(board));
}

function restore(board: Board, direction: Direction): Board {
  if (direction === "left") return board;
  if (direction === "right") return reverseRows(board);
  if (direction === "up") return transpose(board);
  return transpose(reverseRows(board));
}

export interface MoveResult {
  board: Board;
  gained: number;
  moved: boolean;
}

export function moveBoard(board: Board, direction: Direction): MoveResult {
  const oriented = orient(board, direction);
  let gained = 0;
  const merged = oriented.map((row) => {
    const result = mergeLine(row);
    gained += result.gained;
    return result.line;
  });
  const next = restore(merged, direction);
  const moved = next.some((row, rowIndex) =>
    row.some((value, colIndex) => value !== board[rowIndex][colIndex]),
  );
  return { board: next, gained, moved };
}

export function hasWon(board: Board): boolean {
  return board.some((row) => row.some((value) => value >= 2048));
}

export function hasMoves(board: Board): boolean {
  if (board.some((row) => row.includes(0))) return true;
  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const current = board[row][col];
      if (col + 1 < SIZE && current === board[row][col + 1]) return true;
      if (row + 1 < SIZE && current === board[row + 1][col]) return true;
    }
  }
  return false;
}
