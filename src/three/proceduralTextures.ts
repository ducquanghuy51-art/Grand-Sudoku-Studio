import * as THREE from 'three';
import type { ThemeId } from '../types/sudoku';

export interface CellFaceParams {
  value: number;
  notes: number[];
  isGiven: boolean;
  isSelected: boolean;
  isPeer: boolean;
  isSameDigit: boolean;
  isConflict: boolean;
  isHintTarget: boolean;
  valueColor: string;
  notesColor: string;
  highlightColor: string;
  bgHex: string;
  accentHex: string;
  theme: ThemeId;
  owner: number; // 0 = none/given, 1 = P1, 2 = P2
  is2P: boolean;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generates a soft radial contact shadow texture for grounding the 3D board.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Soft wide radial gradient so shadow edges melt seamlessly with zero hard rectangle clips
  const grad = ctx.createRadialGradient(cx, cy, size * 0.1, cx, cy, size * 0.46);
  grad.addColorStop(0, 'rgba(10, 18, 32, 0.46)');
  grad.addColorStop(0.52, 'rgba(10, 18, 32, 0.22)');
  grad.addColorStop(0.78, 'rgba(10, 18, 32, 0.06)');
  grad.addColorStop(1, 'rgba(10, 18, 32, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural surface albedo + subtle grain for the outer frame / studio floor.
 */
export function createThemeSurfaceTexture(
  theme: ThemeId,
  kind: 'frame' | 'floor',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (theme === 'zen') {
    ctx.fillStyle = kind === 'frame' ? '#855a36' : '#ddd1b7';
    ctx.fillRect(0, 0, size, size);
    // Warm Hinoki wood grain lines
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.05) * 6 + Math.sin(y * 0.17) * 2;
      ctx.strokeStyle =
        kind === 'frame'
          ? `rgba(60, 36, 18, ${(0.04 + 0.06 * Math.abs(Math.sin(y * 0.08))).toFixed(3)})`
          : `rgba(122, 92, 58, ${(0.02 + 0.03 * Math.abs(Math.sin(y * 0.07))).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.018 + wave) * 3.5);
      }
      ctx.stroke();
    }
  } else if (theme === 'cyberpunk') {
    ctx.fillStyle = kind === 'frame' ? '#101836' : '#090f24';
    ctx.fillRect(0, 0, size, size);
    // Subtle precision cyber grid
    const step = kind === 'frame' ? 32 : 64;
    ctx.strokeStyle =
      kind === 'frame' ? 'rgba(0, 229, 255, 0.14)' : 'rgba(0, 229, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  } else if (theme === 'marble') {
    ctx.fillStyle = kind === 'frame' ? '#ba953f' : '#ebe5d8';
    ctx.fillRect(0, 0, size, size);
    // Subtle Carrara veins / brushed gold lines
    if (kind === 'floor') {
      ctx.strokeStyle = 'rgba(130, 118, 96, 0.09)';
      for (let i = 0; i < 16; i++) {
        ctx.lineWidth = 1 + (i % 3) * 0.8;
        ctx.beginPath();
        let x = Math.random() * size;
        let y = 0;
        ctx.moveTo(x, y);
        while (y < size) {
          x += Math.sin(y * 0.02 + i) * 14 + (Math.random() - 0.5) * 10;
          y += 22;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else {
      for (let y = 0; y < size; y += 3) {
        ctx.fillStyle = `rgba(255, 240, 185, ${(0.03 + Math.random() * 0.04).toFixed(3)})`;
        ctx.fillRect(0, y, size, 1.5);
      }
    }
  } else {
    // Notebook architectural paper/drafting board texture
    ctx.fillStyle = kind === 'frame' ? '#26466b' : '#d2dae3';
    ctx.fillRect(0, 0, size, size);
    if (kind === 'floor') {
      ctx.strokeStyle = 'rgba(31, 72, 117, 0.06)';
      ctx.lineWidth = 1;
      const step = 64;
      for (let i = 0; i <= size; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.stroke();
      }
    } else {
      for (let y = 0; y < size; y += 4) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.015 + Math.random() * 0.02).toFixed(3)})`;
        ctx.fillRect(0, y, size, 1);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === 'floor' ? 6 : 2, kind === 'floor' ? 6 : 2);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a linear roughness/micro-grain bump map for realistic tactile tiles.
 */
export function createMicroBumpTexture(): THREE.DataTexture {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const v = 118 + Math.floor(Math.random() * 20);
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Paints a razor-sharp 256×256 tile face canvas for an individual Sudoku cell.
 */
export function paintCellFaceCanvas(
  canvas: HTMLCanvasElement,
  params: CellFaceParams,
): void {
  const size = canvas.width;
  const ctx = canvas.getContext('2d')!;
  const isDark = params.theme === 'cyberpunk';

  ctx.clearRect(0, 0, size, size);

  // Base tile fill
  ctx.fillStyle = params.bgHex;
  ctx.fillRect(0, 0, size, size);

  // Soft subtle top sheen gradient for physical ceramic/keycap depth
  const sheen = ctx.createLinearGradient(0, 0, size, size);
  if (isDark) {
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  } else {
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    sheen.addColorStop(1, 'rgba(15, 23, 42, 0.05)');
  }
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);

  // State overlays (layered cleanly over base tile fill)
  if (params.isPeer && !params.isSelected && !params.isSameDigit) {
    ctx.fillStyle = hexToRgba(params.highlightColor, isDark ? 0.24 : 0.19);
    ctx.fillRect(0, 0, size, size);
  }
  if (params.isSameDigit && !params.isSelected) {
    ctx.fillStyle = hexToRgba(params.highlightColor, isDark ? 0.48 : 0.38);
    ctx.fillRect(0, 0, size, size);
  }
  if (params.isSelected) {
    ctx.fillStyle = hexToRgba(params.highlightColor, isDark ? 0.36 : 0.24);
    ctx.fillRect(0, 0, size, size);
  }
  if (params.isHintTarget) {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
    ctx.fillRect(0, 0, size, size);
  }
  if (params.isConflict) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.38)';
    ctx.fillRect(0, 0, size, size);
  }

