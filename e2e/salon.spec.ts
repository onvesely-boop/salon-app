import { execFileSync } from 'node:child_process';
import { expect, test, type Locator, type Page } from '@playwright/test';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
const nameField = (page: Page) => page.getByLabel('Kdo?');

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.clock.setFixedTime(new Date('2027-01-12T09:00:00+01:00'));
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Úterý 12. ledna' })).toBeVisible();
});

test.afterEach(() => expect(errors).toEqual([]));

/** Fully on screen, and nothing is drawn on top of its middle. */
async function expectReachable(target: Locator) {
  await expect(target).toBeInViewport({ ratio: 1 });
  expect(
    await target.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return el === top || el.contains(top);
    }),
  ).toBe(true);
}

for (const [place, gap, range] of [
  ['Lehátko 1', 'Lehátko 1, volno 10:00 až 14:00', '10:00 až 11:00'],
  ['Lehátko 2', 'Lehátko 2, volno 12:00 až 18:00', '12:00 až 13:00'],
  ['Solárium', 'Solárium, volno 9:00 až 15:00', '9:00 až 9:30'],
] as const) {
  test(`books on ${place}`, async ({ page }) => {
    await button(page, gap).tap();
    await nameField(page).tap();
    await nameField(page).fill('  Žofie Ř. ');
    await button(page, `Uložit: ${range.split(' ')[0]}, Žofie Ř.`).tap();
    await expect(page.getByRole('heading', { name: 'Rezervace je uložená' })).toBeVisible();
    for (const text of [place, 'Žofie Ř.', 'Úterý 12. ledna', range]) {
      await expect(page.getByText(text, { exact: true })).toBeVisible();
    }
    await button(page, 'Hotovo').tap();
    await expect(button(page, `${place}, ${range}, Žofie Ř.`)).toBeVisible();
    await expect(button(page, 'Út 12. 9 klientů')).toBeVisible();
  });
}

test('moves a booking to the other bed', async ({ page }) => {
  await button(page, 'Lehátko 1, 9:00 až 10:00, Anna P.').tap();
  await button(page, 'Přesunout nebo změnit').tap();
  await button(page, 'Lehátko 2').tap();
  await button(page, 'Uložit: 9:00, Anna P.').tap();
  await expect(page.getByRole('heading', { name: 'Změna je uložená' })).toBeVisible();
  await button(page, 'Hotovo').tap();
  await expect(button(page, 'Lehátko 2, 9:00 až 10:00, Anna P.')).toBeVisible();
  await expect(button(page, 'Lehátko 1, 9:00 až 10:00, Anna P.')).toHaveCount(0);
});

