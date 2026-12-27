import type { CellCoord, Difficulty, Grid, NotesGrid, SmartHint } from '../types/sudoku';

export const DIFFICULTY_CLUES: Record<Difficulty, number> = {
  easy: 44,
  medium: 36,
  hard: 30,
  expert: 26,
  master: 23,
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Dễ (Easy)',
  medium: 'Trung bình (Medium)',
  hard: 'Khó (Hard)',
  expert: 'Chuyên gia (Expert)',
  master: 'Ác mộng (Master)',
};

export function createEmptyGrid(): Grid {
  return Array.from({ length: 9 }, () => Array<number>(9).fill(0));
}

export function createEmptyNotesGrid(): NotesGrid {
  return Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => [] as number[]),
  );
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => [...row]);
}

export function cloneNotesGrid(notes: NotesGrid): NotesGrid {
  return notes.map((row) => row.map((cell) => [...cell]));
}

export function shuffle<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function isValidPlacement(grid: Grid, r: number, c: number, num: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (grid[r][i] === num || grid[i][c] === num) return false;
  }
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (grid[br + i][bc + j] === num) return false;
    }
  }
  return true;
}

export function findBestEmptyCell(
  grid: Grid,
): { r: number; c: number; cands: number[] } | null {
  let best: { r: number; c: number; cands: number[] } | null = null;
  let minCandidates = 10;

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) {
        const cands: number[] = [];
        for (let n = 1; n <= 9; n++) {
          if (isValidPlacement(grid, r, c, n)) cands.push(n);
        }
        if (cands.length === 0) return { r, c, cands: [] };
        if (cands.length < minCandidates) {
          minCandidates = cands.length;
          best = { r, c, cands };
          if (minCandidates === 1) return best;
        }
      }
    }
  }
  return best;
}

export function solveSudoku(
  grid: Grid,
  randomize = false,
  rng: () => number = Math.random,
): boolean {
  const cell = findBestEmptyCell(grid);
  if (!cell) return true;
  if (cell.cands.length === 0) return false;
  const nums = randomize ? shuffle(cell.cands, rng) : cell.cands;

  for (const n of nums) {
    grid[cell.r][cell.c] = n;
    if (solveSudoku(grid, randomize, rng)) return true;
    grid[cell.r][cell.c] = 0;
  }
  return false;
}

export function countSolutions(grid: Grid, limit = 2): number {
  const cell = findBestEmptyCell(grid);
  if (!cell) return 1;
  if (cell.cands.length === 0) return 0;

  let count = 0;
  for (const n of cell.cands) {
    grid[cell.r][cell.c] = n;
    count += countSolutions(grid, limit - count);
    grid[cell.r][cell.c] = 0;
    if (count >= limit) return count;
  }
  return count;
}

export function generatePuzzle(
  difficulty: Difficulty = 'medium',
  rng: () => number = Math.random,
): { puzzle: Grid; solution: Grid } {
  const solution = createEmptyGrid();
  solveSudoku(solution, true, rng);

  const puzzle = cloneGrid(solution);
  const targetClues = DIFFICULTY_CLUES[difficulty] ?? 36;
  const positions = shuffle(
    Array.from({ length: 81 }, (_, i) => i),
    rng,
  );
  let clues = 81;

  for (const pos of positions) {
    if (clues <= targetClues) break;
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;

    const testGrid = cloneGrid(puzzle);
    if (countSolutions(testGrid, 2) !== 1) {
      puzzle[r][c] = backup;
    } else {
      clues--;
    }
  }

  return { puzzle, solution };
}

export function getConflicts(grid: Grid, r: number, c: number, num: number): CellCoord[] {
  if (!num) return [];
  const conflicts: CellCoord[] = [];
  const seen = new Set<string>();

  const add = (rr: number, cc: number) => {
    if (rr === r && cc === c) return;
    const key = `${rr}-${cc}`;
    if (!seen.has(key)) {
      seen.add(key);
      conflicts.push({ r: rr, c: cc });
    }
  };

  for (let i = 0; i < 9; i++) {
    if (grid[r][i] === num) add(r, i);
    if (grid[i][c] === num) add(i, c);
  }

  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (grid[br + i][bc + j] === num) add(br + i, bc + j);
    }
  }

  return conflicts;
}

