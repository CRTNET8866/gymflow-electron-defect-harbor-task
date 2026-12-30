'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { SEED } = require('../utils/seed.js');
const { CheckInRepository } = require('../utils/repository.js');
const { AppStore } = require('../utils/store.js');
const { createApp } = require('../utils/ipc.js');
const { weekStart, weeklyStreak, filterByTag, filterByDateRange } = require('../utils/stats.js');
const { createIpcMain, createIpcRenderer, createContextBridge } = require('./helpers/electron-mock.js');
const { createBridge } = require('../preload.js');
const { createAppModel } = require('../renderer/app.js');

// ---------------------------------------------------------------- defect 1
// undo must remove the record that was added last, not the latest-dated one.

test('undo after an out-of-order add removes the record just added', () => {
  const repository = new CheckInRepository({ records: SEED });
  const added = repository.add({ className: 'Spin', date: '2026-11-03', tag: 'cardio' });
  const removed = repository.undo();
  assert.equal(removed.id, added.id);
  assert.equal(repository.count, SEED.length);
  assert.equal(repository.all().some((r) => r.id === added.id), false);
});

test('undo twice removes the two most recently added records', () => {
  const repository = new CheckInRepository({ records: SEED });
  const first = repository.add({ className: 'Pilates', date: '2026-11-04', tag: 'mobility' });
  const second = repository.add({ className: 'Boxing', date: '2026-11-05', tag: 'cardio' });
  assert.equal(repository.undo().id, second.id);
  assert.equal(repository.undo().id, first.id);
  assert.equal(repository.count, SEED.length);
});

test('undo on seeded data removes c07 (the last seeded record) and keeps c06', () => {
  const repository = new CheckInRepository({ records: SEED });
  const removed = repository.undo();
  assert.equal(removed.id, 'c07');
  assert.equal(repository.all().some((r) => r.id === 'c06'), true);
  assert.equal(repository.count, 6);
});

test('undo on an empty repository returns null', () => {
  const repository = new CheckInRepository();
  assert.equal(repository.undo(), null);
});

// ---------------------------------------------------------------- defect 2
// the tag filter matches the exact tag, not a substring.

test('filterByTag keeps only exact tag matches', () => {
  const records = [
    { id: 'a', tag: 'strength' },
    { id: 'b', tag: 'strength-endurance' },
    { id: 'c', tag: 'cardio' },
  ];
  assert.deepEqual(filterByTag(records, 'strength').map((r) => r.id), ['a']);
});

test('filterByTag on the seed separates cardio, strength and mobility', () => {
  assert.equal(filterByTag(SEED, 'cardio').length, 2);
  assert.equal(filterByTag(SEED, 'strength').length, 2);
  assert.equal(filterByTag(SEED, 'mobility').length, 3);
  assert.equal(filterByTag(SEED, 'str').length, 0);
});

test('an empty tag filter returns every record, and the input is not changed', () => {
  const before = SEED.map((r) => r.id);
  assert.equal(filterByTag(SEED, '').length, SEED.length);
  assert.deepEqual(SEED.map((r) => r.id), before);
});

test('AppStore.list applies the stored tag filter', () => {
  const store = new AppStore();
  assert.equal(store.list().length, 7);
  store.setFilterTag('cardio');
  assert.equal(store.list().length, 2);
  assert.equal(store.list().every((r) => r.tag === 'cardio'), true);
  store.setFilterTag('');
  assert.equal(store.list().length, 7);
});

// ---------------------------------------------------------------- defect 3
// weeks run Monday to Sunday; Sunday belongs to the week that began on Monday.

test('weekStart maps Sunday to the Monday six days earlier', () => {
  assert.equal(weekStart('2026-11-08'), '2026-11-02');
  assert.equal(weekStart('2026-11-01'), '2026-10-26');
  assert.equal(weekStart('2026-11-02'), '2026-11-02');
  assert.equal(weekStart('2026-11-07'), '2026-11-02');
  assert.equal(weekStart('2026-11-09'), '2026-11-09');
});

test('weeklyStreak counts a Sunday and the Monday after it as two separate weeks', () => {
  const records = [{ date: '2026-11-08' }, { date: '2026-11-09' }];
  // The reference week 11-09 holds the Monday; the Sunday before it is in week
  // 11-02, so the streak runs two weeks back.
  assert.equal(weeklyStreak(records, '2026-11-09'), 2);
  // A reference inside the earlier week only reaches back from that week.
  assert.equal(weeklyStreak(records, '2026-11-08'), 1);
});

