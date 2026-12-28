import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useMobileLayout } from './platform/mobile';
import { touchFeedback } from './platform/feedback';
import { generateInWorker } from './platform/generate';
import { readGame, writeGame, readRecords, saveRecord, newGameId, type SavedGame } from './platform/session';
import { MobileHome } from './components/MobileHome';
import { MobileGame } from './components/MobileGame';
import type {
  ActiveConflict,
  AlertMessage,
  BoardSnapshot,
  CellCoord,
  ColorPalette,
  ColorTarget,
  Difficulty,
  GameMode,
  Grid,
  HistoryEntry,
  ResultSummary,
  ShimmerWave,
  SmartHint,
  StudioPreferences,
  ThemeId,
} from './types/sudoku';
import {
  cloneGrid,
  cloneNotesGrid,
  countCorrectDigits,
  createEmptyGrid,
  createEmptyNotesGrid,
  findCompletedGroups,
  formatTime,
  generatePuzzle,
  getConflicts,
  getSmartHint,
  isPuzzleSolved,
} from './utils/sudokuEngine';
import { DEFAULT_COLORS } from './utils/themeColor';
import { cloneSnapshot, createInitialHistory, pushHistory } from './utils/historyEngine';
import { audioEngine } from './utils/audioEngine';
import { SudokuScene3D } from './three/SudokuScene3D';
import { TitleScreen } from './components/TitleScreen';
import { BottomDock, TopHud } from './components/PlayHud';
import { ThemeColorDrawer } from './components/ThemeColorDrawer';
import { HistoryDrawer } from './components/HistoryDrawer';
import { HintBanner } from './components/HintBanner';
import { ActionToolbar } from './components/ActionToolbar';
import { Numpad } from './components/Numpad';
import { ResultModal } from './components/ResultModal';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { AlertBanners } from './components/AlertBanners';

const PREFS_KEY = 'grand_sudoku_3d_studio_prefs_v2';
const MAX_LIVES = 3;
const VALID_THEMES: ThemeId[] = ['notebook', 'zen', 'cyberpunk', 'marble'];

function loadPreferences(): StudioPreferences {
  const defaults: StudioPreferences = {
    theme: 'notebook',
    colors: { ...DEFAULT_COLORS },
    autoContrast: true,
    is3DMode: true,
    muted: false,
    volume: 0.6,
  };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StudioPreferences>;
    const safeTheme: ThemeId =
      parsed.theme && VALID_THEMES.includes(parsed.theme) ? parsed.theme : defaults.theme;
    return {
      theme: safeTheme,
      colors: { ...DEFAULT_COLORS, ...(parsed.colors ?? {}) },
      autoContrast: parsed.autoContrast ?? defaults.autoContrast,
      is3DMode: parsed.is3DMode ?? defaults.is3DMode,
      muted: parsed.muted ?? defaults.muted,
      volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : defaults.volume,
      mode: parsed.mode === '2P' ? '2P' : '1P',
      difficulty: parsed.difficulty && ['easy','medium','hard','expert','master'].includes(parsed.difficulty) ? parsed.difficulty : 'medium',
      livesEnabled: parsed.livesEnabled ?? true, instantCheck: parsed.instantCheck ?? true,
      autoEraseNotes: parsed.autoEraseNotes ?? true,
    };
  } catch {
    return defaults;
  }
}

function getInitialScreen(): 'title' | 'playing' {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  } catch {
    return 'title';
  }
}

interface InitialGameBundle {
  puzzle: Grid;
  solution: Grid;
  snapshot: BoardSnapshot;
  history: HistoryEntry[];
}

function createGameBundle(
  difficulty: Difficulty,
  custom?: { puzzle: Grid; solution: Grid },
): InitialGameBundle {
  const { puzzle, solution } = custom
    ? { puzzle: cloneGrid(custom.puzzle), solution: cloneGrid(custom.solution) }
    : generatePuzzle(difficulty);

  const snapshot: BoardSnapshot = {
    grid: cloneGrid(puzzle),
    notes: createEmptyNotesGrid(),
    owners: createEmptyGrid(),
    scores: { 1: 0, 2: 0 },
    currentPlayer: 1,
    mistakes: 0,
    totalMoves: 0,
    correctMoves: 0,
  };

  return {
    puzzle,
    solution,
    snapshot,
    history: createInitialHistory(snapshot),
  };
}

