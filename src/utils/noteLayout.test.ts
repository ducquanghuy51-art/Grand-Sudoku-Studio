import test from 'node:test';
import assert from 'node:assert/strict';
import { getNoteLayout } from './noteLayout';

test('notes form compact centered rows without losing digits', () => {
  for (let count = 1; count <= 9; count++) {
    const digits = Array.from({ length: count }, (_, i) => i + 1);
    const { rows, scale } = getNoteLayout(digits);
    assert.deepEqual(rows.flat(), digits);
    assert.ok(rows.every(row => row.length <= 3));
    assert.ok(rows.length * scale <= 0.8);
    assert.ok(scale > 0);
  }
  assert.deepEqual(getNoteLayout([2]).rows, [[2]]);
  assert.deepEqual(getNoteLayout([2, 4, 6, 8]).rows, [[2, 4], [6, 8]]);
});
