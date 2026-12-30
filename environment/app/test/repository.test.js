'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { SEED } = require('../utils/seed.js');
const { isValidIsoDate } = require('../utils/check-in.js');
const { CheckInRepository } = require('../utils/repository.js');

test('the seed holds seven valid dated records in ascending order', () => {
  assert.equal(SEED.length, 7);
  for (const record of SEED) {
    assert.match(record.id, /^c\d{2}$/);
    assert.equal(isValidIsoDate(record.date), true, record.date);
    assert.ok(record.className.length > 0);
    assert.ok(record.tag.length > 0);
  }
  const dates = SEED.map((record) => record.date);
  assert.deepEqual(dates, dates.slice().sort());
});

test('add assigns the next free id and trims its text fields', () => {
  const repository = new CheckInRepository({ records: SEED });
  const added = repository.add({ className: '  Yoga  ', date: '2026-12-14', tag: ' mobility ' });
  assert.equal(added.id, 'c08');
  assert.equal(added.className, 'Yoga');
  assert.equal(added.tag, 'mobility');
  assert.equal(repository.count, 8);
});

test('add refuses a missing class name, an invalid date and a missing tag', () => {
  const repository = new CheckInRepository();
  assert.throws(() => repository.add({ className: '', date: '2026-12-14', tag: 'cardio' }));
  assert.throws(() => repository.add({ className: 'Yoga', date: '2026-02-30', tag: 'cardio' }));
  assert.throws(() => repository.add({ className: 'Yoga', date: '2026-12-14', tag: ' ' }));
  assert.equal(repository.count, 0);
});

test('all returns a copy and lastAdded is the record added most recently', () => {
  const repository = new CheckInRepository({ records: SEED });
  const list = repository.all();
  list.pop();
  assert.equal(repository.count, 7);
  const added = repository.add({ className: 'Spin', date: '2026-11-03', tag: 'cardio' });
  assert.equal(repository.lastAdded().id, added.id);
  assert.equal(repository.count, 8);
});
