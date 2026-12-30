'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createApp } = require('../utils/ipc.js');
const { AppStore } = require('../utils/store.js');
const { SEED } = require('../utils/seed.js');
const { createIpcMain } = require('./helpers/electron-mock.js');

function appWithIpc() {
  const ipcMain = createIpcMain();
  const app = createApp({ ipcMain, store: new AppStore() });
  return { ipcMain, app };
}

test('the app registers the four IPC channels the renderer uses', () => {
  const { ipcMain } = appWithIpc();
  assert.deepEqual(
    [...ipcMain.handlers.keys()].sort(),
    ['gymflow:add', 'gymflow:filter', 'gymflow:list', 'gymflow:undo'],
  );
});

test('gymflow:list returns the seven seeded records and the empty filter', async () => {
  const { ipcMain } = appWithIpc();
  const result = await ipcMain.invoke('gymflow:list');
  assert.equal(result.records.length, SEED.length);
  assert.equal(result.filterTag, '');
  assert.deepEqual(result.records.map((record) => record.date), SEED.map((r) => r.date));
});

test('gymflow:add returns the new record with the next id', async () => {
  const { ipcMain } = appWithIpc();
  const added = await ipcMain.invoke('gymflow:add', {
    className: 'Pilates',
    date: '2026-12-14',
    tag: 'mobility',
  });
  assert.equal(added.id, 'c08');
  assert.equal(added.className, 'Pilates');
});

test('gymflow:filter stores the tag and returns the filter', async () => {
  const { ipcMain } = appWithIpc();
  const result = await ipcMain.invoke('gymflow:filter', 'strength');
  assert.equal(result.filterTag, 'strength');
  assert.ok(Array.isArray(result.records));
});

test('gymflow:undo returns the removed record', async () => {
  const { ipcMain } = appWithIpc();
  const removed = await ipcMain.invoke('gymflow:undo');
  assert.ok(removed.removed);
  assert.match(removed.removed.id, /^c\d{2}$/);
});
