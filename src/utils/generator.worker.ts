import type { Difficulty } from '../types/sudoku';
import { generatePuzzle } from './sudokuEngine';
const worker = globalThis as unknown as { onmessage: (event: MessageEvent<Difficulty>) => void; postMessage: (value: unknown) => void };
worker.onmessage = event => {
  try { worker.postMessage({ result: generatePuzzle(event.data) }); }
  catch { worker.postMessage({ error: true }); }
};
