'use strict';

const path = require('path');
const { createApp } = require('./utils/ipc.js');

/**
 * Wires the app: registers the IPC handlers and opens the main window.
 * Electron is passed in so the same bootstrap runs under a test double.
 */
function bootstrap(electron) {
  const { app, BrowserWindow, ipcMain } = electron;
  const appApi = createApp({ ipcMain });
  const windows = [];

  function createWindow() {
    const window = new BrowserWindow({
      width: 960,
      height: 720,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    window.loadFile(path.join(__dirname, 'renderer', 'index.html'));
    windows.push(window);
    return window;
  }

  app.whenReady().then(() => {
    createWindow();
  });

  return { app, appApi, windows, createWindow };
}

module.exports = { bootstrap };

if (require.main === module) {
  bootstrap(require('electron'));
}
