import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cloneGrid,
  countSolutions,
  createEmptyGrid,
  createEmptyNotesGrid,
  exportToString,
  findCompletedGroups,
  formatTime,
  generatePuzzle,
  getCandidates,
  getConflicts,
  getSmartHint,
  importFromString,
  isPuzzleSolved,
} from './sudokuEngine';
import {
  getContrastRatio,
  getReadableColor,
  getThemeCellBgHex,
  hexToHsl,
  hslToHex,
} from './themeColor';
import { createInitialHistory, pushHistory } from './historyEngine';

const SAMPLE_PUZZLE =
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('importFromString parses valid 81-char puzzle and solves it', () => {
  const res = importFromString(SAMPLE_PUZZLE);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.puzzle[0][0], 5);
  assert.equal(res.puzzle[0][2], 0);
  assert.equal(isPuzzleSolved(res.solution, res.solution), true);
  assert.equal(exportToString(res.puzzle), SAMPLE_PUZZLE);
});

test('importFromString accepts dots and whitespace', () => {
  const withDots = SAMPLE_PUZZLE.replace(/0/g, '.').replace(/(.{9})/g, '$1 ');
  const res = importFromString(withDots);
  assert.equal(res.ok, true);
});

test('importFromString rejects invalid length and conflicting clues', () => {
  const tooShort = importFromString('12345');
  assert.equal(tooShort.ok, false);

  const duplicateRow = '55' + '0'.repeat(79);
  const resDup = importFromString(duplicateRow);
  assert.equal(resDup.ok, false);
});

test('generatePuzzle produces a puzzle with exactly 1 solution', () => {
  const rng = createSeededRng(42);
  const { puzzle, solution } = generatePuzzle('easy', rng);
  assert.equal(countSolutions(cloneGrid(puzzle), 2), 1);
  assert.equal(isPuzzleSolved(solution, solution), true);
  // Every non-zero clue must match solution
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (puzzle[r][c] !== 0) {
        assert.equal(puzzle[r][c], solution[r][c]);
      }
    }
  }
});

test('getConflicts detects row, column, and 3x3 box duplicates', () => {
  const res = importFromString(SAMPLE_PUZZLE);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  const grid = cloneGrid(res.puzzle);
  grid[0][2] = 5; // Conflicts with (0,0)=5 (row & box)
  const conflicts = getConflicts(grid, 0, 2, 5);
  assert.ok(conflicts.some((pt) => pt.r === 0 && pt.c === 0));
});

test('getSmartHint detects wrong cell first and valid naked/hidden singles', () => {
  const res = importFromString(SAMPLE_PUZZLE);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  const grid = cloneGrid(res.puzzle);
  const hint = getSmartHint(grid, res.solution);
  assert.ok(hint !== null);
  assert.equal(hint.value, res.solution[hint.r][hint.c]);

  // Inject wrong value
  grid[0][2] = (res.solution[0][2] % 9) + 1;
  const fixHint = getSmartHint(grid, res.solution);
  assert.ok(fixHint !== null);
  assert.equal(fixHint.r, 0);
  assert.equal(fixHint.c, 2);
  assert.equal(fixHint.technique, 'Sửa lỗi đáp án');
});

test('getCandidates returns only valid placements for empty cell', () => {
  const res = importFromString(SAMPLE_PUZZLE);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  const cands = getCandidates(res.puzzle, 0, 2);
  assert.ok(cands.includes(res.solution[0][2]));
  assert.ok(!cands.includes(5)); // Same row & box
  assert.ok(!cands.includes(8)); // Same box
});

test('findCompletedGroups triggers when row/col/box/digit finishes', () => {
  const res = importFromString(SAMPLE_PUZZLE);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  const almostDone = cloneGrid(res.solution);
  const lastVal = almostDone[0][0];
  almostDone[0][0] = 0;
  almostDone[0][0] = lastVal;
  const { completedCount, shimmerCells } = findCompletedGroups(
    almostDone,
    res.solution,
    0,
    0,
    lastVal,
  );
  assert.equal(completedCount, 4); // row, col, box, and digit
  assert.equal(shimmerCells.length, 36);
});

test('formatTime formats minutes and seconds with leading zeros', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(65), '01:05');
  assert.equal(formatTime(3605), '60:05');
});

test('color math preserves HSL round-trip and auto-contrast improves dark theme legibility', () => {
  const hex = hslToHex(220, 85, 50);
  const hsl = hexToHsl(hex);
  assert.ok(Math.abs(hsl.h - 220) <= 2);

  // Dark text on cyberpunk dark background must be adjusted to achieve >= 4.2 contrast
  const adjusted = getReadableColor('#111827', 'cyberpunk', true);
  const ratio = getContrastRatio(adjusted, getThemeCellBgHex('cyberpunk'));
  assert.ok(ratio >= 4.2, `Expected contrast >= 4.2, got ${ratio}`);
});

test('historyEngine pushes, trims future branch, and isolates cloned snapshots', () => {
  const base = {
    grid: createEmptyGrid(),
    notes: createEmptyNotesGrid(),
    owners: createEmptyGrid(),
    scores: { 1: 0, 2: 0 },
    currentPlayer: 1 as const,
    mistakes: 0,
    totalMoves: 0,
    correctMoves: 0,
  };
  let stack = createInitialHistory(base);
  let pointer = 0;

  const s1 = { ...base, grid: createEmptyGrid(), totalMoves: 1 };
  s1.grid[0][0] = 5;
  ({ stack, pointer } = pushHistory(stack, pointer, s1, {
    timeStr: '00:05',
    player: 1,
    coord: 'H1-C1',
    actionText: 'Điền số 5',
    status: 'valid',
  }));
  assert.equal(stack.length, 2);
  assert.equal(pointer, 1);

  // Jump back to 0 and push a new branch -> old step 1 is replaced
  pointer = 0;
  const s2 = { ...base, grid: createEmptyGrid(), totalMoves: 1 };
  s2.grid[0][1] = 3;
  ({ stack, pointer } = pushHistory(stack, pointer, s2, {
    timeStr: '00:10',
    player: 1,
    coord: 'H1-C2',
    actionText: 'Điền số 3',
    status: 'valid',
  }));
  assert.equal(stack.length, 2);
  assert.equal(pointer, 1);
  assert.equal(stack[1].state.grid[0][0], 0);
  assert.equal(stack[1].state.grid[0][1], 3);
});
