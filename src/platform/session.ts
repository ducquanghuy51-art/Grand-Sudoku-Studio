import type { BoardSnapshot, Difficulty, GameMode, Grid, HistoryEntry, ResultSummary } from '../types/sudoku';

export interface SavedGame {
  version: 1; id: string; puzzle: Grid; solution: Grid; board: BoardSnapshot;
  history: HistoryEntry[]; pointer: number; mode: GameMode; difficulty: Difficulty;
  livesEnabled: boolean; instantCheck: boolean; autoEraseNotes: boolean;
  seconds: number; gameOver: boolean; notesMode: boolean;
}
export interface SudokuRecord extends ResultSummary { id: string; difficulty: Difficulty; finishedAt: string }
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const GAME_KEY = 'grand_sudoku_session_v1';
const RECORD_KEY = 'grand_sudoku_records_v1';
const difficulties: Difficulty[] = ['easy', 'medium', 'hard', 'expert', 'master'];
const gridOk = (g: unknown, min = 0): g is Grid =>
  Array.isArray(g) && g.length === 9 && g.every(row => Array.isArray(row) && row.length === 9 &&
    row.every(n => Number.isInteger(n) && n >= min && n <= 9));
function boardOk(b: any): b is BoardSnapshot {
  return !!b && gridOk(b.grid) && gridOk(b.owners) && Array.isArray(b.notes) && b.notes.length === 9 &&
    b.notes.every((row: unknown) => Array.isArray(row) && row.length === 9 && row.every(cell =>
      Array.isArray(cell) && cell.every(n => Number.isInteger(n) && n >= 1 && n <= 9))) &&
    (b.currentPlayer === 1 || b.currentPlayer === 2) && !!b.scores &&
    [b.scores[1], b.scores[2], b.mistakes, b.totalMoves, b.correctMoves].every(n => Number.isFinite(n) && n >= 0);
}
export function readGame(store: Store = localStorage): SavedGame | null {
  try {
    const raw = store.getItem(GAME_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as SavedGame;
    if (s.version !== 1 || typeof s.id !== 'string' || !gridOk(s.puzzle) || !gridOk(s.solution, 1) ||
      !boardOk(s.board) || !Array.isArray(s.history) || !s.history.length ||
      !s.history.every(e => e && boardOk(e.state) && e.meta && typeof e.meta.step === 'number') ||
      !Number.isInteger(s.pointer) || s.pointer < 0 || s.pointer >= s.history.length ||
      !difficulties.includes(s.difficulty) || !['1P', '2P'].includes(s.mode) ||
      !Number.isFinite(s.seconds) || s.seconds < 0 ||
      [s.livesEnabled, s.instantCheck, s.autoEraseNotes, s.gameOver, s.notesMode].some(v => typeof v !== 'boolean')) return null;
    return s;
  } catch { return null; }
}
export function writeGame(game: SavedGame, store: Store = localStorage): boolean {
  try {
    const start = Math.max(0, Math.min(game.pointer - 125, game.history.length - 250));
    const history = game.history.slice(start, start + 250);
    store.setItem(GAME_KEY, JSON.stringify({ ...game, history, pointer: game.pointer - start }));
    return true;
  } catch { return false; }
}
export function readRecords(store: Store = localStorage): SudokuRecord[] {
  try {
    const value = JSON.parse(store.getItem(RECORD_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter(r => r && typeof r.id === 'string' &&
      difficulties.includes(r.difficulty) && typeof r.won === 'boolean' && Number.isFinite(r.timeSec)) : [];
  } catch { return []; }
}
export function saveRecord(record: SudokuRecord, store: Store = localStorage): void {
  try {
    const records = readRecords(store).filter(r => r.id !== record.id);
    store.setItem(RECORD_KEY, JSON.stringify([record, ...records].slice(0, 200)));
  } catch { /* Storage may be unavailable. */ }
}
export function newGameId(): string {
  return globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}