test('moves a booking to another day, then undoes it', async ({ page }) => {
  await button(page, 'Lehátko 1, 9:00 až 10:00, Anna P.').tap();
  await button(page, 'Přesunout nebo změnit').tap();
  await button(page, /^St 13\./).tap();
  await expect(nameField(page)).toHaveValue('Anna P.');
  await expect(button(page, 'Lehátko 1')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Vyberte čas')).toBeVisible();
  await button(page, '15:30').tap();
  await button(page, 'Uložit: 15:30, Anna P.').tap();
  await expect(page.getByText('Středa 13. ledna', { exact: true })).toBeVisible();
  await button(page, 'Vrátit zpět').tap();
  await expect(page.getByRole('heading', { name: 'Úterý 12. ledna' })).toBeVisible();
  await expect(button(page, 'Lehátko 1, 9:00 až 10:00, Anna P.')).toBeVisible();
  await expect(button(page, 'St 13. 4 klienti')).toBeVisible();
});

test('cancels, then undoes', async ({ page }) => {
  const booking = button(page, 'Solárium, 8:30 až 9:00, Ivana R.');
  await booking.tap();
  await button(page, 'Zrušit rezervaci').tap();
  await expect(page.getByText('Zrušeno: Ivana R., 8:30')).toBeVisible();
  await expect(booking).toHaveCount(0);
  await button(page, 'Vrátit zpět').tap();
  await expect(booking).toBeVisible();
  await expect(page.getByText('Zrušeno: Ivana R., 8:30')).toHaveCount(0);
});

test('undoes a new booking from the saved screen', async ({ page }) => {
  await button(page, 'Lehátko 1, volno 8:00 až 9:00').tap();
  await nameField(page).fill('Nová N.');
  await button(page, 'Uložit: 8:00, Nová N.').tap();
  await button(page, 'Vrátit zpět').tap();
  await expect(button(page, 'Lehátko 1, volno 8:00 až 9:00')).toBeVisible();
  await expect(button(page, 'Út 12. 8 klientů')).toBeVisible();
});

test('a double tap on save makes one booking', async ({ page }) => {
  await button(page, 'Lehátko 1, volno 8:00 až 9:00').tap();
  await nameField(page).fill('Nová N.');
  await button(page, 'Uložit: 8:00, Nová N.').evaluate((el: HTMLElement) => { el.click(); el.click(); });
  await button(page, 'Hotovo').tap();
  await expect(button(page, 'Út 12. 9 klientů')).toBeVisible();
});

test('the two-bed notice names the other clients and does not block saving', async ({ page }) => {
  await button(page, '+ Nová rezervace').tap();
  await nameField(page).fill('Nová N.');
  await expect(button(page, 'Vyberte místo')).toBeVisible();
  await button(page, 'Lehátko 2').tap();
  await button(page, '9:30').tap();
  await expect(page.getByText('Pozor, ve stejnou dobu je na druhém lehátku Anna P.')).toBeVisible();
  await button(page, 'Uložit: 9:30, Nová N.').tap();
  await expect(page.getByRole('heading', { name: 'Rezervace je uložená' })).toBeVisible();

  // Now 9:30 to 10:30 is taken on bed 2, so a 10:00 booking on bed 1 meets it.
  await button(page, 'Další rezervace').tap();
  await nameField(page).fill('Druhá D.');
  await button(page, 'Lehátko 1').tap();
  await button(page, '10:30').tap();
  await expect(page.getByText('je na druhém lehátku Marta S.')).toBeVisible();
  await button(page, '10:00').tap();
  await expect(page.getByText('je na druhém lehátku Nová N.')).toBeVisible();
});

test('offers only free times and open days', async ({ page }) => {
  await button(page, '+ Nová rezervace').tap();
  await button(page, 'Lehátko 1').tap();
  for (const taken of ['7:00', '7:30', '8:30', '9:00', '9:30', '13:30', '14:00', '14:30']) {
    await expect(button(page, taken)).toHaveCount(0);
  }
  for (const free of ['8:00', '10:00', '13:00', '15:00', '18:00']) await expect(button(page, free)).toHaveCount(1);
  await expect(button(page, /^Pá 15\./)).toBeVisible();
  await expect(button(page, /^(So|Ne) /)).toHaveCount(0);
});

test('opens on Monday when started at a weekend', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-17T09:00:00+01:00'));
  await page.reload();
  const monday = page.getByRole('heading', { name: 'Pondělí 18. ledna' });
  await expect(monday).toBeVisible();
  await button(page, 'Další týden').tap();
  await expect(monday).toHaveCount(0);
  await button(page, 'Dnes').tap();
  await expect(monday).toBeVisible();
});

test('the whole day is visible without scrolling, and no booking text is cut off', async ({ page }) => {
  for (const name of [/, volno /, /^(Lehátko|Solárium).* až .*, .*\.$/]) {
    const all = await button(page, name).all();
    expect(all.length).toBeGreaterThan(7);
    for (const item of all) await expect(item).toBeInViewport({ ratio: 0.999 });
  }
  const report = await page.evaluate(() => ({
    scrolls: [...document.querySelectorAll('.grid-scroll, .panel, html')].some((e) => e.scrollHeight > e.clientHeight),
    cut: [...document.querySelectorAll('.block-body')].filter((e) => e.scrollHeight > e.clientHeight).length,
    small: [...document.querySelectorAll('.block-time, .block-name')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 18).length,
  }));
  expect(report).toEqual({ scrolls: false, cut: 0, small: 0 });
});

test('buttons are at least 44 px high, except in the calendar', async ({ page }) => {
  const small = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter((b) => !b.closest('.grid') && b.getBoundingClientRect().height < 44)
        .map((b) => b.textContent),
    );
  expect(await small()).toEqual([]);
  await button(page, 'Lehátko 1, volno 8:00 až 9:00').tap();
  expect(await small()).toEqual([]);
  await nameField(page).fill('Nová N.');
  await button(page, 'Uložit: 8:00, Nová N.').tap();
  expect(await small()).toEqual([]);
  await button(page, 'Zálohy').tap();
  expect(await small()).toEqual([]);
});

test('the name field and save button stay reachable with the keyboard open', async ({ page }) => {
  await button(page, 'Lehátko 2, volno 9:00 až 11:00').tap(); // shows the notice, the tightest case
  await nameField(page).tap();
  await page.setViewportSize({ width: 1280, height: 420 });
  await expect(nameField(page)).toBeFocused();
  await expectReachable(nameField(page));
  await page.keyboard.type('Nová N.');
  const save = button(page, 'Uložit: 9:00, Nová N.');
  await expect(page.getByText('je na druhém lehátku Anna P.')).toBeVisible();
  await expectReachable(nameField(page));
  await expectReachable(save);
  await save.tap();
  await expectReachable(button(page, 'Hotovo'));
});

