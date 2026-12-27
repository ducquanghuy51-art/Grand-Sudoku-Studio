import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface NumpadProps {
  correctCounts: number[];
  onInputNumber: (num: number) => void;
}

export function Numpad({ correctCounts, onInputNumber }: NumpadProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.14, type: 'spring', stiffness: 320, damping: 28 }}
      className="w-full max-w-[510px] grid grid-cols-9 gap-1.5 pointer-events-auto"
      role="group"
      aria-label="Bàn phím số từ 1 đến 9"
    >
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
        const remaining = Math.max(0, 9 - (correctCounts[n] ?? 0));
        const done = remaining === 0;
        return (
          <motion.button
            whileHover={done ? undefined : { y: -3, scale: 1.04 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 450, damping: 24 }}
            key={n}
            type="button"
            aria-label={done ? `Số ${n} đã hoàn thành` : `Điền số ${n}, còn lại ${remaining} ô`}
            onClick={(e) => {
              onInputNumber(n);
              e.currentTarget.blur();
            }}
            className={`float-surface rounded-xl py-2 flex flex-col items-center justify-center cursor-pointer ${
              done ? 'opacity-35' : ''
            }`}
          >
            <span className="text-base sm:text-xl font-extrabold leading-none font-mono-num">
              {n}
            </span>
            <span className="text-[10px] font-mono-num font-bold mt-1 opacity-75 h-3.5 flex items-center justify-center">
              {done ? <Check className="w-3 h-3" aria-hidden="true" /> : remaining}
            </span>
          </motion.button>
        );
      })}
    </motion.div>
  );
}