export default function App() {
  const mobile = useMobileLayout();
  const initialPrefs = useMemo(() => loadPreferences(), []);
  const [hasSaved, setHasSaved] = useState(() => { const s = readGame(); return !!s && !s.gameOver; });
  const [records, setRecords] = useState(readRecords);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const gameIdRef = useRef('');
  if (!gameIdRef.current) gameIdRef.current = newGameId();
  const sessionRef = useRef<SavedGame | null>(null);
  const lastSavedBoard = useRef<BoardSnapshot | null>(null);
  const generatingRef = useRef(false);
  const [generating, setGenerating] = useState(false);
  const initialGame = useMemo(() => createGameBundle('medium'), []);

  // Screen & floating UI states
  const [screen, setScreen] = useState<'title' | 'playing'>(getInitialScreen);
  const [dockExpanded, setDockExpanded] = useState<boolean>(true);
  const [themeDrawerOpen, setThemeDrawerOpen] = useState<boolean>(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState<boolean>(false);
  const [resetCameraTrigger, setResetCameraTrigger] = useState<number>(0);

  // Studio preferences
  const [theme, setTheme] = useState<ThemeId>(initialPrefs.theme);
  const [colors, setColors] = useState<ColorPalette>(initialPrefs.colors);
  const [activeColorTarget, setActiveColorTarget] = useState<ColorTarget>('p1');
  const [autoContrast, setAutoContrast] = useState<boolean>(initialPrefs.autoContrast);
  const [is3DMode, setIs3DMode] = useState<boolean>(initialPrefs.is3DMode);
  const [muted, setMuted] = useState<boolean>(initialPrefs.muted);
  const [volume, setVolume] = useState<number>(initialPrefs.volume);

  // Game setup & rules
  const [gameMode, setGameMode] = useState<GameMode>(initialPrefs.mode ?? '1P');
  const [difficulty, setDifficulty] = useState<Difficulty>(initialPrefs.difficulty ?? 'medium');
  const [puzzleDifficulty, setPuzzleDifficulty] = useState<Difficulty>('medium');
  const [livesEnabled, setLivesEnabled] = useState(initialPrefs.livesEnabled ?? true);
  const [instantCheck, setInstantCheck] = useState(initialPrefs.instantCheck ?? true);
  const [autoEraseNotes, setAutoEraseNotes] = useState(initialPrefs.autoEraseNotes ?? true);

  // Active game state
  const [puzzle, setPuzzle] = useState<Grid>(initialGame.puzzle);
  const [solution, setSolution] = useState<Grid>(initialGame.solution);
  const [boardState, setBoardState] = useState<BoardSnapshot>(initialGame.snapshot);
  const [history, setHistory] = useState<HistoryEntry[]>(initialGame.history);
  const [historyPointer, setHistoryPointer] = useState<number>(0);

  const [selected, setSelected] = useState<CellCoord>({ r: 0, c: 0 });
  const [notesMode, setNotesMode] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [secondsElapsed, setSecondsElapsed] = useState<number>(0);

  // Visual feedback & modals
  const [activeHint, setActiveHint] = useState<SmartHint | null>(null);
  const [activeConflict, setActiveConflict] = useState<ActiveConflict | null>(null);
  const [shimmerWave, setShimmerWave] = useState<ShimmerWave | null>(null);
  const [popCell, setPopCell] = useState<{ r: number; c: number; token: number } | null>(null);
  const [alerts, setAlerts] = useState<AlertMessage[]>([]);
  const [resultModal, setResultModal] = useState<ResultSummary | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState<number>(0);

  const tokenRef = useRef(0);
  const conflictTimerRef = useRef<number | null>(null);
  const alertTimersRef = useRef<number[]>([]);

  // Apply theme class & dataset state to <body>
  useEffect(() => {
    document.body.className = `theme-${theme}`;
  }, [theme]);

  useEffect(() => {
    document.body.dataset.state =
      screen === 'title'
        ? 'title'
        : isGameOver
          ? 'gameover'
          : isPaused
            ? 'paused'
            : 'playing';
  }, [screen, isPaused, isGameOver, generating]);

  // Sync audio engine & persist preferences
  useEffect(() => {
    audioEngine.setMuted(muted);
    audioEngine.setVolume(volume);
  }, [muted, volume]);

  useEffect(() => {
    try {
      const payload: StudioPreferences = {
        theme,
        colors,
        autoContrast,
        is3DMode,
        muted,
        volume, mode: gameMode, difficulty, livesEnabled, instantCheck, autoEraseNotes,
      };
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [theme, colors, autoContrast, is3DMode, muted, volume, gameMode, difficulty, livesEnabled, instantCheck, autoEraseNotes]);

  // Game timer (only runs during active play)
  useEffect(() => {
    if (screen !== 'playing' || isPaused || isGameOver || generating) return;
    const id = window.setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, isPaused, isGameOver]);

  // Keep the latest snapshot available for lifecycle and navigation events.
  if (screen === 'playing') sessionRef.current = {
    version: 1, id: gameIdRef.current, puzzle, solution, board: boardState, history, pointer: historyPointer,
    mode: gameMode, difficulty: puzzleDifficulty, livesEnabled, instantCheck, autoEraseNotes,
    seconds: secondsElapsed, gameOver: isGameOver, notesMode,
  };
  useEffect(() => {
    if (screen !== 'playing' || !sessionRef.current) return;
    if (lastSavedBoard.current !== boardState || secondsElapsed % 5 === 0 || isPaused || isGameOver) {
      if (writeGame(sessionRef.current)) setHasSaved(!isGameOver);
      lastSavedBoard.current = boardState;
    }
  }, [screen, boardState, history, historyPointer, secondsElapsed, isPaused, isGameOver, notesMode,
      gameMode, puzzleDifficulty, livesEnabled, instantCheck, autoEraseNotes, puzzle, solution]);
  useEffect(() => {
    if (!resultModal || screen !== 'playing') return;
    saveRecord({ ...resultModal, id: gameIdRef.current, difficulty: puzzleDifficulty, finishedAt: new Date().toISOString() });
    setRecords(readRecords());
  }, [resultModal, screen, puzzleDifficulty]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (conflictTimerRef.current !== null) window.clearTimeout(conflictTimerRef.current);
      alertTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const showAlert = useCallback(
    (text: string, variant: AlertMessage['variant'] = 'danger', durationMs = 2600) => {
      const id = ++tokenRef.current;
      setAlerts((prev) => [...prev, { id, text, variant }]);
      const timerId = window.setTimeout(() => {
        setAlerts((prev) => prev.filter((a) => a.id !== id));
      }, durationMs);
      alertTimersRef.current.push(timerId);
    },
    [],
  );

  const clearConflict = useCallback(() => {
    if (conflictTimerRef.current !== null) {
      window.clearTimeout(conflictTimerRef.current);
      conflictTimerRef.current = null;
    }
    setActiveConflict(null);
  }, []);

  const triggerConflict = useCallback(
    (source: CellCoord, targets: CellCoord[], message: string) => {
      clearConflict();
      audioEngine.playConflict();
      showAlert(message, 'danger');
      const token = ++tokenRef.current;
      setActiveConflict({ source, targets, token });
      conflictTimerRef.current = window.setTimeout(() => {
        setActiveConflict(null);
        conflictTimerRef.current = null;
      }, 1800);
    },
    [clearConflict, showAlert],
  );

  const applySnapshot = useCallback(
    (snapshot: BoardSnapshot) => {
      setBoardState(cloneSnapshot(snapshot));
      setIsGameOver(false);
      setActiveHint(null);
      clearConflict();
    },
    [clearConflict],
  );

  const startNewGame = useCallback(
    async (custom?: { puzzle: Grid; solution: Grid }) => {
      if (generatingRef.current) return;
      generatingRef.current = true; setGenerating(true);
      try {
      const generated = custom ?? await generateInWorker(difficulty);
      const bundle = createGameBundle(difficulty, generated);
      gameIdRef.current = newGameId();
      lastSavedBoard.current = null;
      setPuzzle(bundle.puzzle);
      setSolution(bundle.solution);
      setPuzzleDifficulty(difficulty);
      setBoardState(bundle.snapshot);
      setHistory(bundle.history);
      setHistoryPointer(0);
      setSelected({ r: 0, c: 0 });
      setNotesMode(false);
      setIsPaused(false);
      setIsGameOver(false);
      setSecondsElapsed(0);
      setActiveHint(null);
      setResultModal(null);
      setThemeDrawerOpen(false);
      setHistoryDrawerOpen(false);
      clearConflict();
      setScreen('playing');
      } catch {
        showAlert('Không thể tạo bàn mới. Vui lòng thử lại.', 'danger');
      } finally { generatingRef.current = false; setGenerating(false); }
    },
    [difficulty, clearConflict, showAlert],
  );

  const handleStartFromTitle = useCallback(() => {
    if (puzzleDifficulty !== difficulty || isGameOver || boardState.totalMoves > 0) {
      startNewGame();
    } else {
      setIsPaused(false);
      setResultModal(null);
      setThemeDrawerOpen(false);
      setHistoryDrawerOpen(false);
      clearConflict();
      setScreen('playing');
    }
  }, [puzzleDifficulty, difficulty, isGameOver, boardState.totalMoves, startNewGame, clearConflict]);

  const handleRestartPuzzle = useCallback(() => {
    gameIdRef.current = newGameId();
    lastSavedBoard.current = null;
    const freshSnapshot: BoardSnapshot = {
      grid: cloneGrid(puzzle),
      notes: createEmptyNotesGrid(),
      owners: createEmptyGrid(),
      scores: { 1: 0, 2: 0 },
      currentPlayer: 1,
      mistakes: 0,
      totalMoves: 0,
      correctMoves: 0,
    };
    setBoardState(freshSnapshot);
    setHistory(createInitialHistory(freshSnapshot));
    setHistoryPointer(0);
    setSelected({ r: 0, c: 0 });
    setNotesMode(false);
    setIsPaused(false);
    setIsGameOver(false);
    setSecondsElapsed(0);
    setActiveHint(null);
    setResultModal(null);
    clearConflict();
    showAlert('Đã đặt lại ván chơi hiện tại', 'success', 2000);
  }, [puzzle, clearConflict, showAlert]);

  const handleBackToTitle = useCallback(() => {
    if (sessionRef.current) writeGame(sessionRef.current);
    setScreen('title');
    setIsPaused(false);
    setThemeDrawerOpen(false);
    setHistoryDrawerOpen(false);
    setResultModal(null);
    clearConflict();
  }, [clearConflict]);

  const resumeGame = useCallback(() => {
    const saved = readGame();
    if (!saved || saved.gameOver) return;
    gameIdRef.current = saved.id; lastSavedBoard.current = null;
    setPuzzle(saved.puzzle); setSolution(saved.solution); setBoardState(saved.board);
    setHistory(saved.history); setHistoryPointer(saved.pointer);
    setGameMode(saved.mode); setDifficulty(saved.difficulty); setPuzzleDifficulty(saved.difficulty);
    setLivesEnabled(saved.livesEnabled); setInstantCheck(saved.instantCheck); setAutoEraseNotes(saved.autoEraseNotes);
    setSecondsElapsed(saved.seconds); setNotesMode(saved.notesMode); setSelected({ r: 0, c: 0 });
    setIsGameOver(false); setIsPaused(false); setResultModal(null); setActiveHint(null);
    setRecordsOpen(false); clearConflict(); setScreen('playing');
  }, [clearConflict]);

  const handleTogglePause = useCallback(() => {
    if (screen !== 'playing' || isGameOver) return;
    setIsPaused((prev) => !prev);
  }, [screen, isGameOver]);

  const handleNumberInput = useCallback(
    (num: number, targetOverride?: CellCoord, forceNormalMode = false) => {
      if (screen !== 'playing' || isPaused || isGameOver) return;
      const { r, c } = targetOverride ?? selected;
      if (puzzle[r][c] !== 0) return;

      const activePlayer: 1 | 2 = gameMode === '2P' ? boardState.currentPlayer : 1;
      const coordStr = `H${r + 1}-C${c + 1}`;
      const useNotes = forceNormalMode ? false : notesMode;

      // Notes mode
      if (useNotes) {
        if (boardState.grid[r][c] !== 0) return;
        const nextNotes = cloneNotesGrid(boardState.notes);
        const existing = nextNotes[r][c];
        if (existing.includes(num)) {
          nextNotes[r][c] = existing.filter((d) => d !== num);
        } else {
          nextNotes[r][c] = [...existing, num].sort((a, b) => a - b);
        }
        audioEngine.playNote();
        touchFeedback('note');

        const nextSnapshot: BoardSnapshot = {
          ...boardState,
          notes: nextNotes,
        };
        const notesText = nextNotes[r][c].join(',');
        const pushed = pushHistory(history, historyPointer, nextSnapshot, {
          timeStr: formatTime(secondsElapsed),
          player: activePlayer,
          coord: coordStr,
          actionText: notesText ? `Ghi nháp ${notesText}` : 'Xóa nháp ô',
          status: 'note',
        });

        setBoardState(nextSnapshot);
        setHistory(pushed.stack);
        setHistoryPointer(pushed.pointer);
        return;
      }

      // Main digit input
      if (boardState.grid[r][c] === num) return;

      const nextGrid = cloneGrid(boardState.grid);
      const nextOwners = cloneGrid(boardState.owners);
      const nextNotes = cloneNotesGrid(boardState.notes);
      const nextScores = { ...boardState.scores };
      let nextMistakes = boardState.mistakes;
      const nextTotalMoves = boardState.totalMoves + 1;
      let nextCorrectMoves = boardState.correctMoves;

      nextGrid[r][c] = num;
      nextOwners[r][c] = activePlayer;
      nextNotes[r][c] = [];

      const conflicts = getConflicts(nextGrid, r, c, num);
      const isWrongAnswer = instantCheck && num !== solution[r][c];
      const isError = conflicts.length > 0 || isWrongAnswer;

      let shimmerCells: ShimmerWave['cells'] = [];

      if (isError) {
        nextMistakes++;
        touchFeedback('error');
        if (gameMode === '2P') {
          nextScores[activePlayer] = Math.max(0, nextScores[activePlayer] - 5);
        }
      } else {
        nextCorrectMoves++;
        audioEngine.playPlace();
        touchFeedback('place');

        if (autoEraseNotes) {
          for (let i = 0; i < 9; i++) {
            nextNotes[r][i] = nextNotes[r][i].filter((d) => d !== num);
            nextNotes[i][c] = nextNotes[i][c].filter((d) => d !== num);
          }
          const br = Math.floor(r / 3) * 3;
          const bc = Math.floor(c / 3) * 3;
          for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
              nextNotes[br + i][bc + j] = nextNotes[br + i][bc + j].filter(
                (d) => d !== num,
              );
            }
          }
        }

        const completed = findCompletedGroups(nextGrid, solution, r, c, num);
        if (completed.completedCount > 0) {
          audioEngine.playCompleteGroup();
          shimmerCells = completed.shimmerCells;
        }
        if (gameMode === '2P') {
          nextScores[activePlayer] += 10 + completed.completedCount * 25;
        }
      }

      const nextPlayer: 1 | 2 =
        gameMode === '2P' ? (boardState.currentPlayer === 1 ? 2 : 1) : 1;

      const nextSnapshot: BoardSnapshot = {
        grid: nextGrid,
        notes: nextNotes,
        owners: nextOwners,
        scores: nextScores,
        currentPlayer: nextPlayer,
        mistakes: nextMistakes,
        totalMoves: nextTotalMoves,
        correctMoves: nextCorrectMoves,
      };

      const pushed = pushHistory(history, historyPointer, nextSnapshot, {
        timeStr: formatTime(secondsElapsed),
        player: activePlayer,
        coord: coordStr,
        actionText: `Điền số ${num}`,
        status: isError ? 'error' : 'valid',
      });

      setBoardState(nextSnapshot);
      setHistory(pushed.stack);
      setHistoryPointer(pushed.pointer);
      setActiveHint(null);
      setPopCell({ r, c, token: ++tokenRef.current });

      if (shimmerCells.length > 0) {
        setShimmerWave({ cells: shimmerCells, token: ++tokenRef.current });
      }

      if (isError) {
        const msg =
          conflicts.length > 0 ? 'Xung đột: trùng số!' : 'Sai đáp án!';
        triggerConflict({ r, c }, conflicts, msg);

        if (livesEnabled) {
          const remaining = MAX_LIVES - nextMistakes;
          if (remaining === 1) {
            window.setTimeout(() => {
              showAlert('Cảnh báo: Chỉ còn 1 mạng cuối cùng!', 'critical', 3600);
            }, 350);
          } else if (remaining <= 0) {
            setIsGameOver(true);
            const acc =
              nextTotalMoves > 0
                ? Math.round((nextCorrectMoves / nextTotalMoves) * 100)
                : 100;
            setResultModal({
              won: false,
              timeSec: secondsElapsed,
              mistakes: nextMistakes,
              accuracy: acc,
              gameMode,
              scores: nextScores,
            });
          }
        }
      } else if (isPuzzleSolved(nextGrid, solution)) {
        setIsGameOver(true);
        audioEngine.playVictory();
        touchFeedback('finish');
        setConfettiTrigger((prev) => prev + 1);
        const acc =
          nextTotalMoves > 0
            ? Math.round((nextCorrectMoves / nextTotalMoves) * 100)
            : 100;
        setResultModal({
          won: true,
          timeSec: secondsElapsed,
          mistakes: nextMistakes,
          accuracy: acc,
          gameMode,
          scores: nextScores,
        });
      }
    },
    [
      screen,
      isPaused,
      isGameOver,
      selected,
      puzzle,
      solution,
      boardState,
      gameMode,
      notesMode,
      instantCheck,
      autoEraseNotes,
      livesEnabled,
      history,
      historyPointer,
      secondsElapsed,
      triggerConflict,
      showAlert,
    ],
  );

  const handleErase = useCallback(() => {
    if (screen !== 'playing' || isPaused || isGameOver) return;
    const { r, c } = selected;
    if (puzzle[r][c] !== 0) return;
    if (boardState.grid[r][c] === 0 && boardState.notes[r][c].length === 0) return;

    const nextGrid = cloneGrid(boardState.grid);
    const nextOwners = cloneGrid(boardState.owners);
    const nextNotes = cloneNotesGrid(boardState.notes);

    nextGrid[r][c] = 0;
    nextOwners[r][c] = 0;
    nextNotes[r][c] = [];
    audioEngine.playErase();

    const nextSnapshot: BoardSnapshot = {
      ...boardState,
      grid: nextGrid,
      owners: nextOwners,
      notes: nextNotes,
    };
    const pushed = pushHistory(history, historyPointer, nextSnapshot, {
      timeStr: formatTime(secondsElapsed),
      player: gameMode === '2P' ? boardState.currentPlayer : 1,
      coord: `H${r + 1}-C${c + 1}`,
      actionText: 'Xóa ô',
      status: 'valid',
    });

    setBoardState(nextSnapshot);
    setHistory(pushed.stack);
    setHistoryPointer(pushed.pointer);
    clearConflict();
  }, [
    screen,
    isPaused,
    isGameOver,
    selected,
    puzzle,
    boardState,
    gameMode,
    history,
    historyPointer,
    secondsElapsed,
    clearConflict,
  ]);

  const handleSmartHint = useCallback(() => {
    if (screen !== 'playing' || isPaused || isGameOver) return;
    const hint = getSmartHint(boardState.grid, solution);
    if (!hint) return;
    setActiveHint(hint);
    setSelected({ r: hint.r, c: hint.c });
    audioEngine.playSelect();
  }, [screen, isPaused, isGameOver, boardState.grid, solution]);

  const handleApplyHint = useCallback(() => {
    if (!activeHint) return;
    setSelected({ r: activeHint.r, c: activeHint.c });
    setNotesMode(false);
    handleNumberInput(activeHint.value, { r: activeHint.r, c: activeHint.c }, true);
  }, [activeHint, handleNumberInput]);

  const handleUndo = useCallback(() => {
    if (historyPointer <= 0) return;
    const nextPtr = historyPointer - 1;
    audioEngine.playErase();
    setHistoryPointer(nextPtr);
    applySnapshot(history[nextPtr].state);
  }, [history, historyPointer, applySnapshot]);

  const handleUndoPair = useCallback(() => {
    if (gameMode !== '2P' || historyPointer < 2) return;
    const nextPtr = historyPointer - 2;
    audioEngine.playErase();
    setHistoryPointer(nextPtr);
    applySnapshot(history[nextPtr].state);
  }, [gameMode, history, historyPointer, applySnapshot]);

  const handleRedo = useCallback(() => {
    if (historyPointer >= history.length - 1) return;
    const nextPtr = historyPointer + 1;
    audioEngine.playSelect();
    setHistoryPointer(nextPtr);
    applySnapshot(history[nextPtr].state);
  }, [history, historyPointer, applySnapshot]);

  const handleJumpToHistory = useCallback(
    (index: number) => {
      if (index < 0 || index >= history.length) return;
      audioEngine.playSelect();
      setHistoryPointer(index);
      applySnapshot(history[index].state);
    },
    [history, applySnapshot],
  );

  const lifecycleRef = useRef({ screen, isPaused, isGameOver, themeDrawerOpen, historyDrawerOpen, recordsOpen, resultModal });
  lifecycleRef.current = { screen, isPaused, isGameOver, themeDrawerOpen, historyDrawerOpen, recordsOpen, resultModal };
  useEffect(() => {
    const suspend = () => {
      if (lifecycleRef.current.screen !== 'playing') return;
      if (sessionRef.current) writeGame(sessionRef.current);
      if (!lifecycleRef.current.isGameOver) setIsPaused(true);
    };
    const visibility = () => { if (document.hidden) suspend(); };
    document.addEventListener('visibilitychange', visibility);
    const listeners = Capacitor.isNativePlatform() ? [
      NativeApp.addListener('appStateChange', ({ isActive }) => { if (!isActive) suspend(); }),
      NativeApp.addListener('backButton', () => {
        const s = lifecycleRef.current;
        if (s.recordsOpen) setRecordsOpen(false);
        else if (s.themeDrawerOpen) setThemeDrawerOpen(false);
        else if (s.historyDrawerOpen) setHistoryDrawerOpen(false);
        else if (s.screen === 'playing' && (s.resultModal || s.isGameOver)) { setResultModal(null); handleBackToTitle(); }
        else if (s.screen === 'playing' && !s.isPaused) setIsPaused(true);
        else if (s.screen === 'playing') handleBackToTitle();
        else void NativeApp.exitApp();
      }),
    ] : [];
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      listeners.forEach(p => { void p.then(handle => handle.remove()); });
    };
  }, [handleBackToTitle]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (recordsOpen) { setRecordsOpen(false); return; }
        if (themeDrawerOpen) {
          setThemeDrawerOpen(false);
          return;
        }
        if (historyDrawerOpen) {
          setHistoryDrawerOpen(false);
          return;
        }
      }

      if (resultModal || themeDrawerOpen || historyDrawerOpen) {
        return;
      }

      if (screen === 'title') {
        if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStartFromTitle();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePause();
        return;
      }
      if (e.key.toLowerCase() === 'h') {
        setDockExpanded((prev) => !prev);
        return;
      }

      if (isPaused) return;

      if (e.key >= '1' && e.key <= '9') {
        handleNumberInput(parseInt(e.key, 10));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handleErase();
      } else if (e.key.toLowerCase() === 'n') {
        setNotesMode((prev) => !prev);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelected((prev) => ({ r: (prev.r + 8) % 9, c: prev.c }));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelected((prev) => ({ r: (prev.r + 1) % 9, c: prev.c }));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelected((prev) => ({ r: prev.r, c: (prev.c + 8) % 9 }));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelected((prev) => ({ r: prev.r, c: (prev.c + 1) % 9 }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    resultModal,
    themeDrawerOpen,
    historyDrawerOpen,
    recordsOpen,
    isPaused,
    handleStartFromTitle,
    handleUndo,
    handleRedo,
    handleTogglePause,
    handleNumberInput,
    handleErase,
  ]);

  const correctCounts = useMemo(
    () => countCorrectDigits(boardState.grid, solution),
    [boardState.grid, solution],
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className={mobile ? 'grand-mobile' : 'relative min-h-screen w-full overflow-hidden'}>
        {/* Persistent Real Three.js 3D WebGL Scene (Full Viewport, Unobstructed) */}
        {!mobile && <SudokuScene3D
          variant={screen}
          puzzle={puzzle}
          grid={boardState.grid}
          notes={boardState.notes}
          owners={boardState.owners}
          selected={selected}
          onSelectCell={(coord) => {
            setSelected(coord);
            audioEngine.playSelect();
          }}
          gameMode={gameMode}
          is3DMode={is3DMode}
          isPaused={isPaused}
          theme={theme}
          colors={colors}
          autoContrast={autoContrast}
          activeHint={activeHint}
          activeConflict={activeConflict}
          shimmerWave={shimmerWave}
          popCell={popCell}
          resetCameraTrigger={resetCameraTrigger}
          victoryTrigger={confettiTrigger}
        />}

        {generating && <div className="grand-generation" role="status">Đang tạo bàn Sudoku…</div>}
        <ConfettiCanvas trigger={confettiTrigger} />
        <AlertBanners alerts={alerts} />

        {mobile && (screen === 'title' ? <MobileHome
          mode={gameMode} difficulty={difficulty} lives={livesEnabled} instant={instantCheck} autoErase={autoEraseNotes}
          muted={muted} volume={volume} canResume={hasSaved} records={records} recordsOpen={recordsOpen}
          onMode={setGameMode} onDifficulty={setDifficulty} onLives={setLivesEnabled} onInstant={setInstantCheck}
          onAutoErase={setAutoEraseNotes} onMute={() => setMuted(v => !v)}
          onVolume={v => { setVolume(v); if (v > 0) setMuted(false); }}
          onTheme={() => setThemeDrawerOpen(true)} onStart={() => startNewGame()} onResume={resumeGame}
          onRecords={setRecordsOpen}
        /> : <MobileGame
          board={boardState} puzzle={puzzle} solution={solution} selected={selected} colors={colors}
          mode={gameMode} difficulty={puzzleDifficulty} seconds={secondsElapsed} paused={isPaused} gameOver={isGameOver}
          notes={notesMode} instantCheck={instantCheck} lives={livesEnabled} muted={muted} canUndo={historyPointer > 0}
          hint={activeHint} onSelect={cell => { setSelected(cell); touchFeedback('select'); audioEngine.playSelect(); }}
          onNumber={handleNumberInput} onNotes={() => { setNotesMode(v => !v); touchFeedback('note'); }}
          onUndo={handleUndo} onErase={handleErase} onHint={handleSmartHint} onApplyHint={handleApplyHint}
          onCloseHint={() => setActiveHint(null)} onPause={handleTogglePause} onHome={handleBackToTitle}
          onRestart={handleRestartPuzzle} onTheme={() => setThemeDrawerOpen(true)} onMute={() => setMuted(v => !v)}
          onHistory={() => setHistoryDrawerOpen(true)}
        />)}

        {/* Original desktop game shell */}
        {!mobile && <AnimatePresence mode="wait">
          {screen === 'title' ? (
            <TitleScreen
              key="title-screen"
              gameMode={gameMode}
              onChangeGameMode={setGameMode}
              difficulty={difficulty}
              onChangeDifficulty={setDifficulty}
              livesEnabled={livesEnabled}
              onToggleLives={setLivesEnabled}
              instantCheck={instantCheck}
              onToggleInstantCheck={setInstantCheck}
              autoEraseNotes={autoEraseNotes}
              onToggleAutoEraseNotes={setAutoEraseNotes}
              onStartGame={handleStartFromTitle}
              theme={theme}
            />
          ) : (
            <motion.div
              key="play-hud"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-10 px-3 sm:px-5 pt-3 flex flex-col justify-between pointer-events-none"
            >
              <TopHud
                secondsElapsed={secondsElapsed}
                difficulty={puzzleDifficulty}
                gameMode={gameMode}
                currentPlayer={boardState.currentPlayer}
                scores={boardState.scores}
                livesEnabled={livesEnabled}
                maxLives={MAX_LIVES}
                mistakes={boardState.mistakes}
                moveCount={boardState.totalMoves}
                colors={colors}
                muted={muted}
                onToggleMute={() => setMuted((prev) => !prev)}
                volume={volume}
                onChangeVolume={setVolume}
                isPaused={isPaused}
                onTogglePause={handleTogglePause}
                onRestartPuzzle={handleRestartPuzzle}
                onBackToTitle={handleBackToTitle}
              />

              {/* Bottom Controls Stack (Center 3D Viewport Stays 100% Unobstructed!) */}
              <div
                className={`w-full flex flex-col items-center gap-2 transition-[padding] ${
                  dockExpanded ? 'pb-[106px]' : 'pb-[48px]'
                }`}
              >
                <AnimatePresence>
                  {activeHint && (
                    <HintBanner
                      key="hint-banner"
                      hint={activeHint}
                      onApply={handleApplyHint}
                      onClose={() => setActiveHint(null)}
                    />
                  )}
                </AnimatePresence>

                <ActionToolbar
                  notesMode={notesMode}
                  canUndo={historyPointer > 0}
                  onUndo={handleUndo}
                  onToggleNotesMode={() => setNotesMode((prev) => !prev)}
                  onErase={handleErase}
                  onSmartHint={handleSmartHint}
                />

                <Numpad
                  correctCounts={correctCounts}
                  onInputNumber={(n) => handleNumberInput(n)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>}

        {!mobile && screen === 'playing' && (
          <BottomDock
            expanded={dockExpanded}
            onToggleExpanded={() => setDockExpanded((prev) => !prev)}
            is3DMode={is3DMode}
            onToggle3D={() => setIs3DMode((prev) => !prev)}
            onResetCamera={() => setResetCameraTrigger((prev) => prev + 1)}
            onOpenHistory={() => {
              setThemeDrawerOpen(false);
              setHistoryDrawerOpen(true);
            }}
            onOpenThemes={() => {
              setHistoryDrawerOpen(false);
              setThemeDrawerOpen(true);
            }}
            historyCount={historyPointer}
          />
        )}

        {/* Framer Motion Pause Shield (no backdrop-filter over WebGL!) */}
        <AnimatePresence>
          {!mobile && screen === 'playing' && isPaused && !isGameOver && (
            <motion.div
              key="pause-shield"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-slate-950/72 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 8 }}
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                className="float-surface rounded-3xl px-8 py-6 flex flex-col items-center gap-3 text-center max-w-xs w-full"
                style={{ background: 'var(--bg-drawer)', color: 'var(--text-main)' }}
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{ background: 'var(--bg-subtle)' }}
                >
                  <Pause className="w-6 h-6" style={{ color: 'var(--accent)' }} />
                </div>
                <h2 className="studio-title text-xl font-extrabold">Đang tạm dừng</h2>
                <p className="text-xs opacity-75">
                  Bàn cờ đã được che tạm thời để giữ sự công bằng khi tính giờ.
                </p>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={handleTogglePause}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer mt-1"
                  style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Tiếp tục chơi</span>
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <ThemeColorDrawer
          mobile={mobile}
          open={themeDrawerOpen}
          onClose={() => setThemeDrawerOpen(false)}
          theme={theme}
          onSelectTheme={setTheme}
          is3DMode={is3DMode}
          onSet3DMode={setIs3DMode}
          colors={colors}
          activeTarget={activeColorTarget}
          onSelectTarget={setActiveColorTarget}
          onSetColor={(target, hex) =>
            setColors((prev) => ({ ...prev, [target]: hex }))
          }
          onResetColors={() => setColors({ ...DEFAULT_COLORS })}
          autoContrast={autoContrast}
          onToggleAutoContrast={setAutoContrast}
        />

        <HistoryDrawer
          open={historyDrawerOpen}
          onClose={() => setHistoryDrawerOpen(false)}
          stack={history}
          pointer={historyPointer}
          gameMode={gameMode}
          colors={colors}
          onUndo={handleUndo}
          onUndoPair={handleUndoPair}
          onRedo={handleRedo}
          onJumpTo={handleJumpToHistory}
        />

        <ResultModal
          result={resultModal}
          onClose={() => setResultModal(null)}
          onNewGame={() => startNewGame()}
        />
      </div>
    </MotionConfig>
  );
}
