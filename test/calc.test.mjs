import { test } from 'node:test';
import assert from 'node:assert/strict';
import { landTransferTax, breakdown, bands } from '../js/calc.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

test('$500,000 single-family home: 275 + 1,950 + 2,250 + 2,000 = $6,475 Ontario tax', () => {
  near(landTransferTax({ price: 500000, type: 'single' }).total, 6475);
});

test('bands are marginal: $250,000 is exactly 275 + 1,950 = $2,225', () => {
  near(landTransferTax({ price: 250000, type: 'single' }).total, 2225);
});

test('duplex at $489,900: 4,475 + 89,900 x 2% = $6,273; first-time rebate of $4,000 leaves $2,273', () => {
  const r = landTransferTax({ price: 489900, type: 'other', firstTime: true });
  near(r.total, 6273);
  near(r.rebates, 4000);
  near(r.net, 2273);
});

test('Toronto adds a second $6,475 tax; both first-time rebates apply', () => {
  // Ontario 6,475 + Toronto 6,475 = 12,950. Rebates 4,000 + 4,475 = 8,475. Net 4,475.
  const r = landTransferTax({ price: 500000, type: 'single', toronto: true, firstTime: true });
  near(r.total, 12950);
  near(r.rebates, 8475);
  near(r.net, 4475);
});

test('Toronto bands above $3M: $4,000,000 home is $105,475 (current) or $96,475 (prior)', () => {
  // Up to $3M: 4,475 + 32,000 (400k to 2M at 2%) + 25,000 (2M to 3M at 2.5%) = 61,475.
  // Then 3M to 4M: 1,000,000 x 4.4% = 44,000 (current) or x 3.5% = 35,000 (prior).
  near(landTransferTax({ price: 4000000, type: 'single', toronto: true }).municipal, 105475);
  near(landTransferTax({ price: 4000000, type: 'single', toronto: true, preset: 'prior' }).municipal, 96475);
});

test('rebate is capped at $4,000 on a $1,000,000 home: tax 16,475, net 12,475', () => {
  // 4,475 + 600,000 x 2% = 16,475 tax.
  const r = landTransferTax({ price: 1000000, type: 'single', firstTime: true });
  near(r.total, 16475);
  near(r.rebates, 4000);
  near(r.net, 12475);
});

test('rebate never exceeds the tax: $300,000 first-time buyer owes nothing', () => {
  // 275 + 1,950 + 50,000 x 1.5% = 750, so tax 2,975 and the rebate covers all of it.
  const r = landTransferTax({ price: 300000, firstTime: true });
  near(r.total, 2975);
  near(r.net, 0);
});

test('zero, negative and blank input give zero tax with no NaN', () => {
  for (const input of [{}, { price: 0 }, { price: -5000 }, { price: 'abc' }]) {
    const r = landTransferTax(input);
    assert.equal(r.total, 0);
    assert.equal(r.net, 0);
    assert.equal(r.effectiveRate, 0);
    assert.deepEqual(r.rows, []);
  }
});

test('breakdown rows add up to the provincial tax', () => {
  const rows = breakdown(500000, bands('single'));
  near(rows.reduce((t, r) => t + r.tax, 0), 6475);
  assert.equal(rows.length, 4);
  assert.equal(rows[3].amount, 100000);
});
