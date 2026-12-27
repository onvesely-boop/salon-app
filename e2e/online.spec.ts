import { readFileSync } from 'node:fs';
import { expect, test, type Browser, type Page } from '@playwright/test';

// Runs against the local Firebase emulators. All accounts and names are invented.
const [ownerId, sonId] = [...readFileSync('firestore.rules', 'utf8').matchAll(/'([A-Za-z0-9]{28})'/g)].map((m) => m[1]);
const PASSWORD = 'only-for-the-emulator';
const OWNER = 'owner@example.com';
const SON = 'son@example.com';
const STRANGER = 'stranger@example.com';
const admin = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
const AUTH = 'http://127.0.0.1:9099';
const DATA = 'http://127.0.0.1:8080/emulator/v1/projects/demo-salon/databases/(default)/documents';

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  await fetch(`${AUTH}/emulator/v1/projects/demo-salon/accounts`, { method: 'DELETE', headers: admin });
  for (const [localId, email] of [[ownerId, OWNER], [sonId, SON], ['stranger', STRANGER]]) {
    const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/demo-salon/accounts`, {
      method: 'POST', headers: admin, body: JSON.stringify({ localId, email, password: PASSWORD }),
    });
    expect(r.ok).toBe(true);
  }
});
test.beforeEach(async () => {
  expect((await fetch(DATA, { method: 'DELETE', headers: admin })).ok).toBe(true);
});

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });

async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Heslo').fill(password);
  await button(page, 'Přihlásit se').tap();
}

/** A separate tablet with its own storage, signed in and showing Tuesday next week. */
async function device(browser: Browser, email: string) {
  const { baseURL, hasTouch, viewport, locale, timezoneId } = test.info().project.use;
  const context = await browser.newContext({
    baseURL: baseURL as string, hasTouch: !!hasTouch, viewport: viewport ?? null, locale: locale as string, timezoneId: timezoneId as string,
  });
  const page = await context.newPage();
  await page.goto('./');
  await signIn(page, email);
  await showDay(page);
  await expect(page.getByText('Vše uloženo')).toBeVisible();
  return { context, page };
}

async function showDay(page: Page, day = /^Út /) {
  await button(page, 'Další týden').tap();
  await button(page, day).tap();
}

async function book(page: Page, gap: RegExp, name: string) {
  await button(page, gap).tap();
  await page.getByLabel('Kdo?').fill(name);
  await button(page, new RegExp(`^Uložit: .*${name}`)).tap();
  await expect(page.getByRole('heading', { name: 'Rezervace je uložená' })).toBeVisible();
  await button(page, 'Hotovo').tap();
}

test('asks for a login and refuses a wrong password', async ({ page }) => {
  await page.goto('./');
  await signIn(page, OWNER, 'wrong-password');
  await expect(page.getByText('E-mail nebo heslo nesouhlasí')).toBeVisible();
  await expect(button(page, 'Dnes')).toHaveCount(0);
});

test('refuses a stranger who has an account', async ({ page }) => {
  await page.goto('./');
  await signIn(page, STRANGER);
  await expect(page.getByRole('heading', { name: 'Tento účet nemá přístup' })).toBeVisible();
  await expect(button(page, 'Dnes')).toHaveCount(0);
  await button(page, 'Odhlásit').tap();
  await expect(button(page, 'Přihlásit se')).toBeVisible();
});

test('a booking, a move, a cancellation and an undo reach the other device', async ({ browser }) => {
  const a = await device(browser, OWNER);
  const b = await device(browser, SON);
  await book(a.page, /^Lehátko 1, volno 7:00/, 'Nová N.');
  const onB = button(b.page, 'Lehátko 1, 7:00 až 8:00, Nová N.');
  await expect(onB).toBeVisible();

  await button(a.page, 'Lehátko 1, 7:00 až 8:00, Nová N.').tap();
  await button(a.page, 'Přesunout nebo změnit').tap();
  await button(a.page, 'Lehátko 2').tap();
  await button(a.page, 'Uložit: 7:00, Nová N.').tap();
  await expect(button(b.page, 'Lehátko 2, 7:00 až 8:00, Nová N.')).toBeVisible();
  await button(a.page, 'Vrátit zpět').tap();
  await expect(onB).toBeVisible();

  await onB.tap();
  await button(b.page, 'Zrušit rezervaci').tap();
  await expect(button(a.page, /Nová N\./)).toHaveCount(0);
  await button(b.page, 'Vrátit zpět').tap();
  await expect(button(a.page, 'Lehátko 1, 7:00 až 8:00, Nová N.')).toBeVisible();
  await a.context.close();
  await b.context.close();
});

test('a booking made in flight mode survives a restart and appears on the other device after reconnecting', async ({ browser }) => {
  const a = await device(browser, OWNER);
  const b = await device(browser, SON);
  await a.page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));

  await a.context.setOffline(true);
  await book(a.page, /^Lehátko 1, volno 7:00/, 'Letadlo L.');
  await expect(a.page.getByText('Čeká na internet')).toBeVisible();
  await expect(button(b.page, /Letadlo L\./)).toHaveCount(0);

  await button(a.page, /^Přidat poznámku, Út /).tap();
  await a.page.getByPlaceholder('Napište poznámku').fill('Psáno v letadle');
  await button(a.page, 'Uložit poznámku').tap();
  await expect(button(a.page, /^Poznámka, Út .*: Psáno v letadle$/)).toBeVisible(); // shown once stored on the device

  await a.page.reload();
  await showDay(a.page);
  await expect(button(a.page, /^Poznámka, Út .*: Psáno v letadle$/)).toBeVisible();
  await expect(button(a.page, 'Lehátko 1, 7:00 až 8:00, Letadlo L.')).toBeVisible();
  await expect(a.page.getByText('Čeká na internet')).toBeVisible();
  await expect(button(b.page, /Letadlo L\./)).toHaveCount(0);

  await a.context.setOffline(false);
  await expect(button(b.page, 'Lehátko 1, 7:00 až 8:00, Letadlo L.')).toBeVisible({ timeout: 45_000 });
  await expect(button(b.page, /^Poznámka, Út .*: Psáno v letadle$/)).toBeVisible();
  await expect(a.page.getByText('Vše uloženo')).toBeVisible();
  await a.context.close();
  await b.context.close();
});

test('two bookings in one slot turn red until one is moved', async ({ browser }) => {
  const a = await device(browser, OWNER);
  const b = await device(browser, SON);
  await a.context.setOffline(true);
  await book(a.page, /^Lehátko 1, volno 7:00/, 'První P.');
  await book(b.page, /^Lehátko 1, volno 7:00/, 'Druhá D.');
  await a.context.setOffline(false);

  for (const { page } of [a, b]) {
    await expect(button(page, 'Dvě rezervace najednou. Lehátko 1, 7:00 až 8:00, První P.')).toBeVisible({ timeout: 45_000 });
    await expect(button(page, 'Dvě rezervace najednou. Lehátko 1, 7:00 až 8:00, Druhá D.')).toBeVisible();
  }
  const red = await b.page.locator('.block.is-clash .block-body').first().evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(red).toBe('rgb(161, 26, 26)');
  await button(b.page, 'Dnes').tap(); // the notice also leads there from another day
  await button(b.page, 'Ukázat ten den').tap();
  await expect(b.page.locator('.block.is-clash')).toHaveCount(2);
  await b.page.screenshot({ path: 'test-results/clash.png' });

  await button(b.page, /První P\.$/).tap();
  await button(b.page, 'Přesunout nebo změnit').tap();
  await button(b.page, '8:00').tap();
  await button(b.page, 'Uložit: 8:00, První P.').tap();
  await button(b.page, 'Hotovo').tap();
  await expect(b.page.locator('.is-clash')).toHaveCount(0);
  await expect(button(a.page, 'Lehátko 1, 8:00 až 9:00, První P.')).toBeVisible();
  await a.context.close();
  await b.context.close();
});

test('says plainly that there is no backup yet, and signs out only after asking', async ({ browser }) => {
  const { page, context } = await device(browser, OWNER);
  await button(page, 'Zálohy').tap();
  await expect(page.getByRole('heading', { name: 'Zatím není žádná záloha' })).toBeVisible();
  await expect(page.getByText('Rezervace jsou v bezpečí')).toHaveCount(0);
  await button(page, 'Odhlásit').tap();
  await page.screenshot({ path: 'test-results/backups.png' });
  await button(page, 'Zůstat').tap();
  await button(page, 'Odhlásit').tap();
  await button(page, 'Odhlásit').tap();
  await expect(button(page, 'Přihlásit se')).toBeVisible();
  await page.screenshot({ path: 'test-results/login.png' });
  await context.close();
});
