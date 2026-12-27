import { motion } from 'framer-motion';
import { AlertCircle, Eraser, Heart, Play, User, Users } from 'lucide-react';
import type { Difficulty, GameMode, ThemeId } from '../types/sudoku';

interface TitleScreenProps {
  gameMode: GameMode;
  onChangeGameMode: (mode: GameMode) => void;
  difficulty: Difficulty;
  onChangeDifficulty: (difficulty: Difficulty) => void;
  livesEnabled: boolean;
  onToggleLives: (enabled: boolean) => void;
  instantCheck: boolean;
  onToggleInstantCheck: (enabled: boolean) => void;
  autoEraseNotes: boolean;
  onToggleAutoEraseNotes: (enabled: boolean) => void;
  onStartGame: () => void;
  theme: ThemeId;
}

const DIFFICULTY_PILLS: Array<{ id: Difficulty; label: string }> = [
  { id: 'easy', label: 'Dễ' },
  { id: 'medium', label: 'Trung bình' },
  { id: 'hard', label: 'Khó' },
  { id: 'expert', label: 'Chuyên gia' },
  { id: 'master', label: 'Ác mộng' },
];

export function TitleScreen({
  gameMode,
  onChangeGameMode,
  difficulty,
  onChangeDifficulty,
  livesEnabled,
  onToggleLives,
  instantCheck,
  onToggleInstantCheck,
  autoEraseNotes,
  onToggleAutoEraseNotes,
  onStartGame,
  theme,
}: TitleScreenProps) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-8 pointer-events-none">
      {/* Subtle left calm backdrop gradient over the live Three.js 3D scene for guaranteed legibility */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-[1]"
        style={{
          background:
            theme === 'cyberpunk'
              ? 'linear-gradient(95deg, rgba(7,11,26,0.9) 0%, rgba(7,11,26,0.58) 42%, rgba(7,11,26,0) 78%)'
              : 'linear-gradient(95deg, var(--bg-page) 0%, rgba(255,255,255,0.22) 40%, rgba(255,255,255,0) 74%)',
        }}
      />

      <div className="relative z-10 hidden sm:block h-4" />

      {/* Left Column: Staggered Framer Motion Lockup + Floating Setup Card */}
      <motion.div
        initial={{ opacity: 0, x: -28 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -36, transition: { duration: 0.25 } }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="relative z-10 w-full max-w-[400px] flex flex-col gap-6 my-auto pointer-events-auto"
      >
        {/* Custom Mini 9x9 Emblem + Title Lockup */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, type: 'spring', stiffness: 280, damping: 24 }}
          className="flex items-center gap-3.5"
        >
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 float-surface"
            aria-hidden="true"
          >
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <rect
                x="2"
                y="2"
                width="24"
                height="24"
                rx="4"
                stroke="var(--accent)"
                strokeWidth="2"
              />
              <line x1="10" y1="2" x2="10" y2="26" stroke="var(--accent)" strokeWidth="1.4" opacity="0.45" />
              <line x1="18" y1="2" x2="18" y2="26" stroke="var(--accent)" strokeWidth="1.4" opacity="0.45" />
              <line x1="2" y1="10" x2="26" y2="10" stroke="var(--accent)" strokeWidth="1.4" opacity="0.45" />
              <line x1="2" y1="18" x2="26" y2="18" stroke="var(--accent)" strokeWidth="1.4" opacity="0.45" />
              <circle cx="6" cy="6" r="2.2" fill="#e11d48" />
              <circle cx="14" cy="14" r="2.2" fill="#06b6d4" />
              <circle cx="22" cy="22" r="2.2" fill="var(--accent)" />
            </svg>
          </div>
          <div>
            <h1 className="studio-title text-2xl sm:text-3xl font-extrabold tracking-tight leading-none">
              GRAND SUDOKU 3D
            </h1>
            <p className="text-[11px] sm:text-xs font-semibold tracking-wider uppercase mt-1.5 opacity-70">
              Không gian Three.js 3D thực · Studio
            </p>
          </div>
        </motion.div>

        {/* Clean Single Floating Setup Card */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.14, type: 'spring', stiffness: 250, damping: 24 }}
          className="float-surface rounded-2xl p-5 flex flex-col gap-4"
        >
          {/* Mode */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold opacity-80">Chế độ chơi</span>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Chọn chế độ chơi">
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                aria-pressed={gameMode === '1P'}
                onClick={() => onChangeGameMode('1P')}
                className="py-2.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                style={{
                  background: gameMode === '1P' ? 'var(--accent)' : 'var(--bg-subtle)',
                  color: gameMode === '1P' ? 'var(--accent-text)' : 'var(--text-main)',
                }}
              >
                <User className="w-3.5 h-3.5" aria-hidden="true" />
                <span>1 Người chơi</span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                aria-pressed={gameMode === '2P'}
                onClick={() => onChangeGameMode('2P')}
                className="py-2.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                style={{
                  background: gameMode === '2P' ? 'var(--accent)' : 'var(--bg-subtle)',
                  color: gameMode === '2P' ? 'var(--accent-text)' : 'var(--text-main)',
                }}
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>2 Người chơi</span>
              </motion.button>
            </div>
          </div>

          {/* Difficulty */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold opacity-80">Độ khó (1 lời giải duy nhất)</span>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Chọn độ khó">
              {DIFFICULTY_PILLS.map((d) => {
                const active = difficulty === d.id;
                return (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    key={d.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeDifficulty(d.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      d.id === 'master' ? 'col-span-2' : ''
                    }`}
                    style={{
                      background: active ? 'var(--accent)' : 'var(--bg-subtle)',
                      color: active ? 'var(--accent-text)' : 'var(--text-main)',
                    }}
                  >
                    {d.label}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Selectable Rule Cards */}
          <div
            className="pt-3 flex flex-col gap-2"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            <span className="text-xs font-bold opacity-80">Luật hỗ trợ</span>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Luật hỗ trợ">
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                aria-pressed={livesEnabled}
                onClick={() => onToggleLives(!livesEnabled)}
                className="px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer flex flex-col gap-0.5"
                style={{
                  background: livesEnabled ? 'var(--accent)' : 'var(--bg-subtle)',
                  color: livesEnabled ? 'var(--accent-text)' : 'var(--text-main)',
                }}
              >
                <span className="text-xs font-bold flex items-center gap-1.5 leading-snug whitespace-nowrap">
                  <Heart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Giới hạn 3 mạng</span>
                </span>
                <span
                  className={`text-[11px] leading-snug ${
                    livesEnabled ? 'opacity-85' : 'opacity-65'
                  }`}
                >
                  Sai 3 lần sẽ thua ván
                </span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                aria-pressed={instantCheck}
                onClick={() => onToggleInstantCheck(!instantCheck)}
                className="px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer flex flex-col gap-0.5"
                style={{
                  background: instantCheck ? 'var(--accent)' : 'var(--bg-subtle)',
                  color: instantCheck ? 'var(--accent-text)' : 'var(--text-main)',
                }}
              >
                <span className="text-xs font-bold flex items-center gap-1.5 leading-snug whitespace-nowrap">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Báo lỗi ngay</span>
                </span>
                <span
                  className={`text-[11px] leading-snug ${
                    instantCheck ? 'opacity-85' : 'opacity-65'
                  }`}
                >
                  Tô đỏ khi điền sai đáp án
                </span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                aria-pressed={autoEraseNotes}
                onClick={() => onToggleAutoEraseNotes(!autoEraseNotes)}
                className="col-span-2 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer flex flex-col gap-0.5"
                style={{
                  background: autoEraseNotes ? 'var(--accent)' : 'var(--bg-subtle)',
                  color: autoEraseNotes ? 'var(--accent-text)' : 'var(--text-main)',
                }}
              >
                <span className="text-xs font-bold flex items-center gap-1.5 leading-snug">
                  <Eraser className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Tự xóa nháp trùng</span>
                </span>
                <span
                  className={`text-[11px] leading-snug ${
                    autoEraseNotes ? 'opacity-85' : 'opacity-65'
                  }`}
                >
                  Tự dọn số nháp cùng hàng, cột và khối 3×3 khi điền đúng
                </span>
              </motion.button>
            </div>
          </div>

          {/* Primary Start CTA */}
          <motion.button
            whileHover={{ scale: 1.015, filter: 'brightness(1.08)' }}
            whileTap={{ scale: 0.97 }}
            type="button"
            data-start="true"
            onClick={onStartGame}
            className="w-full py-3 px-4 rounded-xl text-sm font-bold shadow-md transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Bắt đầu ván đấu</span>
          </motion.button>
        </motion.div>
      </motion.div>

      {/* Quiet Single-Line Control Hint at Bottom */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.7 }}
        transition={{ delay: 0.28 }}
        className="relative z-10 text-xs pt-6"
      >
        Kéo chuột xoay 3D · Cuộn thu phóng · Nhấp chọn ô · Phím 1–9 điền số · Enter bắt đầu
      </motion.p>
    </div>
  );
}
