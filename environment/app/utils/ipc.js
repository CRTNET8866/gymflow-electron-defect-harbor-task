'use strict';

const { AppStore } = require('./store.js');

/**
 * Registers the IPC handlers the renderer talks to.
 *
 * Channels (all on the main process):
 *   gymflow:list    -> { records, filterTag }
 *   gymflow:add     -> record
 *   gymflow:undo    -> { removed }
 *   gymflow:filter  -> { records, filterTag }
 *
 * The handlers only ever return plain JSON objects so they cross the bridge
 * unchanged.
 */
function createApp({ ipcMain, store = new AppStore() }) {
  let cachedList = null;

  ipcMain.handle('gymflow:list', () => {
    if (cachedList === null) {
      cachedList = store.list();
    }
    return { records: cachedList, filterTag: store.filterTag };
  });

  ipcMain.handle('gymflow:add', (_event, record) => {
    return store.add(record);
  });

  ipcMain.handle('gymflow:undo', () => {
    return { removed: store.undo() };
  });

  ipcMain.handle('gymflow:filter', (_event, tag) => {
    store.setFilterTag(tag);
    return { records: store.list(), filterTag: store.filterTag };
  });

  return { store, channels: ['gymflow:list', 'gymflow:add', 'gymflow:undo', 'gymflow:filter'] };
}

module.exports = { createApp };
