import type { ColorPalette, ColorTarget, ThemeId } from '../types/sudoku';

export interface CuratedSwatch {
  name: string;
  hex: string;
}

export const CURATED_SWATCHES: CuratedSwatch[] = [
  { name: 'Đỏ Ruby', hex: '#e11d48' },
  { name: 'Xanh Cobalt', hex: '#2563eb' },
  { name: 'Vàng Hoàng Kim', hex: '#d97706' },
  { name: 'Xanh Ngọc Lục Bảo', hex: '#059669' },
  { name: 'Tím Hoàng Gia', hex: '#7c3aed' },
  { name: 'Hồng Rose Gold', hex: '#ec4899' },
  { name: 'Cam San Hô', hex: '#ea580c' },
  { name: 'Xanh Cyan', hex: '#06b6d4' },
  { name: 'Đen Obsidian', hex: '#1e2430' },
  { name: 'Trắng Ngọc Trai', hex: '#f8fafc' },
  { name: 'Xanh Rêu', hex: '#65a30d' },
  { name: 'Đỏ Rượu Vang', hex: '#9f1239' },
];

export const DEFAULT_COLORS: ColorPalette = {
  given: '#1e3a5f',
  p1: '#06b6d4',
  p2: '#d946ef',
  notes: '#64748b',
  highlight: '#3b82f6',
};

export const COLOR_TARGET_OPTIONS: Array<{ key: ColorTarget; label: string }> = [
  { key: 'given', label: 'Số đề' },
  { key: 'p1', label: 'Người 1' },
  { key: 'p2', label: 'Người 2' },
  { key: 'notes', label: 'Nháp' },
  { key: 'highlight', label: 'Tô sáng' },
];

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  description: string;
  dots: [string, string, string];
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: 'zen',
    label: 'Zen Gỗ Hinoki',
    description: 'Gỗ bách Nhật Bản thủ công, ánh sáng ấm',
    dots: ['#d4a76a', '#6b4423', '#8b4513'],
  },
  {
    id: 'cyberpunk',
    label: 'Cyberpunk Neon',
    description: 'Lưới không gian phát sáng, tương phản cao',
    dots: ['#0f172a', '#00e5ff', '#ff1ea6'],
  },
  {
    id: 'marble',
    label: 'Cẩm Thạch Hoàng Gia',
    description: 'Đá cẩm thạch kem mịn, viền vàng kim',
    dots: ['#f8f5ee', '#b8860b', '#1e2430'],
  },
  {
    id: 'notebook',
    label: 'Giấy Kẻ Ô Cổ Điển',
    description: 'Vở ô ly học đường 3D dịu mắt, nét mực rõ',
    dots: ['#f4f3ef', '#3d638e', '#c0392b'],
  },
];

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(expanded, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

export function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) =>
    ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(255 * f(0), 255 * f(8), 255 * f(4));
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const rgb = hexToRgb(hex);
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function getLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const a = [r, g, b].map((v) => {
    const norm = v / 255;
    return norm <= 0.03928 ? norm / 12.92 : Math.pow((norm + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getLuminance(hex1);
  const l2 = getLuminance(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function getThemeCellBgHex(theme: ThemeId): string {
  if (theme === 'cyberpunk') return '#0d132b';
  if (theme === 'zen') return '#faf4e6';
  if (theme === 'marble') return '#fffdf9';
  return '#f7f6f2';
}

export function getReadableColor(
  hex: string,
  theme: ThemeId,
  autoContrast: boolean,
): string {
  if (!autoContrast) return hex;
  const bgHex = getThemeCellBgHex(theme);
  if (getContrastRatio(hex, bgHex) >= 4.2) return hex;

  const bgLum = getLuminance(bgHex);
  const hsl = hexToHsl(hex);
  const step = bgLum < 0.35 ? 6 : -6;
  let testL = hsl.l;

  for (let i = 0; i < 15; i++) {
    testL = Math.max(8, Math.min(94, testL + step));
    const candidate = hslToHex(hsl.h, hsl.s, testL);
    if (getContrastRatio(candidate, bgHex) >= 4.2) return candidate;
  }

  return bgLum < 0.35 ? '#f8fafc' : '#0f172a';
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