export function getCandidates(grid: Grid, r: number, c: number): number[] {
  if (grid[r][c] !== 0) return [];
  const cands: number[] = [];
  for (let n = 1; n <= 9; n++) {
    if (isValidPlacement(grid, r, c, n)) cands.push(n);
  }
  return cands;
}

export function getSmartHint(grid: Grid, solution: Grid): SmartHint | null {
  // 1. Check wrong filled cells first
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== 0 && grid[r][c] !== solution[r][c]) {
        return {
          r,
          c,
          value: solution[r][c],
          technique: 'Sửa lỗi đáp án',
          reason: `Ô H${r + 1}-C${c + 1} hiện đang điền số ${grid[r][c]} chưa chính xác. Đáp án đúng tại vị trí này là số ${solution[r][c]}.`,
        };
      }
    }
  }

  // 2. Naked Single
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) {
        const cands = getCandidates(grid, r, c);
        if (cands.length === 1) {
          const val = cands[0];
          const others = [1, 2, 3, 4, 5, 6, 7, 8, 9]
            .filter((n) => n !== val)
            .join(', ');
          return {
            r,
            c,
            value: val,
            technique: 'Naked Single (Đơn trị duy nhất)',
            reason: `Ô H${r + 1}-C${c + 1} chỉ có thể là số ${val} vì các số ${others} đều đã xuất hiện trên cùng hàng, cột hoặc khối 3×3.`,
          };
        }
      }
    }
  }

  // 3. Hidden Single by Row
  for (let r = 0; r < 9; r++) {
    for (let n = 1; n <= 9; n++) {
      if (grid[r].includes(n)) continue;
      const spots: number[] = [];
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] === 0 && isValidPlacement(grid, r, c, n)) spots.push(c);
      }
      if (spots.length === 1) {
        const c = spots[0];
        return {
          r,
          c,
          value: n,
          technique: 'Hidden Single (Đơn trị ẩn theo Hàng)',
          reason: `Trên Hàng ${r + 1}, ô H${r + 1}-C${c + 1} là vị trí duy nhất có thể đặt số ${n} (các ô trống khác trong hàng đều bị chặn bởi cột hoặc khối 3×3).`,
        };
      }
    }
  }

  // 4. Hidden Single by Column
  for (let c = 0; c < 9; c++) {
    for (let n = 1; n <= 9; n++) {
      let exists = false;
      for (let r = 0; r < 9; r++) if (grid[r][c] === n) exists = true;
      if (exists) continue;
      const spots: number[] = [];
      for (let r = 0; r < 9; r++) {
        if (grid[r][c] === 0 && isValidPlacement(grid, r, c, n)) spots.push(r);
      }
      if (spots.length === 1) {
        const r = spots[0];
        return {
          r,
          c,
          value: n,
          technique: 'Hidden Single (Đơn trị ẩn theo Cột)',
          reason: `Trên Cột ${c + 1}, ô H${r + 1}-C${c + 1} là vị trí duy nhất hợp lệ cho số ${n}.`,
        };
      }
    }
  }

  // 5. Hidden Single by 3x3 Box
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      for (let n = 1; n <= 9; n++) {
        let exists = false;
        const spots: CellCoord[] = [];
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            const r = br * 3 + i;
            const c = bc * 3 + j;
            if (grid[r][c] === n) exists = true;
            else if (grid[r][c] === 0 && isValidPlacement(grid, r, c, n)) {
              spots.push({ r, c });
            }
          }
        }
        if (!exists && spots.length === 1) {
          const { r, c } = spots[0];
          const boxNum = br * 3 + bc + 1;
          return {
            r,
            c,
            value: n,
            technique: 'Hidden Single (Đơn trị ẩn theo Khối)',
            reason: `Trong Khối 3×3 số ${boxNum}, ô H${r + 1}-C${c + 1} là ô duy nhất có thể chứa số ${n}.`,
          };
        }
      }
    }
  }

  // 6. Fallback: MRV cell with solution
  const best = findBestEmptyCell(grid);
  if (best) {
    const val = solution[best.r][best.c];
    return {
      r: best.r,
      c: best.c,
      value: val,
      technique: 'Phân tích chuyên sâu',
      reason: `Tại ô H${best.r + 1}-C${best.c + 1} (chỉ còn ${best.cands.length} ứng viên: ${best.cands.join(', ')}), phân tích chuỗi loại trừ dẫn đến đáp án chính xác là số ${val}.`,
    };
  }

  return null;
}

