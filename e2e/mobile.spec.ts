import { test, expect } from '@playwright/test';
for (const size of [{width:390,height:844},{width:873,height:393},{width:800,height:1280},{width:1280,height:800}]) {
  test('touch board fits '+size.width+'x'+size.height, async ({page}) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await page.getByRole('button',{name:'Ván mới'}).click();
    const board = page.getByRole('group',{name:'Bàn Sudoku 9 nhân 9'});
    await expect(board).toBeVisible();
    await expect(board.getByRole('button')).toHaveCount(81);
    const b = (await board.boundingBox())!;
    const pad = (await page.getByRole('group',{name:'Bàn phím số'}).boundingBox())!;
    for (const rect of [b,pad]) {
      expect(rect.x).toBeGreaterThanOrEqual(0); expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.x+rect.width).toBeLessThanOrEqual(size.width);
      expect(rect.y+rect.height).toBeLessThanOrEqual(size.height);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      document.documentElement.scrollHeight <= innerHeight)).toBe(true);
  });
}
test('notes, undo and resume survive a reload', async ({page}) => {
  await page.setViewportSize({width:390,height:844}); await page.goto('/');
  await page.getByRole('button',{name:'Ván mới'}).click();
  await page.getByRole('button',{name:/Hàng \d+, cột \d+, trống/}).first().click();
  await page.getByRole('button',{name:'Nháp'}).click();
  await page.getByRole('button',{name:'Điền số 4'}).click();
  await expect(page.getByRole('button',{name:/nháp 4/})).toBeVisible();
  await page.getByRole('button',{name:'Hoàn tác'}).click();
  await page.getByRole('button',{name:'Trang chủ'}).click();
  await page.reload();
  await page.getByRole('button',{name:'Tiếp tục'}).click();
  await expect(page.getByRole('group',{name:'Bàn Sudoku 9 nhân 9'})).toBeVisible();
  await page.getByRole('button',{name:'Tạm dừng'}).click();
  await expect(page.getByRole('status')).toContainText('Đã tạm dừng');
  await expect(page.getByRole('dialog',{name:'Tạm dừng'})).toHaveCount(0);
  await page.getByRole('button',{name:'Tiếp tục'}).click();
  await expect(page.getByRole('status')).toHaveCount(0);
});

test('erase and pencil are mutually exclusive tools', async ({page}) => {
  await page.setViewportSize({width:800,height:1280}); await page.goto('/');
  await expect(page.getByRole('button',{name:/Hai người/})).toHaveCount(0);
  await page.getByRole('button',{name:'Ván mới'}).click();
  const cell = page.getByRole('button',{name:/Hàng \d+, cột \d+, trống/}).first();
  await cell.click(); await page.getByRole('button',{name:'Điền số 4'}).click();
  await page.getByRole('button',{name:'Nháp'}).click();
  await expect(page.getByRole('button',{name:'Nháp'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Xóa'}).click();
  await expect(page.getByRole('button',{name:'Nháp'})).toHaveAttribute('aria-pressed','false');
  await expect(page.getByRole('button',{name:'Xóa'})).toHaveAttribute('aria-pressed','true');
  const selected = page.getByRole('group',{name:'Bàn Sudoku 9 nhân 9'}).getByRole('button',{pressed:true});
  await selected.click();
  await expect(selected).toHaveAttribute('aria-label',/trống/);
});

test('pencil digits stay large and centered in the cell', async ({page}) => {
  await page.setViewportSize({width:800,height:1280}); await page.goto('/');
  await page.getByRole('button',{name:'Ván mới'}).click();
  await page.getByRole('button',{name:'Nháp'}).click();
  await page.getByRole('button',{name:/Hàng \d+, cột \d+, trống/}).first().click();
  await page.getByRole('button',{name:'Điền số 2'}).click();
  const cell = page.getByRole('group',{name:'Bàn Sudoku 9 nhân 9'}).getByRole('button',{pressed:true});
  const notes = cell.locator('.grand-notes');
  await expect(notes).toBeVisible();
  const ratio = await cell.evaluate(el => {
    const note = el.querySelector('.grand-notes')!;
    const a = el.getBoundingClientRect(), b = note.firstElementChild!.getBoundingClientRect();
    return { size: parseFloat(getComputedStyle(note).fontSize) / a.width,
      dx: Math.abs((b.left + b.right) / 2 - (a.left + a.right) / 2),
      dy: Math.abs((b.top + b.bottom) / 2 - (a.top + a.bottom) / 2) };
  });
  expect(ratio.size).toBeGreaterThan(0.5);
  expect(ratio.dx).toBeLessThan(2); expect(ratio.dy).toBeLessThan(2);
  await page.getByRole('button',{name:'Điền số 7'}).click();
  await expect(notes).toHaveText('27');
  await expect(notes.locator('.grand-note-row')).toHaveCount(1);
});
