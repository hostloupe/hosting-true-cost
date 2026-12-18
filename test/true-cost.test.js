const test = require('node:test');
const assert = require('node:assert');
const T = require('../src/true-cost.js');

const plan = { intro: 2.99, renewal: 10.99, term: 48 };

test('intro term longer than the period is paid in full', () => {
  const r = T.hostingCost(plan, 36);
  assert.strictEqual(r.total, 143.52);
  assert.strictEqual(r.prepaid, true);
  assert.strictEqual(r.coversMonths, 48);
});

test('renewal months are added after the intro term', () => {
  assert.strictEqual(T.hostingCost({ intro: 2.75, renewal: 9.99, term: 36 }, 60).total, round(2.75 * 36 + 9.99 * 24));
});

test('checkout and renewal jump', () => {
  assert.strictEqual(T.checkout(plan), 143.52);
  assert.strictEqual(T.renewalJump(plan), 268);
});

test('domain with a free first year', () => {
  assert.strictEqual(T.domainCost({ register: 9.99, renew: 15.99 }, 3, true), 31.98);
  assert.strictEqual(T.domainCost({ register: 9.99, renew: 15.99 }, 3, false), 41.97);
});

test('trueCost averages over the months actually covered', () => {
  const r = T.trueCost(plan, 3, { domain: { register: 9.99, renew: 15.99 }, freeDomain: true });
  assert.strictEqual(r.total, 175.5);
  assert.strictEqual(r.averageMonthly, round(175.5 / 48));
});

test('rank filters by budget and sorts by total', () => {
  const out = T.rank([{ name: 'A', intro: 5, renewal: 5, term: 1 }, { name: 'B', intro: 2.75, renewal: 9.99, term: 36 }, { name: 'C', intro: 20, renewal: 30, term: 12 }], 3, 8);
  assert.deepStrictEqual(out.map(r => r.plan.name), ['B', 'A']);
});

test('bad input throws', () => {
  assert.throws(() => T.hostingCost({ intro: -1 }, 12), TypeError);
});

function round(v) { return Math.round(v * 100) / 100; }