  // Subtle recessed inner bevel border
  ctx.strokeStyle = isDark ? 'rgba(0, 229, 255, 0.18)' : 'rgba(15, 23, 42, 0.09)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  // Active border rings
  if (params.isConflict) {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, size - 14, size - 14);
  } else if (params.isHintTarget) {
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, size - 14, size - 14);
  } else if (params.isSelected) {
    ctx.strokeStyle = params.accentHex;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, size - 14, size - 14);
  }

  // Subtle player badge corner dot in 2P mode for placed digits
  if (params.is2P && !params.isGiven && params.value > 0 && (params.owner === 1 || params.owner === 2)) {
    ctx.fillStyle = params.valueColor;
    ctx.beginPath();
    ctx.arc(size - 30, 30, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Main digit OR 3×3 pencil marks
  if (params.value > 0) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = params.isGiven
      ? `800 ${Math.round(size * 0.56)}px "Be Vietnam Pro", system-ui, sans-serif`
      : `800 ${Math.round(size * 0.58)}px "Be Vietnam Pro", system-ui, sans-serif`;

    if (isDark) {
      ctx.shadowColor = params.valueColor;
      ctx.shadowBlur = params.isGiven ? 8 : 18;
    } else if (!params.isGiven) {
      ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 3;
    }

    ctx.fillStyle = params.valueColor;
    ctx.fillText(String(params.value), size / 2, size / 2 + size * 0.03);

    // Subtle engraved underline beneath given digits on notebook/zen/marble
    if (params.isGiven && !isDark) {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = hexToRgba(params.valueColor, 0.16);
      ctx.fillRect(size * 0.32, size * 0.78, size * 0.36, 4);
    }
  } else if (params.notes.length > 0) {
    const notes = params.notes;
    const count = notes.length;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = params.notesColor;
    ctx.globalAlpha = isDark ? 0.68 : 0.62;

    if (count === 1) {
      // Single draft digit sits boldly centered & softly faded like a watermark
      ctx.font = `700 ${Math.round(size * 0.56)}px "Be Vietnam Pro", system-ui, sans-serif`;
      ctx.fillText(String(notes[0]), size / 2, size / 2 + size * 0.03);
    } else if (count === 2) {
      // Two drafts sit centered side by side
      ctx.font = `700 ${Math.round(size * 0.4)}px "Be Vietnam Pro", system-ui, sans-serif`;
      ctx.fillText(String(notes[0]), size * 0.31, size / 2 + size * 0.02);
      ctx.fillText(String(notes[1]), size * 0.69, size / 2 + size * 0.02);
    } else if (count <= 4) {
      // 3-4 drafts fill a balanced centered 2×2 grid
      ctx.font = `700 ${Math.round(size * 0.36)}px "Be Vietnam Pro", system-ui, sans-serif`;
      const ys = [size * 0.31, size * 0.69];
      const xs = [size * 0.31, size * 0.69];
      notes.forEach((d, i) => {
        const row = Math.floor(i / 2);
        const col = i % 2;
        const isLonelyBottom = count === 3 && i === 2;
        const nx = isLonelyBottom ? size / 2 : xs[col];
        ctx.fillText(String(d), nx, ys[row] + size * 0.01);
      });
    } else {
      // 5-9 drafts use a compact centered flow grid (3 columns, 2 or 3 rows)
      const cols = 3;
      const rows = Math.ceil(count / cols);
      const pad = Math.round(size * 0.07);
      const cellW = (size - pad * 2) / cols;
      const cellH = (size - pad * 2) / rows;
      const fontRatio = count <= 6 ? 0.3 : 0.26;
      ctx.font = `700 ${Math.round(size * fontRatio)}px "Be Vietnam Pro", system-ui, sans-serif`;
      notes.forEach((d, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const itemsInRow = row === rows - 1 ? count - row * cols : cols;
        const rowOffset = ((cols - itemsInRow) * cellW) / 2;
        const nx = pad + rowOffset + col * cellW + cellW / 2;
        const ny = pad + row * cellH + cellH / 2 + size * 0.01;
        ctx.fillText(String(d), nx, ny);
      });
    }

    ctx.restore();
  }
}

export function buildCellSignature(params: CellFaceParams): string {
  return [
    params.value,
    params.notes.join(','),
    params.isGiven ? 1 : 0,
    params.isSelected ? 1 : 0,
    params.isPeer ? 1 : 0,
    params.isSameDigit ? 1 : 0,
    params.isConflict ? 1 : 0,
    params.isHintTarget ? 1 : 0,
    params.valueColor,
    params.notesColor,
    params.highlightColor,
    params.bgHex,
    params.accentHex,
    params.theme,
    params.owner,
    params.is2P ? 1 : 0,
  ].join('|');
}