export function exportToString(grid: Grid): string {
  return grid.flat().join('');
}

export type ImportResult =
  | { ok: true; puzzle: Grid; solution: Grid }
  | { ok: false; error: string };

export function importFromString(raw: string): ImportResult {
  const cleaned = raw.replace(/\s+/g, '').replace(/\./g, '0');
  if (!/^[0-9]{81}$/.test(cleaned)) {
    return {
      ok: false,
      error: 'Chuỗi phải gồm đúng 81 ký tự (chữ số 0-9 hoặc dấu chấm .).',
    };
  }

  const puzzle: Grid = [];
  for (let r = 0; r < 9; r++) {
    const row: number[] = [];
    for (let c = 0; c < 9; c++) {
      row.push(parseInt(cleaned[r * 9 + c], 10));
    }
    puzzle.push(row);
  }

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const val = puzzle[r][c];
      if (val !== 0) {
        puzzle[r][c] = 0;
        const valid = isValidPlacement(puzzle, r, c, val);
        puzzle[r][c] = val;
        if (!valid) {
          return {
            ok: false,
            error: `Đề không hợp lệ: số ${val} tại H${r + 1}-C${c + 1} bị trùng lặp.`,
          };
        }
      }
    }
  }

  const solution = cloneGrid(puzzle);
  if (!solveSudoku(solution, false)) {
    return {
      ok: false,
      error: 'Đề Sudoku này vô nghiệm (không tìm thấy lời giải).',
    };
  }

  return { ok: true, puzzle, solution };
}

export function findCompletedGroups(
  grid: Grid,
  solution: Grid,
  r: number,
  c: number,
  num: number,
): { completedCount: number; shimmerCells: Array<{ r: number; c: number; delayMs: number }> } {
  let completedCount = 0;
  const shimmerCells: Array<{ r: number; c: number; delayMs: number }> = [];

  const pushCoords = (coords: CellCoord[]) => {
    coords.forEach((coord, idx) => {
      shimmerCells.push({ r: coord.r, c: coord.c, delayMs: idx * 35 });
    });
  };

  // Row
  const rowSet = new Set(grid[r]);
  if (!rowSet.has(0) && rowSet.size === 9) {
    completedCount++;
    pushCoords(Array.from({ length: 9 }, (_, i) => ({ r, c: i })));
  }

  // Column
  const colSet = new Set<number>();
  for (let i = 0; i < 9; i++) colSet.add(grid[i][c]);
  if (!colSet.has(0) && colSet.size === 9) {
    completedCount++;
    pushCoords(Array.from({ length: 9 }, (_, i) => ({ r: i, c })));
  }

  // 3x3 Box
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  const boxSet = new Set<number>();
  const boxCoords: CellCoord[] = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      boxSet.add(grid[br + i][bc + j]);
      boxCoords.push({ r: br + i, c: bc + j });
    }
  }
  if (!boxSet.has(0) && boxSet.size === 9) {
    completedCount++;
    pushCoords(boxCoords);
  }

  // All 9 instances of digit `num` placed correctly
  const digitCoords: CellCoord[] = [];
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 9; j++) {
      if (grid[i][j] === num && grid[i][j] === solution[i][j]) {
        digitCoords.push({ r: i, c: j });
      }
    }
  }
  if (digitCoords.length === 9) {
    completedCount++;
    pushCoords(digitCoords);
  }

  return { completedCount, shimmerCells };
}

export function isPuzzleSolved(grid: Grid, solution: Grid): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== solution[r][c]) return false;
    }
  }
  return true;
}

export function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function countCorrectDigits(grid: Grid, solution: Grid): number[] {
  const counts = Array<number>(10).fill(0);
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = grid[r][c];
      if (v !== 0 && v === solution[r][c]) counts[v]++;
    }
  }
  return counts;
}