test('weeklyStreak counts consecutive weeks back from the reference week', () => {
  const records = [
    { date: '2026-11-02' },
    { date: '2026-11-10' },
    { date: '2026-11-16' },
    { date: '2026-11-24' },
  ];
  assert.equal(weeklyStreak(records, '2026-11-24'), 4);
  // A reference week with no check-in ends the streak at zero.
  assert.equal(weeklyStreak(records, '2026-11-30'), 0);
});

test('weeklyStreak stops at a week with no check-in and ignores weeks after the reference', () => {
  const records = [
    { date: '2026-11-02' },
    { date: '2026-11-16' },
    { date: '2026-11-23' },
  ];
  assert.equal(weeklyStreak(records, '2026-11-23'), 2);
  // Weeks after the reference are ignored; the gap at 11-09 stops the count.
  assert.equal(weeklyStreak(records, '2026-11-16'), 1);
  assert.equal(weeklyStreak(records, '2026-11-09'), 0);
});

test('weeklyStreak is zero when the reference week has no check-in, and on no records', () => {
  assert.equal(weeklyStreak(SEED, '2026-12-21'), 0);
  assert.equal(weeklyStreak([], '2026-12-07'), 0);
});

// ---------------------------------------------------------------- defect 4
// the IPC list handler answers with the current list after a write.

test('gymflow:list reflects a record added through gymflow:add', async () => {
  const ipcMain = createIpcMain();
  createApp({ ipcMain, store: new AppStore() });
  await ipcMain.invoke('gymflow:list');
  await ipcMain.invoke('gymflow:add', {
    className: 'Pilates',
    date: '2026-12-14',
    tag: 'mobility',
  });
  const after = await ipcMain.invoke('gymflow:list');
  assert.equal(after.records.length, 8);
  assert.equal(after.records[7].className, 'Pilates');
});

test('gymflow:list reflects an undo', async () => {
  const ipcMain = createIpcMain();
  createApp({ ipcMain, store: new AppStore() });
  await ipcMain.invoke('gymflow:list');
  await ipcMain.invoke('gymflow:undo');
  const after = await ipcMain.invoke('gymflow:list');
  assert.equal(after.records.length, 6);
  assert.equal(after.records.some((r) => r.id === 'c07'), false);
});

test('gymflow:filter narrows the list the next call returns', async () => {
  const ipcMain = createIpcMain();
  createApp({ ipcMain, store: new AppStore() });
  await ipcMain.invoke('gymflow:list');
  const filtered = await ipcMain.invoke('gymflow:filter', 'cardio');
  assert.equal(filtered.records.length, 2);
  const again = await ipcMain.invoke('gymflow:list');
  assert.equal(again.records.length, 2);
  assert.equal(again.filterTag, 'cardio');
});

// ---------------------------------------------------------------- defect 5
// the date range includes both ends.

test('filterByDateRange includes the boundary days', () => {
  assert.deepEqual(
    filterByDateRange(SEED, '2026-11-02', '2026-11-10').map((r) => r.date),
    ['2026-11-02', '2026-11-09', '2026-11-10'],
  );
});

test('filterByDateRange on a single day returns that day', () => {
  assert.deepEqual(
    filterByDateRange(SEED, '2026-12-01', '2026-12-01').map((r) => r.id),
    ['c06'],
  );
});

test('filterByDateRange returns nothing when the range lies outside the data', () => {
  assert.deepEqual(filterByDateRange(SEED, '2027-01-01', '2027-01-31'), []);
  assert.deepEqual(filterByDateRange(SEED, '2026-11-05', '2026-11-08'), []);
});

// ---------------------------------------------------------------- renderer
test('the renderer rows follow the IPC list after add and filter', async () => {
  const ipcMain = createIpcMain();
  createApp({ ipcMain, store: new AppStore() });
  const bridge = createBridge(createIpcRenderer(ipcMain));
  const model = createAppModel(bridge);
  let view = await model.refresh();
  assert.equal(view.total, 7);
  view = await model.add({ className: 'Boxing', date: '2026-12-15', tag: 'cardio' });
  assert.equal(view.total, 8);
  view = await model.setFilter('cardio');
  assert.equal(view.total, 3);
  assert.equal(view.rows.every((row) => row.tag === 'cardio'), true);
});