test('shows a week that crosses the year', async ({ page }) => {
  await button(page, 'Předchozí týden').tap();
  await button(page, 'Předchozí týden').tap();
  await expect(page.getByRole('heading', { name: 'Úterý 29. prosince' })).toBeVisible();
  await expect(button(page, 'Pá 1. volno')).toBeVisible();
  await button(page, 'Dnes').tap();
  await expect(page.getByRole('heading', { name: 'Úterý 12. ledna' })).toBeVisible();
});

test('marks backups as sample data and exports a real Excel file', async ({ page }) => {
  await button(page, 'Lehátko 1, 7:00 až 8:00, Helena M.').tap();
  await button(page, 'Zrušit rezervaci').tap();
  await button(page, 'Zálohy').tap();
  await expect(page.getByText('Ukázka. Zálohování zatím neběží.')).toBeVisible();
  await expect(page.getByText('Poslední kopie: dnes ve 4:00. Další se udělá dnes v noci.')).toBeVisible();
  await expect(page.getByText('Verze aplikace', { exact: false })).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Uložit kopii do Excelu').tap()]);
  expect(download.suggestedFilename()).toBe('rezervace-2027-01-12.xlsx');
  const content = execFileSync('unzip', ['-p', await download.path()], { encoding: 'utf8' });
  for (const text of ['Helena M.', 'Zrušeno', 'Věra K.', 'Solárium']) expect(content).toContain(text);
  await expect(page.getByText('Kopie do Excelu je uložená v tabletu')).toBeVisible();
});

test('works without any outside server', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) outside.push(r.url()); });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('18px "Atkinson Hyperlegible Next"', 'ěščřžýáíéúůďťň'))).toBe(true);
  expect(outside).toEqual([]);
});

test('one short note per day: add, change, remove, undo', async ({ page }) => {
  await button(page, 'Přidat poznámku, Út 12.').tap();
  await page.getByLabel('Úterý 12. ledna').fill('Ve 14:00 zavírám');
  await button(page, 'Uložit poznámku').tap();
  const note = button(page, 'Poznámka, Út 12.: Ve 14:00 zavírám');
  await expect(note).toBeVisible();
  await expect(page.locator('.day-note')).toContainText('Ve 14:00 zavírám');
  await expect(button(page, /^Přidat poznámku, Út/)).toHaveCount(0);

  // Another day has its own note, also without selecting that day first.
  await button(page, 'Přidat poznámku, St 13.').tap();
  await page.getByLabel('Středa 13. ledna').fill('Otevírám v 10:00');
  await button(page, 'Uložit poznámku').tap();
  await expect(page.getByRole('heading', { name: 'Středa 13. ledna' })).toBeVisible();
  await expect(button(page, 'Poznámka, St 13.: Otevírám v 10:00')).toBeVisible();
  await expect(note).toBeVisible();

  await note.tap();
  await page.getByLabel('Úterý 12. ledna').fill('Ve 15:00 zavírám');
  await button(page, 'Uložit poznámku').tap();
  await expect(button(page, 'Poznámka, Út 12.: Ve 15:00 zavírám')).toBeVisible();
  await button(page, 'Vrátit zpět').tap();
  await note.tap();
  await button(page, 'Smazat poznámku').tap();
  await expect(button(page, /^Poznámka, Út/)).toHaveCount(0);
  await button(page, 'Vrátit zpět').tap();
  await expect(note).toBeVisible();
});

test('a long note is shortened in the week and shown in full beside the day', async ({ page }) => {
  const text = 'Odpoledne přijde technik na solárium';
  await button(page, `Poznámka, Čt 14.: ${text}`).tap();
  await expect(page.getByLabel('Čtvrtek 14. ledna')).toHaveValue(text);
  await button(page, 'Zavřít').tap();
  await expect(page.locator('.day-note')).toContainText(text);
  const report = await page.evaluate(() => ({
    scrolls: [...document.querySelectorAll('.grid-scroll, .panel, .week, html')].some((e) => e.scrollWidth > e.clientWidth) ||
      [...document.querySelectorAll('.grid-scroll, .panel, html')].some((e) => e.scrollHeight > e.clientHeight),
    cut: [...document.querySelectorAll('.block-body')].filter((e) => e.scrollHeight > e.clientHeight).length,
  }));
  expect(report).toEqual({ scrolls: false, cut: 0 });
  await page.screenshot({ path: `test-results/note-${test.info().project.name}.png` });
  await button(page, /^Út 12\./).tap();
  await page.screenshot({ path: `test-results/add-${test.info().project.name}.png` });
  await button(page, 'Přidat poznámku, Út 12.').tap();
  await page.screenshot({ path: `test-results/edit-${test.info().project.name}.png` });
});
