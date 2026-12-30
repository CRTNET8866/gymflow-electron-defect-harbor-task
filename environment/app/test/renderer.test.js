'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createBridge } = require('../preload.js');
const { createAppModel } = require('../renderer/app.js');
const { createIpcMain, createIpcRenderer } = require('./helpers/electron-mock.js');
const { createApp } = require('../utils/ipc.js');
const { AppStore } = require('../utils/store.js');

function modelWithApp() {
  const ipcMain = createIpcMain();
  createApp({ ipcMain, store: new AppStore() });
  const bridge = createBridge(createIpcRenderer(ipcMain));
  return { model: createAppModel(bridge), ipcMain };
}

test('the bridge maps every method to its IPC channel', async () => {
  const ipcMain = createIpcMain();
  const ipcRenderer = createIpcRenderer(ipcMain);
  const bridge = createBridge(ipcRenderer);
  await bridge.list().catch(() => {});
  await bridge.add({ className: 'Yoga', date: '2026-12-14', tag: 'mobility' }).catch(() => {});
  await bridge.undo().catch(() => {});
  await bridge.filter('cardio').catch(() => {});
  assert.deepEqual(
    ipcRenderer.sent.map((message) => message.channel),
    ['gymflow:list', 'gymflow:add', 'gymflow:undo', 'gymflow:filter'],
  );
});

test('the preload exposes one window.gymflow object with four methods', () => {
  const { createContextBridge } = require('./helpers/electron-mock.js');
  const contextBridge = createContextBridge();
  const ipcRenderer = createIpcRenderer(createIpcMain());
  require('../preload.js').expose(contextBridge, ipcRenderer);
  const exposed = contextBridge.exposed.gymflow;
  assert.deepEqual(Object.keys(exposed).sort(), ['add', 'filter', 'list', 'undo']);
  assert.equal(typeof exposed.list, 'function');
});

test('refresh paints one row per seeded record', async () => {
  const { model } = modelWithApp();
  const view = await model.refresh();
  assert.equal(view.total, 7);
  assert.equal(view.empty, false);
  assert.deepEqual(Object.keys(view.rows[0]).sort(), ['date', 'id', 'tag', 'title']);
  assert.equal(view.rows[0].title, 'Yoga');
});

test('an empty repository paints the empty state', async () => {
  const { createAppModel: build } = require('../renderer/app.js');
  const model = build({
    list: async () => ({ records: [], filterTag: '' }),
    add: async () => null,
    undo: async () => ({ removed: null }),
    filter: async () => ({ records: [], filterTag: '' }),
  });
  const view = await model.refresh();
  assert.equal(view.empty, true);
  assert.equal(view.total, 0);
  assert.deepEqual(view.rows, []);
});

test('setFilter reports the tag the main process stored', async () => {
  const { model } = modelWithApp();
  await model.refresh();
  const view = await model.setFilter('cardio');
  assert.equal(view.filterTag, 'cardio');
  assert.equal(view.total, 2, 'the seed has two cardio records');
});
