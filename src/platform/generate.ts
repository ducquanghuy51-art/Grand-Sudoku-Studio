import type { Difficulty, Grid } from '../types/sudoku';
import { generatePuzzle } from '../utils/sudokuEngine';
export function generateInWorker(difficulty: Difficulty): Promise<{ puzzle: Grid; solution: Grid }> {
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try { worker = new Worker(new URL('../utils/generator.worker.ts', import.meta.url), { type: 'module' }); }
    catch { try { resolve(generatePuzzle(difficulty)); } catch (error) { reject(error); } return; }
    const finish = () => worker.terminate();
    worker.onmessage = (event: MessageEvent<{ result?: { puzzle: Grid; solution: Grid } }>) => {
      finish();
      if (event.data.result) resolve(event.data.result);
      else reject(new Error('Không thể tạo bàn Sudoku.'));
    };
    worker.onerror = () => { finish(); reject(new Error('Không thể tạo bàn Sudoku.')); };
    worker.postMessage(difficulty);
  });
}
