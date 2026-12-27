import { AnimatePresence, motion } from 'framer-motion';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Heart,
  History,
  Layers,
  Maximize2,
  Palette,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ColorPalette, Difficulty, GameMode, PlayerScores } from '../types/sudoku';
import { formatTime } from '../utils/sudokuEngine';

const SHORT_DIFFICULTY: Record<Difficulty, string> = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
  expert: 'Chuyên gia',
  master: 'Ác mộng',
};

interface TopHudProps {
  secondsElapsed: number;
  difficulty: Difficulty;
  gameMode: GameMode;
  currentPlayer: 1 | 2;
  scores: PlayerScores;
  livesEnabled: boolean;
  maxLives: number;
  mistakes: number;
  moveCount: number;
  colors: ColorPalette;
  muted: boolean;
  onToggleMute: () => void;
  volume: number;
  onChangeVolume: (vol: number) => void;
  isPaused: boolean;
  onTogglePause: () => void;
  onRestartPuzzle: () => void;
  onBackToTitle: () => void;
}

export function TopHud({
  secondsElapsed,
  difficulty,
  gameMode,
  currentPlayer,
  scores,
  livesEnabled,
  maxLives,
  mistakes,
  moveCount,
  colors,
  muted,
  onToggleMute,
  volume,
  onChangeVolume,
  isPaused,
  onTogglePause,
  onRestartPuzzle,
  onBackToTitle,
}: TopHudProps) {
  const remainingLives = Math.max(0, maxLives - mistakes);
  const badgeBg =
    gameMode === '2P'
      ? currentPlayer === 1
        ? colors.p1
        : colors.p2
      : 'var(--accent)';

  const primaryLabel =
    gameMode === '2P'
      ? `Lượt Người ${currentPlayer} (${scores[currentPlayer]} đ)`
      : `Đang giải đố`;

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      className="w-full flex flex-wrap items-center justify-between gap-2.5 pointer-events-none"
    >
      {/* Top-Left Compact Status Pill Card */}
      <div className="float-surface rounded-2xl px-3 py-2 flex items-center gap-3 min-w-0 pointer-events-auto">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs text-white shrink-0 font-mono-num"
          style={{ background: badgeBg }}
          aria-hidden="true"
        >
          {gameMode === '2P' ? `P${currentPlayer}` : '9×9'}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold leading-tight truncate">
            <span>{primaryLabel}</span>
            <span className="font-mono-num opacity-75">{formatTime(secondsElapsed)}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono-num opacity-75 mt-0.5 whitespace-nowrap">
            <span>{SHORT_DIFFICULTY[difficulty]}</span>
            <span aria-hidden="true">·</span>
            <span>{moveCount} nước</span>
            <span aria-hidden="true">·</span>
            {livesEnabled ? (
              <span
                className="inline-flex items-center gap-0.5"
                aria-label={`Còn ${remainingLives} trên ${maxLives} mạng`}
              >
                {Array.from({ length: maxLives }, (_, i) => (
                  <Heart
                    key={i}
                    className={`w-3 h-3 ${
                      i < remainingLives ? 'text-rose-500 fill-rose-500' : 'opacity-30'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </span>
            ) : (
              <span>{mistakes} lỗi</span>
            )}
            {gameMode === '2P' && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  P1 {scores[1]}–{scores[2]} P2
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Top-Right Compact Utility Pill Cluster */}
      <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
        <div className="float-surface rounded-2xl px-3 py-2 flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              onToggleMute();
              e.currentTarget.blur();
            }}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="cursor-pointer hover:opacity-75 transition"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            aria-label="Âm lượng"
            onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
            className="hidden sm:block w-20 cursor-pointer"
          />
        </div>

        <motion.button
          whileTap={{ scale: 0.94 }}
          type="button"
          onClick={(e) => {
            onTogglePause();
            e.currentTarget.blur();
          }}
          className="float-surface rounded-2xl px-3 sm:px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 hover:brightness-95 transition whitespace-nowrap cursor-pointer"
        >
          {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span>{isPaused ? 'Tiếp tục' : 'Tạm dừng'}</span>
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.94 }}
          type="button"
          onClick={(e) => {
            onRestartPuzzle();
            e.currentTarget.blur();
          }}
          className="float-surface rounded-2xl px-3 sm:px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 hover:brightness-95 transition whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Chơi lại</span>
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.94 }}
          type="button"
          onClick={(e) => {
            onBackToTitle();
            e.currentTarget.blur();
          }}
          className="float-surface rounded-2xl px-3 sm:px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 hover:brightness-95 transition whitespace-nowrap cursor-pointer"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Ván mới</span>
        </motion.button>
      </div>
    </motion.header>
  );
}

interface BottomDockProps {
  expanded: boolean;
  onToggleExpanded: () => void;
  is3DMode: boolean;
  onToggle3D: () => void;
  onResetCamera: () => void;
  onOpenHistory: () => void;
  onOpenThemes: () => void;
  historyCount: number;
}

export function BottomDock({
  expanded,
  onToggleExpanded,
  is3DMode,
  onToggle3D,
  onResetCamera,
  onOpenHistory,
  onOpenThemes,
  historyCount,
}: BottomDockProps) {
  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[96vw]">
      <motion.button
        whileTap={{ scale: 0.96 }}
        type="button"
        onClick={(e) => {
          onToggleExpanded();
          e.currentTarget.blur();
        }}
        className={`float-surface px-3.5 py-1 text-[11px] font-bold flex items-center gap-1 opacity-95 hover:opacity-100 transition cursor-pointer whitespace-nowrap ${
          expanded ? 'rounded-t-xl rounded-b-none border-b-0 -mb-px relative z-10' : 'rounded-full'
        }`}
      >
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>{expanded ? 'Ẩn điều khiển' : 'Hiện điều khiển'}</span>
      </motion.button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="dock-bar"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="float-surface rounded-full p-1.5 flex items-center gap-1 sm:gap-1.5 max-w-full"
            role="toolbar"
            aria-label="Điều khiển nhanh"
          >
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              aria-pressed={is3DMode}
              onClick={(e) => {
                onToggle3D();
                e.currentTarget.blur();
              }}
              className="px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-bold surface-subtle surface-subtle-hover transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {is3DMode ? <Box className="w-3.5 h-3.5 shrink-0" /> : <Layers className="w-3.5 h-3.5 shrink-0" />}
              <span className="hidden sm:inline">{is3DMode ? '3D Điện ảnh' : '2D Phẳng'}</span>
              <span className="sm:hidden">{is3DMode ? '3D' : '2D'}</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              title="Đặt lại góc nhìn bao quát"
              onClick={(e) => {
                onResetCamera();
                e.currentTarget.blur();
              }}
              className="px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-bold surface-subtle surface-subtle-hover transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              <span>Bao quát</span>
            </motion.button>

            <span
              aria-hidden="true"
              className="w-px h-5 bg-current opacity-15 mx-0.5 shrink-0"
            />

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={(e) => {
                onOpenHistory();
                e.currentTarget.blur();
              }}
              className="px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-bold surface-subtle surface-subtle-hover transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <History className="w-3.5 h-3.5 shrink-0" />
              <span>
                Lịch sử
                {historyCount > 0 && (
                  <span className="hidden sm:inline opacity-70 ml-1">({historyCount})</span>
                )}
              </span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={(e) => {
                onOpenThemes();
                e.currentTarget.blur();
              }}
              className="px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-bold surface-subtle surface-subtle-hover transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span>Chủ đề</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
