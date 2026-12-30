'use strict';

const { CheckIn, isValidIsoDate } = require('./check-in.js');

/**
 * In-memory attendance repository. Records keep the order they were added in;
 * the id is 'c' + the next free number, so nothing depends on the clock.
 */
class CheckInRepository {
  constructor({ records = [] } = {}) {
    this._records = records.map((record) =>
      record instanceof CheckIn ? record : new CheckIn(record),
    );
  }

  get count() {
    return this._records.length;
  }

  /** A shallow copy of every record, in insertion order. */
  all() {
    return this._records.slice();
  }

  /** The record added most recently, or null when the repository is empty. */
  lastAdded() {
    if (this._records.length === 0) {
      return null;
    }
    return this._records[this._records.length - 1];
  }

  add({ className, date, tag } = {}) {
    if (typeof className !== 'string' || className.trim() === '') {
      throw new Error('className is required');
    }
    if (!isValidIsoDate(date)) {
      throw new Error(`invalid date "${date}"`);
    }
    if (typeof tag !== 'string' || tag.trim() === '') {
      throw new Error('tag is required');
    }
    const record = new CheckIn({
      id: `c${String(this._nextNumber()).padStart(2, '0')}`,
      className: className.trim(),
      date,
      tag: tag.trim(),
    });
    this._records.push(record);
    return record;
  }

  removeById(id) {
    const index = this._records.findIndex((record) => record.id === id);
    if (index < 0) {
      return false;
    }
    this._records.splice(index, 1);
    return true;
  }

  /**
   * Undoes the most recent add and returns the removed record, or null when
   * there is nothing to undo.
   */
  undo() {
    const latest = this._records
      .slice()
      .sort((left, right) => (left.date < right.date ? 1 : left.date > right.date ? -1 : 0))[0];
    if (!latest) {
      return null;
    }
    this.removeById(latest.id);
    return latest;
  }

  _nextNumber() {
    let highest = 0;
    for (const record of this._records) {
      const match = /^c(\d+)$/.exec(record.id);
      if (match) {
        highest = Math.max(highest, Number(match[1]));
      }
    }
    return highest + 1;
  }
}

module.exports = { CheckInRepository };
