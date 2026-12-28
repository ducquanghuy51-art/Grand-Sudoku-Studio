export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert' | 'master';
export type GameMode = '1P' | '2P';
export type ThemeId = 'notebook' | 'zen' | 'cyberpunk' | 'marble';
export type ColorTarget = 'given' | 'p1' | 'p2' | 'notes' | 'highlight';
export type HistoryStatus = 'init' | 'valid' | 'error' | 'note';

export type Grid = number[][];
export type NotesGrid = number[][][]; // 9x9 array of sorted digit arrays (1..9)
export type OwnersGrid = number[][]; // 0 = given/empty, 1 = P1, 2 = P2

export interface CellCoord {
  r: number;
  c: number;
}

export interface PlayerScores {
  1: number;
  2: number;
}

export interface SmartHint {
  r: number;
  c: number;
  value: number;
  technique: string;
  reason: string;
}

export interface BoardSnapshot {
  grid: Grid;
  notes: NotesGrid;
  owners: OwnersGrid;
  scores: PlayerScores;
  currentPlayer: 1 | 2;
  mistakes: number;
  totalMoves: number;
  correctMoves: number;
}

export interface HistoryMeta {
  step: number;
  timeStr: string;
  player: 0 | 1 | 2;
  coord: string;
  actionText: string;
  status: HistoryStatus;
}

export interface HistoryEntry {
  state: BoardSnapshot;
  meta: HistoryMeta;
}

export interface ColorPalette {
  given: string;
  p1: string;
  p2: string;
  notes: string;
  highlight: string;
}

export interface AlertMessage {
  id: number;
  text: string;
  variant: 'danger' | 'critical' | 'success';
}

export interface ActiveConflict {
  source: CellCoord;
  targets: CellCoord[];
  token: number;
}

export interface ShimmerWave {
  cells: Array<{ r: number; c: number; delayMs: number }>;
  token: number;
}

export interface ResultSummary {
  won: boolean;
  timeSec: number;
  mistakes: number;
  accuracy: number;
  gameMode: GameMode;
  scores: PlayerScores;
}

export interface StudioPreferences {
  theme: ThemeId;
  colors: ColorPalette;
  autoContrast: boolean;
  is3DMode: boolean;
  muted: boolean;
  volume: number;
  mode?: GameMode;
  difficulty?: Difficulty;
  livesEnabled?: boolean;
  instantCheck?: boolean;
  autoEraseNotes?: boolean;
}
