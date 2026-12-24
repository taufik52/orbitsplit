'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { splitByBps, xlmToStroops, stroopsToXlm } = require('../src/split');

test('stroop conversion round-trips', () => {
  assert.strictEqual(xlmToStroops('1.5'), 15000000n);
  assert.strictEqual(stroopsToXlm(15000000n), '1.5');
  assert.strictEqual(stroopsToXlm(1n), '0.0000001');
});
test('split sums exactly, remainder deterministic', () => {
  const parts = splitByBps('10', [
    { name: 'creator', bps: 7000 }, { name: 'editor', bps: 2000 }, { name: 'agent', bps: 1000 },
  ]);
  assert.deepStrictEqual(parts.map((p) => p.amountXlm), ['7', '2', '1']);
  const odd = splitByBps('0.0000003', [{ name: 'a', bps: 5000 }, { name: 'b', bps: 5000 }]);
  assert.strictEqual(odd.reduce((a, p) => a + BigInt(p.stroops), 0n), 3n);
});
test('rejects bad bps and amounts', () => {
  assert.throws(() => splitByBps('1', [{ name: 'a', bps: 9999 }]));
  assert.throws(() => xlmToStroops('1.12345678'));
});
