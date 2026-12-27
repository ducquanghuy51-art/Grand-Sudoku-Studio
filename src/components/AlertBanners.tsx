import { AnimatePresence, motion } from 'framer-motion';
import type { AlertMessage } from '../types/sudoku';

interface AlertBannersProps {
  alerts: AlertMessage[];
}

export function AlertBanners({ alerts }: AlertBannersProps) {
  return (
    <div
      aria-live="assertive"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none w-[92%] max-w-lg"
    >
      <AnimatePresence>
        {alerts.map((alert) => {
          const cls =
            alert.variant === 'critical'
              ? 'bg-red-600 text-white border-2 border-amber-300 shadow-[0_0_24px_rgba(239,68,68,0.85)]'
              : alert.variant === 'danger'
                ? 'bg-rose-600 text-white border border-rose-300 shadow-xl'
                : 'bg-emerald-600 text-white border border-emerald-300 shadow-xl';

          return (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, y: 18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              role="alert"
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold tracking-wide text-center ${cls}`}
            >
              {alert.text}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
