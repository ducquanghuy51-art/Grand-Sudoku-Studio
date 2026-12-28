import { AnimatePresence, motion } from 'framer-motion';
import { Box, Check, Layers, Palette, RotateCcw, X } from 'lucide-react';
import type { ColorPalette, ColorTarget, ThemeId } from '../types/sudoku';
import {
  COLOR_TARGET_OPTIONS,
  CURATED_SWATCHES,
  THEME_OPTIONS,
  hexToHsl,
  hslToHex,
} from '../utils/themeColor';

interface ThemeColorDrawerProps {
  mobile?: boolean;
  open: boolean;
  onClose: () => void;
  theme: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
  is3DMode: boolean;
  onSet3DMode: (enabled: boolean) => void;
  colors: ColorPalette;
  activeTarget: ColorTarget;
  onSelectTarget: (target: ColorTarget) => void;
  onSetColor: (target: ColorTarget, hex: string) => void;
  onResetColors: () => void;
  autoContrast: boolean;
  onToggleAutoContrast: (enabled: boolean) => void;
}

export function ThemeColorDrawer({
  mobile = false,
  open,
  onClose,
  theme,
  onSelectTheme,
  is3DMode,
  onSet3DMode,
  colors,
  activeTarget,
  onSelectTarget,
  onSetColor,
  onResetColors,
  autoContrast,
  onToggleAutoContrast,
}: ThemeColorDrawerProps) {
  const activeHex = colors[activeTarget];
  const hsl = hexToHsl(activeHex);

  const handleHsl = (h: number, s: number, l: number) => {
    onSetColor(activeTarget, hslToHex(h, s, l));
  };

  const satGradient = `linear-gradient(to right, ${hslToHex(hsl.h, 0, hsl.l)}, ${hslToHex(hsl.h, 100, hsl.l)})`;
  const lightGradient = `linear-gradient(to right, ${hslToHex(hsl.h, hsl.s, 8)}, ${hslToHex(hsl.h, hsl.s, 50)}, ${hslToHex(hsl.h, hsl.s, 96)})`;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="theme-drawer-title"
        >
          {/* Subtle animated scrim */}
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            type="button"
            aria-label="Đóng bảng chủ đề"
            onClick={onClose}
            className="flex-1 bg-black/22 cursor-default"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="drawer-surface w-full max-w-[360px] h-full flex flex-col"
          >
            {/* Drawer Header */}
            <div
              className="px-5 py-4 flex items-center justify-between gap-2 shrink-0"
              style={{ borderBottom: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h2 id="theme-drawer-title" className="text-sm font-extrabold">
                  Chủ đề & Phổ màu 3D
                </h2>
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

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto custom-scroll px-5 py-4 flex flex-col gap-5">
              {/* 4 Theme Style Cards */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold opacity-75">Phong cách bàn cờ 3D</span>
                <div className="flex flex-col gap-2">
                  {THEME_OPTIONS.map((opt) => {
                    const active = opt.id === theme;
                    return (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectTheme(opt.id)}
                        className="w-full px-3.5 py-3 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                        style={{
                          background: active ? 'var(--accent)' : 'var(--bg-subtle)',
                          color: active ? 'var(--accent-text)' : 'var(--text-main)',
                        }}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold leading-tight truncate">
                            {opt.label}
                          </div>
                          <div
                            className="text-[11px] mt-0.5 truncate"
                            style={{ opacity: active ? 0.85 : 0.7 }}
                          >
                            {opt.description}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                          {opt.dots.map((dotHex, idx) => (
                            <span
                              key={idx}
                              className="w-4 h-4 rounded-full border border-black/15"
                              style={{ background: dotHex }}
                            />
                          ))}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* 3D / 2D Display Mode */}
              {!mobile && <div className="flex flex-col gap-2">
                <span className="text-xs font-bold opacity-75">Góc nhìn bàn cờ</span>
                <div className="grid grid-cols-2 gap-2">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    aria-pressed={is3DMode}
                    onClick={() => onSet3DMode(true)}
                    className="py-2.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    style={{
                      background: is3DMode ? 'var(--accent)' : 'var(--bg-subtle)',
                      color: is3DMode ? 'var(--accent-text)' : 'var(--text-main)',
                    }}
                  >
                    <Box className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>3D Điện ảnh</span>
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    aria-pressed={!is3DMode}
                    onClick={() => onSet3DMode(false)}
                    className="py-2.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    style={{
                      background: !is3DMode ? 'var(--accent)' : 'var(--bg-subtle)',
                      color: !is3DMode ? 'var(--accent-text)' : 'var(--text-main)',
                    }}
                  >
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>2D Phẳng</span>
                  </motion.button>
                </div>
              </div>}

              {/* Color Palette Section */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold opacity-75">Phổ màu tùy chỉnh</span>
                  <div className="flex items-center gap-2">
                    <span
                      data-testid="hsl-preview-hex"
                      className="text-xs font-mono-num font-bold opacity-80"
                    >
                      {activeHex.toUpperCase()}
                    </span>
                    <motion.button
                      whileTap={{ scale: 0.88, rotate: -35 }}
                      type="button"
                      onClick={onResetColors}
                      title="Đặt lại màu mặc định"
                      aria-label="Đặt lại màu mặc định"
                      className="p-1 rounded-lg surface-subtle surface-subtle-hover cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </motion.button>
                  </div>
                </div>

                {/* Target selector tabs */}
                <div
                  className="grid grid-cols-3 gap-1.5"
                  role="group"
                  aria-label="Chọn thành phần để đổi màu"
                >
                  {COLOR_TARGET_OPTIONS.map((opt) => {
                    const isActive = opt.key === activeTarget;
                    return (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        key={opt.key}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onSelectTarget(opt.key)}
                        className="py-1.5 px-2 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        style={{
                          background: isActive ? 'var(--accent)' : 'var(--bg-subtle)',
                          color: isActive ? 'var(--accent-text)' : 'var(--text-main)',
                        }}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/60 shrink-0"
                          style={{ background: colors[opt.key] }}
                          aria-hidden="true"
                        />
                        <span>{opt.label}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Curated Swatches 2x6 Grid with Checkmark */}
                <div className="grid grid-cols-6 gap-2">
                  {CURATED_SWATCHES.map((sw) => {
                    const selected = activeHex.toLowerCase() === sw.hex.toLowerCase();
                    const isLight = sw.hex.toLowerCase() === '#f8fafc';
                    return (
                      <motion.button
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.92 }}
                        key={sw.hex}
                        type="button"
                        title={sw.name}
                        aria-label={`Chọn màu ${sw.name}`}
                        onClick={() => onSetColor(activeTarget, sw.hex)}
                        className="aspect-square rounded-xl border flex items-center justify-center cursor-pointer shadow-sm"
                        style={{
                          background: sw.hex,
                          borderColor: selected ? 'var(--text-main)' : 'rgba(15,23,42,0.16)',
                          borderWidth: selected ? '2px' : '1px',
                        }}
                      >
                        {selected && (
                          <Check
                            className="w-4 h-4"
                            style={{ color: isLight ? '#0f172a' : '#ffffff' }}
                            strokeWidth={3}
                          />
                        )}
                      </motion.button>
                    );
                  })}
                </div>

                {/* Dynamic HSL Gradient Sliders */}
                <div className="surface-subtle rounded-2xl p-3.5 flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span>Sắc độ (Hue)</span>
                      <span className="font-mono-num">{hsl.h}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      value={hsl.h}
                      aria-label="Sắc độ H"
                      onChange={(e) => handleHsl(parseInt(e.target.value, 10), hsl.s, hsl.l)}
                      className="studio-range w-full"
                      style={{
                        background:
                          'linear-gradient(to right, #ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
                      }}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span>Độ bão hòa (Saturation)</span>
                      <span className="font-mono-num">{hsl.s}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={hsl.s}
                      aria-label="Độ bão hòa S"
                      onChange={(e) => handleHsl(hsl.h, parseInt(e.target.value, 10), hsl.l)}
                      className="studio-range w-full"
                      style={{ background: satGradient }}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span>Độ sáng (Lightness)</span>
                      <span className="font-mono-num">{hsl.l}%</span>
                    </div>
                    <input
                      type="range"
                      min={8}
                      max={94}
                      value={hsl.l}
                      aria-label="Độ sáng L"
                      onChange={(e) => handleHsl(hsl.h, hsl.s, parseInt(e.target.value, 10))}
                      className="studio-range w-full"
                      style={{ background: lightGradient }}
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between text-xs font-semibold cursor-pointer pt-1">
                  <span>Tự động cân chỉnh tương phản</span>
                  <input
                    type="checkbox"
                    checked={autoContrast}
                    onChange={(e) => onToggleAutoContrast(e.target.checked)}
                    className="w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
