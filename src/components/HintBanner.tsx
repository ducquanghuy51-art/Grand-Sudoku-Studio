import { motion } from 'framer-motion';
import { Lightbulb, X } from 'lucide-react';
import type { SmartHint } from '../types/sudoku';

interface HintBannerProps {
  hint: SmartHint;
  onApply: () => void;
  onClose: () => void;
}

export function HintBanner({ hint, onApply, onClose }: HintBannerProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      role="status"
      className="w-full max-w-[510px] float-surface rounded-2xl px-4 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pointer-events-auto"
      style={{ borderColor: 'rgba(16, 185, 129, 0.55)' }}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Lightbulb className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
            Gợi ý thông minh · {hint.technique}
          </div>
          <p className="text-xs sm:text-sm font-medium mt-0.5 leading-snug">{hint.reason}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <motion.button
          whileTap={{ scale: 0.93 }}
          type="button"
          onClick={(e) => {
            onApply();
            e.currentTarget.blur();
          }}
          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition shadow-sm cursor-pointer whitespace-nowrap"
        >
          Áp dụng
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.9 }}
          type="button"
          onClick={(e) => {
            onClose();
            e.currentTarget.blur();
          }}
          aria-label="Đóng gợi ý"
          className="p-1.5 rounded-xl surface-subtle surface-subtle-hover transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </motion.button>
      </div>
    </motion.div>
  );
}
