'use strict';

/**
 * Renderer-side state for the GymFlow window. It only talks to the main
 * process through the bridge object created in preload.js (window.gymflow).
 *
 * view() returns a plain object so the rendering can be checked without a DOM:
 *   { filterTag, rows: [{ id, title, date, tag }], total, empty }
 */
function createAppModel(bridge) {
  const model = {
    records: [],
    filterTag: '',
    error: null,

    async refresh() {
      try {
        const list = await bridge.list();
        model.records = list.records.slice();
        model.filterTag = list.filterTag || '';
        model.error = null;
      } catch (error) {
        model.error = String(error && error.message ? error.message : error);
      }
      return model.view();
    },

    async add(record) {
      await bridge.add(record);
      return model.refresh();
    },

    async undo() {
      await bridge.undo();
      return model.refresh();
    },

    async setFilter(tag) {
      const result = await bridge.filter(tag);
      model.records = result.records.slice();
      model.filterTag = result.filterTag || '';
      return model.view();
    },

    view() {
      const rows = model.records.map((record) => ({
        id: record.id,
        title: record.className,
        date: record.date,
        tag: record.tag,
      }));
      return {
        filterTag: model.filterTag,
        total: rows.length,
        rows,
        empty: rows.length === 0,
        error: model.error,
      };
    },
  };
  return model;
}

module.exports = { createAppModel };

if (typeof module === 'undefined') {
  window.createAppModel = createAppModel;
}
