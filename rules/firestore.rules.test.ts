import { readFileSync } from 'node:fs';
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const rules = readFileSync('firestore.rules', 'utf8');
const uids = [...rules.matchAll(/'([A-Za-z0-9]{28})'/g)].map((m) => m[1] as string);
const [first, second, firstTest, secondTest, backupJob, backupJobTest] = uids as [string, string, string, string, string, string];

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-rules', firestore: { rules, host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env.cleanup());

const as = (uid: string | null) =>
  (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore() as unknown as Firestore;
const booking = (by: string, over = {}) => ({
  id: 'b1', date: '2027-01-12', start: '09:00', minutes: 60, resourceId: 'bed-1', clientName: 'Test T.',
  status: 'booked', updatedAt: '2027-01-01T00:00:00.000Z', updatedBy: by, ...over,
});
const entry = (by: string, over = {}) => ({ id: 'h1', bookingId: 'b1', before: null, after: booking(by), at: 'x', by, ...over });

const note = (by: string, over = {}) => ({ date: '2027-01-12', text: 'Test', updatedAt: 'x', updatedBy: by, ...over });
const noteEntry = (by: string, over = {}) => ({ id: 'n1', date: '2027-01-12', before: null, after: note(by), at: 'x', by, ...over });

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore() as unknown as Firestore;
    await setDoc(doc(db, 'bookings/b1'), booking(first));
    await setDoc(doc(db, 'history/h0'), entry(first, { id: 'h0' }));
    await setDoc(doc(db, 'dayNotes/2027-01-12'), note(first));
    await setDoc(doc(db, 'dayNoteHistory/n0'), noteEntry(first, { id: 'n0' }));
    await setDoc(doc(db, 'config/salon'), { ok: true });
    await setDoc(doc(db, 'backupStatus/latest'), { copies: [] });
  });
});

it('the rules name two salon accounts and one backup login for each of the two databases', () => {
  expect(uids).toHaveLength(6);
  expect(new Set(uids).size).toBe(6);
});

describe.each([['live', backupJob], ['test', backupJobTest]])('the backup login (%s)', (_, backupJob) => {
  const status = (over = {}) => ({ copies: [{ at: '2027-01-12T00:37:00.000Z', bookings: 3 }], ...over });
  it('writes the time of the last backup', async () => {
    await assertSucceeds(setDoc(doc(as(backupJob), 'backupStatus/latest'), status()));
  });
  it('writes nothing else there', async () => {
    const db = as(backupJob);
    await assertFails(setDoc(doc(db, 'backupStatus/other'), status()));
    await assertFails(deleteDoc(doc(db, 'backupStatus/latest')));
    for (const bad of [{ copies: [] }, { copies: 'x' }, { copies: Array(8).fill(status().copies[0]) }, { extra: 1 }, { copies: [{ at: 'x', bookings: 'x' }] }]) {
      await assertFails(setDoc(doc(db, 'backupStatus/latest'), status(bad)));
    }
  });
  it('reads nothing and touches no salon data', async () => {
    const db = as(backupJob);
    for (const path of ['bookings/b1', 'history/h0', 'dayNotes/2027-01-12', 'dayNoteHistory/n0', 'config/salon', 'backupStatus/latest']) {
      await assertFails(getDoc(doc(db, path)));
      await assertFails(deleteDoc(doc(db, path)));
    }
    await assertFails(getDocs(collection(db, 'bookings')));
    await assertFails(setDoc(doc(db, 'bookings/b2'), booking(backupJob, { id: 'b2' })));
    await assertFails(setDoc(doc(db, 'history/h1'), entry(backupJob)));
    await assertFails(setDoc(doc(db, 'dayNotes/2027-01-12'), note(backupJob)));
    await assertFails(setDoc(doc(db, 'config/salon'), {}));
  });
});

