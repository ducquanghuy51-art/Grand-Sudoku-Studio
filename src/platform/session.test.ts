import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyGrid, createEmptyNotesGrid } from '../utils/sudokuEngine';
import { createInitialHistory } from '../utils/historyEngine';
import { readGame, writeGame, readRecords, saveRecord, type SavedGame } from './session';

function memory() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); },
    removeItem: (k: string) => { data.delete(k); } };
}
function sample(): SavedGame {
  const grid = createEmptyGrid();
  const solution = grid.map(row => row.map(() => 1));
  const board = { grid, notes: createEmptyNotesGrid(), owners: createEmptyGrid(), scores: { 1: 0, 2: 0 },
    currentPlayer: 1 as const, mistakes: 0, totalMoves: 0, correctMoves: 0 };
  return { version: 1, id: 'test', puzzle: grid, solution, board, history: createInitialHistory(board),
    pointer: 0, mode: '1P', difficulty: 'medium', livesEnabled: true, instantCheck: true,
    autoEraseNotes: true, seconds: 32, gameOver: false, notesMode: false };
}
test('session round trip and invalid data', () => {
  const store = memory();
  assert.equal(readGame(store), null);
  assert.equal(writeGame(sample(), store), true);
  assert.equal(readGame(store)?.seconds, 32);
  store.setItem('grand_sudoku_session_v1', '{"version":1}');
  assert.equal(readGame(store), null);
});
test('records are deduplicated', () => {
  const store = memory();
  const record = { id: 'a', difficulty: 'easy' as const, finishedAt: 'today', won: true, timeSec: 10,
    mistakes: 0, accuracy: 100, gameMode: '1P' as const, scores: { 1: 0, 2: 0 } };
  saveRecord(record, store); saveRecord(record, store);
  assert.equal(readRecords(store).length, 1);
});
