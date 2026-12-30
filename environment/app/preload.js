'use strict';

/**
 * The API the renderer gets through contextBridge: one method per IPC
 * channel. Kept separate from the bridge call so tests can check the mapping.
 */
function createBridge(ipcRenderer) {
  return {
    list: () => ipcRenderer.invoke('gymflow:list'),
    add: (record) => ipcRenderer.invoke('gymflow:add', record),
    undo: () => ipcRenderer.invoke('gymflow:undo'),
    filter: (tag) => ipcRenderer.invoke('gymflow:filter', tag),
  };
}

/** Exposes the bridge as window.gymflow. */
function expose(contextBridge, ipcRenderer) {
  contextBridge.exposeInMainWorld('gymflow', createBridge(ipcRenderer));
}

module.exports = { createBridge, expose };

try {
  const { contextBridge, ipcRenderer } = require('electron');
  if (contextBridge && ipcRenderer) {
    expose(contextBridge, ipcRenderer);
  }
} catch (error) {
  // Plain Node (tests, tooling): the bridge is built explicitly instead.
}
