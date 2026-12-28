import { motion } from 'framer-motion';
import { Eraser, Lightbulb, Pencil, Undo2 } from 'lucide-react';

interface ActionToolbarProps {
  notesMode: boolean;
  eraseMode: boolean;
  canUndo: boolean;
  onUndo: () => void;
  onToggleNotesMode: () => void;
  onToggleEraseMode: () => void;
  onSmartHint: () => void;
}

export function ActionToolbar({
  notesMode,
  eraseMode,
  canUndo,
  onUndo,
  onToggleNotesMode,
  onToggleEraseMode,
  onSmartHint,
}: ActionToolbarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08, type: 'spring', stiffness: 320, damping: 28 }}
      className="float-surface rounded-full p-1.5 flex items-center gap-1.5 pointer-events-auto"
    >
      <motion.button
        whileTap={{ scale: 0.94 }}
        type="button"
        disabled={!canUndo}
        title="Hoàn tác 1 bước (Ctrl+Z)"
        aria-label="Hoàn tác"
        onClick={(e) => {
          onUndo();
          e.currentTarget.blur();
        }}
        className="px-3.5 py-2 rounded-full surface-subtle surface-subtle-hover disabled:opacity-35 disabled:cursor-not-allowed transition-colors text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
      >
        <Undo2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Hoàn tác</span>
      </motion.button>

      <motion.button
        whileTap={{ scale: 0.94 }}
        type="button"
        aria-pressed={eraseMode}
        title="Bật/tắt chế độ xóa ô"
        onClick={(e) => {
          onToggleEraseMode();
          e.currentTarget.blur();
        }}
        style={{ background: eraseMode ? 'var(--accent)' : 'var(--bg-subtle)', color: eraseMode ? 'var(--accent-text)' : 'var(--text-main)' }}
        className="px-3.5 py-2 rounded-full transition-colors text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
      >
        <Eraser className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Xóa</span>
      </motion.button>

      <motion.button
        whileTap={{ scale: 0.94 }}
        type="button"
        aria-pressed={notesMode}
        title="Bật/tắt chế độ ghi nháp (Phím N)"
        onClick={(e) => {
          onToggleNotesMode();
          e.currentTarget.blur();
        }}
        className="px-3.5 py-2 rounded-full transition-colors text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        style={{
          background: notesMode ? 'var(--accent)' : 'var(--bg-subtle)',
          color: notesMode ? 'var(--accent-text)' : 'var(--text-main)',
          border: notesMode ? '1px solid transparent' : '1px solid var(--border-subtle)',
        }}
      >
        <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Nháp</span>
      </motion.button>

      <motion.button
        whileTap={{ scale: 0.94 }}
        type="button"
        onClick={(e) => {
          onSmartHint();
          e.currentTarget.blur();
        }}
        className="px-3.5 py-2 rounded-full surface-subtle surface-subtle-hover transition-colors text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
      >
        <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Gợi ý</span>
      </motion.button>
    </motion.div>
  );
}
