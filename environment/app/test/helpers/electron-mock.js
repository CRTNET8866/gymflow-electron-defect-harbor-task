'use strict';

/**
 * In-process Electron test double: the three objects the app talks to, with
 * the same shape as the real ones but no Electron binary and no npm install.
 */

/** Records every ipcMain.handle() registration; invoke() drives it directly. */
function createIpcMain() {
  const handlers = new Map();
  const calls = [];
  return {
    calls,
    handlers,
    handle(channel, handler) {
      handlers.set(channel, handler);
      calls.push({ channel, type: 'handle' });
    },
    async invoke(channel, ...args) {
      const handler = handlers.get(channel);
      if (!handler) {
        throw new Error(`No handler registered for '${channel}'`);
      }
      return handler({}, ...args);
    },
  };
}

/** Registers nothing; invoke() forwards to whatever ipcMain registered. */
function createIpcRenderer(ipcMain) {
  const sent = [];
  return {
    sent,
    async invoke(channel, ...args) {
      sent.push({ channel, args });
      return ipcMain.invoke(channel, ...args);
    },
  };
}

/** Collects what the preload exposes. */
function createContextBridge() {
  const exposed = {};
  return {
    exposed,
    exposeInMainWorld(key, value) {
      exposed[key] = value;
    },
  };
}

/** Minimal BrowserWindow: records the options and the file it loads. */
function createBrowserWindow() {
  const loaded = [];
  let window;
  window = {
    loaded,
    loadFile(file) {
      loaded.push(file);
      return Promise.resolve();
    },
    show() {},
  };
  return window;
}

/** Minimal app: whenReady() resolves immediately. */
function createApp() {
  const listeners = [];
  return {
    listeners,
    whenReady() {
      return Promise.resolve();
    },
    on(event, callback) {
      listeners.push({ event, callback });
    },
    quit() {},
  };
}

module.exports = {
  createIpcMain,
  createIpcRenderer,
  createContextBridge,
  createBrowserWindow,
  createApp,
  electron: () => ({
    app: createApp(),
    BrowserWindow: createBrowserWindow,
    ipcMain: createIpcMain(),
    ipcRenderer: createIpcRenderer(createIpcMain()),
    contextBridge: createContextBridge(),
  }),
};
