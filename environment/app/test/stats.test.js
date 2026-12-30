'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { SEED } = require('../utils/seed.js');
const { countByTag } = require('../utils/stats.js');

test('countByTag counts the seed per tag and is empty for no records', () => {
  assert.deepEqual(countByTag(SEED), { mobility: 3, cardio: 2, strength: 2 });
  assert.deepEqual(countByTag([]), {});
});
