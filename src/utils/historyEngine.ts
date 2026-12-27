import type { BoardSnapshot, HistoryEntry, HistoryMeta } from '../types/sudoku';
import { cloneGrid, cloneNotesGrid } from './sudokuEngine';

export function cloneSnapshot(snapshot: BoardSnapshot): BoardSnapshot {
  return {
    grid: cloneGrid(snapshot.grid),
    notes: cloneNotesGrid(snapshot.notes),
    owners: cloneGrid(snapshot.owners),
    scores: { ...snapshot.scores },
    currentPlayer: snapshot.currentPlayer,
    mistakes: snapshot.mistakes,
    totalMoves: snapshot.totalMoves,
    correctMoves: snapshot.correctMoves,
  };
}

export function createInitialHistory(initialState: BoardSnapshot): HistoryEntry[] {
  return [
    {
      state: cloneSnapshot(initialState),
      meta: {
        step: 0,
        timeStr: '00:00',
        player: 0,
        coord: 'Bắt đầu',
        actionText: 'Khởi tạo bàn cờ mới',
        status: 'init',
      },
    },
  ];
}

export function pushHistory(
  stack: HistoryEntry[],
  pointer: number,
  newState: BoardSnapshot,
  meta: Omit<HistoryMeta, 'step'>,
): { stack: HistoryEntry[]; pointer: number } {
  const trimmed = pointer < stack.length - 1 ? stack.slice(0, pointer + 1) : stack;
  const entry: HistoryEntry = {
    state: cloneSnapshot(newState),
    meta: { ...meta, step: trimmed.length },
  };
  const nextStack = [...trimmed, entry];
  return {
    stack: nextStack,
    pointer: nextStack.length - 1,
  };
}
