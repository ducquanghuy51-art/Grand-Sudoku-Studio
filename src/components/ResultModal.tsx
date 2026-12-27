import { AnimatePresence, motion } from 'framer-motion';
import { HeartCrack, Trophy } from 'lucide-react';
import type { ResultSummary } from '../types/sudoku';
import { formatTime } from '../utils/sudokuEngine';

interface ResultModalProps {
  result: ResultSummary | null;
  onClose: () => void;
  onNewGame: () => void;
}

export function ResultModal({ result, onClose, onNewGame }: ResultModalProps) {
  const winnerText =
    result && result.scores[1] > result.scores[2]
      ? 'Người chơi 1 chiến thắng!'
      : result && result.scores[2] > result.scores[1]
        ? 'Người chơi 2 chiến thắng!'
        : 'Hai người chơi hòa điểm!';

  return (
    <AnimatePresence>
      {result && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="result-modal-title"
          className="fixed inset-0 z-50 bg-black/62 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="float-surface rounded-3xl w-full max-w-md p-6 flex flex-col items-center text-center gap-4 shadow-2xl"
            style={{ background: 'var(--bg-drawer)', color: 'var(--text-main)' }}
          >
            <motion.div
              initial={{ scale: 0.5, rotate: -15 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 340, damping: 18 }}
              className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                result.won ? 'bg-amber-500/20 text-amber-500' : 'bg-rose-500/20 text-rose-500'
              }`}
            >
              {result.won ? <Trophy className="w-8 h-8" /> : <HeartCrack className="w-8 h-8" />}
            </motion.div>

            <h3 id="result-modal-title" className="studio-title text-2xl font-extrabold">
              {result.won ? 'Chúc mừng chiến thắng!' : 'Hết mạng! Thử lại nhé'}
            </h3>

            <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
              {result.won
                ? 'Bạn đã chinh phục trọn vẹn bàn cờ Sudoku 3D với tư duy sắc bén.'
                : 'Bạn đã vượt quá giới hạn 3 lỗi cho phép. Bạn có thể dùng Undo để sửa hoặc bắt đầu ván mới.'}
            </p>

            <div className="w-full grid grid-cols-3 gap-2">
              <div className="p-3 rounded-2xl surface-subtle">
                <div className="text-[11px] opacity-75">Thời gian</div>
                <div className="font-mono-num font-extrabold text-base mt-0.5">
                  {formatTime(result.timeSec)}
                </div>
              </div>
              <div className="p-3 rounded-2xl surface-subtle">
                <div className="text-[11px] opacity-75">Số lỗi</div>
                <div className="font-mono-num font-extrabold text-base mt-0.5 text-rose-500">
                  {result.mistakes}
                </div>
              </div>
              <div className="p-3 rounded-2xl surface-subtle">
                <div className="text-[11px] opacity-75">Chính xác</div>
                <div className="font-mono-num font-extrabold text-base mt-0.5 text-emerald-500">
                  {result.accuracy}%
                </div>
              </div>
            </div>

            {result.gameMode === '2P' && (
              <div className="w-full p-3 rounded-2xl surface-subtle text-sm font-bold">
                <div>{winnerText}</div>
                <div className="text-xs opacity-80 mt-1 font-mono-num">
                  P1: {result.scores[1]} đ — P2: {result.scores[2]} đ
                </div>
              </div>
            )}

            <div className="w-full flex gap-2 mt-1">
              <motion.button
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold surface-subtle surface-subtle-hover transition cursor-pointer"
              >
                Xem lại bàn cờ
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={onNewGame}
                className="flex-1 py-2.5 rounded-xl text-xs font-extrabold shadow-sm cursor-pointer hover:brightness-110 transition"
                style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                Chơi ván mới
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
