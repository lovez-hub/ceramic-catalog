import { expect, test, type Page } from '@playwright/test';

async function openProduct(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Открыть «Тихое утро»' }).click();
  await page.getByRole('button', { name: 'Редактировать' }).click();
}

async function submitReview(page: Page, name: string) {
  const form = page.locator('[data-reviews-form]');
  await form.locator('[name=author]').fill(name);
  await form.locator('[name=category]').selectOption('visit');
  await form.locator('[name=rating]').selectOption('5');
  await form.locator('[name=text]').fill('A beautiful studio visit.');
  await form.getByRole('button', { name: 'Add review' }).click();
}

test('editing an outdated product cannot overwrite a newer revision', async ({ page, context }) => {
  const second = await context.newPage();
  await openProduct(page);
  await openProduct(second);
  await page.getByLabel('Название').fill('Первый вариант');
  await page.getByRole('button', { name: 'Сохранить' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await second.getByLabel('Название').fill('Второй вариант');
  await second.getByRole('button', { name: 'Сохранить' }).click();
  await expect(second.getByText(/другой вкладке/)).toBeVisible();
  await expect(second.getByLabel('Название')).toHaveValue('Второй вариант');
  await second.reload();
  await expect(second.getByRole('button', { name: 'Открыть «Первый вариант»' })).toBeVisible();
});

test('two studio tabs preserve both reviews after a reload', async ({ page, context }) => {
  const other = await context.newPage();
  await Promise.all([page.goto('/studio.html'), other.goto('/studio.html')]);
  await submitReview(page, 'Ann');
  await expect(page.locator('[data-reviews-list]')).toContainText('Ann');
  await submitReview(other, 'Jane');
  await expect(other.locator('[data-reviews-list]')).toContainText('Jane');
  await other.reload();
  await expect(other.locator('[data-reviews-list]')).toContainText('Ann');
  await expect(page.locator('[data-reviews-list]')).toContainText('Jane');
});

test('storage failure keeps the review form available for retry', async ({ page }) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    let blocked = true;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'ceramic:reviews' && blocked) {
        blocked = false;
        throw new DOMException('Storage full', 'QuotaExceededError');
      }
      set.call(this, key, value);
    };
  });
  await page.goto('/studio.html');
  await submitReview(page, 'Elena');
  await expect(page.locator('[data-reviews-alert]')).toBeVisible();
  await expect(page.locator('[name=author]')).toHaveValue('Elena');
  await page.getByRole('button', { name: 'Add review' }).click();
  await expect(page.locator('[data-reviews-list] li')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('[data-reviews-list]')).toContainText('Elena');
});

test('keyboard validation focuses the first invalid field on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const add = page.getByRole('button', { name: 'Добавить изделие' });
  await expect(add).toBeEnabled();
  await add.press('Enter');
  await page.getByRole('button', { name: 'Создать' }).click();
  await expect(page.getByLabel('Название')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('a stale delete cannot erase an updated product', async ({ context, page }) => {
  const other = await context.newPage();
  await openProduct(page);
  await other.goto('/');
  await other.getByRole('button', { name: 'Открыть «Тихое утро»' }).click();
  await other.getByRole('button', { name: 'Удалить', exact: true }).click();
  await expect(other.getByText('Удалить изделие?')).toBeVisible();
  await page.getByLabel('Название').fill('Новая версия');
  await page.getByRole('button', { name: 'Сохранить' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await other.getByRole('button', { name: 'Удалить', exact: true }).click();
  await expect(other.getByText(/другой вкладке/)).toBeVisible();
  await other.reload();
  await expect(other.getByRole('button', { name: 'Открыть «Новая версия»' })).toBeVisible();
});

test('repeating an edit after a lost response commits exactly one version', async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.fetch;
    let drop = true;
    window.fetch = async (...args) => {
      const response = await original(...args);
      if (drop && args[1]?.method === 'PUT' && response.ok) {
        drop = false;
        throw new TypeError('Lost response');
      }
      return response;
    };
  });
  await openProduct(page);
  await page.getByLabel('Название').fill('Весенняя серия');
  const save = page.getByRole('button', { name: 'Сохранить' });
  await save.click();
  await expect(page.getByText('Результат операции не подтверждён')).toBeVisible();
  await save.click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const versions = await page.evaluate(() => {
    const catalog = JSON.parse(localStorage.getItem('ceramic.catalog.products.v1')!);
    return catalog.products
      .filter((row: { name: string }) => row.name === 'Весенняя серия')
      .map((row: { version: number }) => row.version);
  });
  expect(versions).toEqual([2]);
});

test('damaged reviews are backed up before the next write', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ceramic:reviews', '[broken'));
  await page.goto('/studio.html');
  await expect(page.locator('[data-reviews-alert]')).toBeVisible();
  await submitReview(page, 'Laurel');
  await expect(page.locator('[data-reviews-list]')).toContainText('Laurel');
  expect(
    await page.evaluate(() =>
      Object.entries(localStorage).some(
        ([key, value]) => key.startsWith('ceramic:reviews.backup.') && value === '[broken',
      ),
    ),
  ).toBe(true);
});

test('recovery saves the original catalog before restoring the collection', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ceramic.catalog.products.v1', '{'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Восстановить каталог' }).click();
  await expect(page.getByRole('button', { name: 'Открыть «Тихое утро»' })).toBeVisible();
  expect(
    await page.evaluate(() =>
      Object.entries(localStorage).some(
        ([key, value]) => key.startsWith('ceramic.catalog.products.v1.backup.') && value === '{',
      ),
    ),
  ).toBe(true);
});

test('creating a product twice with the same key never duplicates it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Открыть «Тихое утро»' })).toBeVisible();
  const result = await page.evaluate(async () => {
    const path = '/api/catalog/products';
    const { items } = await (await fetch(path)).json();
    const headers = { 'Idempotency-Key': crypto.randomUUID(), 'Content-Type': 'application/json' };
    const create = (name: string) =>
      fetch(path, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...items[0], name }),
      });
    const responses = await Promise.all([create('Весна'), create('Весна')]);
    const ids = await Promise.all(responses.map(async (response) => (await response.json()).id));
    const conflict = await create('Другое изделие');
    const list = await (await fetch(path + '?search=' + encodeURIComponent('Весна'))).json();
    return {
      statuses: responses.map((response) => response.status).sort(),
      ids,
      count: list.total,
      conflict: conflict.status,
    };
  });
  expect(result.statuses).toEqual([200, 201]);
  expect(result.ids[0]).toBe(result.ids[1]);
  expect(result.count).toBe(1);
  expect(result.conflict).toBe(409);
});
