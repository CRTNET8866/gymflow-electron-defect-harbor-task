'use strict';

const { CheckInRepository } = require('./repository.js');
const { SEED } = require('./seed.js');
const { filterByTag } = require('./stats.js');

/**
 * Application state shared by the IPC handlers: one repository plus the
 * current tag filter. list() returns the records that pass the filter.
 */
class AppStore {
  constructor({ repository = new CheckInRepository({ records: SEED }), filterTag = '' } = {}) {
    this.repository = repository;
    this._filterTag = filterTag;
  }

  get filterTag() {
    return this._filterTag;
  }

  setFilterTag(tag) {
    this._filterTag = typeof tag === 'string' ? tag.trim() : '';
  }

  /** The records that pass the current tag filter, in insertion order. */
  list() {
    return filterByTag(this.repository.all(), this._filterTag);
  }

  add(record) {
    return this.repository.add(record);
  }

  undo() {
    return this.repository.undo();
  }
}

module.exports = { AppStore };