describe.each([['a signed-in stranger', 'stranger'], ['a signed-out visitor', null]])('%s', (_, uid) => {
  it('can read nothing', async () => {
    const db = as(uid);
    for (const path of ['bookings/b1', 'history/h0', 'dayNotes/2027-01-12', 'dayNoteHistory/n0', 'config/salon', 'backupStatus/latest', 'other/x']) {
      await assertFails(getDoc(doc(db, path)));
    }
    await assertFails(getDocs(collection(db, 'bookings')));
  });
  it('can write nothing', async () => {
    const db = as(uid);
    const id = uid ?? 'x';
    await assertFails(setDoc(doc(db, 'bookings/b2'), booking(id, { id: 'b2' })));
    await assertFails(updateDoc(doc(db, 'bookings/b1'), { status: 'cancelled', updatedBy: id }));
    await assertFails(deleteDoc(doc(db, 'bookings/b1')));
    await assertFails(setDoc(doc(db, 'history/h1'), entry(id)));
    await assertFails(setDoc(doc(db, 'dayNotes/2027-01-12'), note(id)));
    await assertFails(setDoc(doc(db, 'dayNoteHistory/n1'), noteEntry(id)));
    await assertFails(setDoc(doc(db, 'config/salon'), {}));
  });
});

describe.each([
  ['first account', first], ['second account', second], ['first test account', firstTest], ['second test account', secondTest],
])('%s', (_, uid) => {
  it('reads and saves bookings and history', async () => {
    const db = as(uid);
    await assertSucceeds(getDocs(collection(db, 'bookings')));
    await assertSucceeds(getDoc(doc(db, 'config/salon')));
    await assertSucceeds(getDoc(doc(db, 'backupStatus/latest')));
    await assertSucceeds(setDoc(doc(db, 'bookings/b2'), booking(uid, { id: 'b2' })));
    await assertSucceeds(setDoc(doc(db, 'bookings/b1'), booking(uid, { status: 'cancelled' })));
    await assertSucceeds(setDoc(doc(db, 'history/h1'), entry(uid)));
    await assertSucceeds(getDocs(collection(db, 'dayNotes')));
    await assertSucceeds(setDoc(doc(db, 'dayNotes/2027-01-12'), note(uid, { text: '' })));
    await assertSucceeds(setDoc(doc(db, 'dayNoteHistory/n1'), noteEntry(uid)));
  });
  it('can never delete, rewrite history or touch settings', async () => {
    const db = as(uid);
    await assertFails(deleteDoc(doc(db, 'bookings/b1')));
    await assertFails(deleteDoc(doc(db, 'history/h0')));
    await assertFails(updateDoc(doc(db, 'history/h0'), { at: 'y' }));
    await assertFails(deleteDoc(doc(db, 'dayNotes/2027-01-12')));
    await assertFails(updateDoc(doc(db, 'dayNoteHistory/n0'), { at: 'y' }));
    await assertFails(setDoc(doc(db, 'config/salon'), {}));
    await assertFails(setDoc(doc(db, 'backupStatus/latest'), {}));
    await assertFails(setDoc(doc(db, 'other/x'), {}));
  });
});

it.each([
  ['a missing field', { clientName: undefined }], ['an empty name', { clientName: '' }], ['a wrong date', { date: '12.1.2027' }],
  ['a wrong time', { start: '9:00' }], ['a wrong status', { status: 'deleted' }], ['a wrong length', { minutes: '60' }],
  ['an extra field', { phone: '1' }], ['another id', { id: 'zz' }], ['someone else as author', { updatedBy: second }],
])('refuses a booking with %s', async (_, over) => {
  const data = Object.fromEntries(Object.entries(booking(first, over)).filter(([, v]) => v !== undefined));
  await assertFails(setDoc(doc(as(first), 'bookings/b1'), data));
});

it.each([
  ['a text that is too long', { text: 'x'.repeat(201) }], ['another date', { date: '2027-01-13' }], ['an extra field', { phone: '1' }],
  ['a text that is not text', { text: 1 }], ['someone else as author', { updatedBy: second }],
])('refuses a day note with %s', async (_, over) => {
  await assertFails(setDoc(doc(as(first), 'dayNotes/2027-01-12'), note(first, over)));
});
