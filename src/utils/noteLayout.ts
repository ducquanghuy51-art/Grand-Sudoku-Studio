/** Compact, centered rows shared by the touch board and 3D cell texture. */
export function getNoteLayout(notes: readonly number[]): { rows: number[][]; scale: number } {
  const count = Math.min(notes.length, 9);
  const scales = [0, 0.58, 0.43, 0.34, 0.37, 0.31, 0.31, 0.25, 0.25, 0.25];
  const rowCount = count <= 3 ? 1 : count === 4 ? 2 : Math.ceil(count / 3);
  const rows: number[][] = [];
  let offset = 0;
  for (let r = 0; r < rowCount && offset < count; r++) {
    const length = Math.ceil((count - offset) / (rowCount - r));
    rows.push(notes.slice(offset, offset + length));
    offset += length;
  }
  return { rows, scale: scales[count] };
}
