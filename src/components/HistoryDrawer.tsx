import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { History, Redo2, Rewind, Undo2, X } from 'lucide-react';
import type { ColorPalette, GameMode, HistoryEntry } from '../types/sudoku';

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  stack: HistoryEntry[];
  pointer: number;
  gameMode: GameMode;
  colors: ColorPalette;
  onUndo: () => void;
  onUndoPair: () => void;
  onRedo: () => void;
  onJumpTo: (index: number) => void;
}

export function HistoryDrawer({
  open,
  onClose,
  stack,
  pointer,
  gameMode,
  colors,
  onUndo,
  onUndoPair,
  onRedo,
  onJumpTo,
}: HistoryDrawerProps) {
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [open, stack.length]);

  const canUndo = pointer > 0;
  const canUndoPair = gameMode === '2P' && pointer >= 2;
  const canRedo = pointer < stack.length - 1;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-drawer-title"
        >
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            type="button"
            aria-label="Đóng bảng lịch sử"
            onClick={onClose}
            className="flex-1 bg-black/22 cursor-default"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="drawer-surface w-full max-w-[340px] h-full flex flex-col"
          >
            <div
              className="px-5 py-4 flex items-center justify-between gap-2 shrink-0"
              style={{ borderBottom: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2">
                <History className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <div>
                  <h2 id="history-drawer-title" className="text-sm font-extrabold leading-tight">
                    Lịch sử & Time-Travel
                  </h2>
                  <p className="text-[11px] opacity-70 font-mono-num">
                    {pointer} / {stack.length - 1} bước
                  </p>
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.9 }}
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="w-8 h-8 rounded-lg surface-subtle surface-subtle-hover flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="px-5 pt-3 pb-2 shrink-0 grid grid-cols-3 gap-1.5">
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                className="py-2 px-2 rounded-xl text-xs font-bold surface-subtle surface-subtle-hover disabled:opacity-35 disabled:cursor-not-allowed transition flex items-center justify-center gap-1 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Undo</span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                disabled={!canUndoPair}
                onClick={onUndoPair}
                className="py-2 px-2 rounded-xl text-xs font-bold surface-subtle surface-subtle-hover disabled:opacity-35 disabled:cursor-not-allowed transition flex items-center justify-center gap-1 cursor-pointer"
              >
                <Rewind className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lùi cặp</span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                className="py-2 px-2 rounded-xl text-xs font-bold surface-subtle surface-subtle-hover disabled:opacity-35 disabled:cursor-not-allowed transition flex items-center justify-center gap-1 cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Redo</span>
              </motion.button>
            </div>

            <div
              ref={listRef}
              data-testid="history-list"
              className="flex-1 overflow-y-auto custom-scroll px-5 pb-5 flex flex-col gap-1.5"
            >
              {stack.map((item, idx) => {
                const m = item.meta;
                const isCurrent = idx === pointer;
                const isFuture = idx > pointer;
                const dotColor =
                  m.player === 2 ? colors.p2 : m.player === 1 ? colors.p1 : '#94a3b8';

                const statusLabel =
                  m.status === 'error'
                    ? { text: 'Lỗi', cls: 'text-rose-500' }
                    : m.status === 'valid'
                      ? { text: 'Hợp lệ', cls: 'text-emerald-600' }
                      : m.status === 'note'
                        ? { text: 'Nháp', cls: 'text-sky-500' }
                        : { text: 'Gốc', cls: 'opacity-65' };

                return (
                  <motion.button
                    layout
                    key={`${idx}-${m.timeStr}-${m.coord}`}
                    type="button"
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => onJumpTo(idx)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs transition flex items-center justify-between gap-2 cursor-pointer ${
                      isCurrent ? 'font-bold shadow-sm' : isFuture ? 'opacity-45 hover:opacity-80' : ''
                    }`}
                    style={{
                      borderColor: isCurrent ? 'var(--accent)' : 'var(--border-subtle)',
                      background: isCurrent ? 'var(--bg-subtle-hover)' : 'transparent',
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: dotColor }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="font-mono-num opacity-60">#{idx}</span>
                          <span className="font-bold">{m.coord}</span>
                          <span className="opacity-85 truncate">{m.actionText}</span>
                        </div>
                        <div className="text-[10px] opacity-65 font-mono-num">
                          {m.timeStr}
                          {m.player ? ` · P${m.player}` : ''}
                        </div>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold shrink-0 ${statusLabel.cls}`}>
                      {statusLabel.text}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
