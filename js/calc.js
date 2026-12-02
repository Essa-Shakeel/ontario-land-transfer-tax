// Ontario and Toronto land transfer tax. No DOM: unit-tested in Node.
import { bracketTax, round2 } from './fin.js';

// All bands and rebates live here. note: verify current rules before relying on them.
export const RATES = {
  asOf: 2026,
  note: 'verify current rules',
  // Provincial marginal bands. 'single' = single-family home; 'other' = duplex, triplex or other.
  provincial: {
    single: [
      { from: 0, rate: 0.005 }, { from: 55000, rate: 0.01 }, { from: 250000, rate: 0.015 },
      { from: 400000, rate: 0.02 }, { from: 2000000, rate: 0.025 },
    ],
    other: [
      { from: 0, rate: 0.005 }, { from: 55000, rate: 0.01 }, { from: 250000, rate: 0.015 },
      { from: 400000, rate: 0.02 },
    ],
  },
  // Toronto municipal bands above torontoAbove replace the provincial bands from that point up.
  torontoAbove: 3000000,
  toronto: {
    current: [ // closings on or after April 1, 2026
      { from: 3000000, rate: 0.044 }, { from: 4000000, rate: 0.0545 }, { from: 5000000, rate: 0.065 },
      { from: 10000000, rate: 0.0755 }, { from: 20000000, rate: 0.086 },
    ],
    prior: [ // closings before April 1, 2026
      { from: 3000000, rate: 0.035 }, { from: 4000000, rate: 0.045 }, { from: 5000000, rate: 0.055 },
      { from: 10000000, rate: 0.065 }, { from: 20000000, rate: 0.075 },
    ],
  },
  // Maximum first-time buyer refunds. Each refund is also capped at the tax it refunds.
  rebates: { ontario: 4000, toronto: 4475 },
};

/** Brackets that apply to a price: provincial, or Toronto's list when toronto is true. */
export function bands(type = 'other', toronto = false, preset = 'current') {
  const kind = type === 'single' ? 'single' : 'other';
  if (!toronto) return RATES.provincial[kind];
  const top = RATES.toronto[preset === 'prior' ? 'prior' : 'current'];
  return [...RATES.provincial[kind].filter((b) => b.from < RATES.torontoAbove), ...top];
}

/** Tax by band: the slice of the price in each band, its rate and the tax on that slice. */
export function breakdown(price, brackets) {
  return brackets
    .map((b, i) => {
      const to = i + 1 < brackets.length ? brackets[i + 1].from : Infinity;
      const amount = Math.max(0, Math.min(price, to) - b.from);
      return { from: b.from, to, rate: b.rate, amount, tax: amount * b.rate };
    })
    .filter((r) => r.amount > 0);
}

/**
 * Land transfer tax on a purchase.
 * type: 'single' or 'other'. preset: 'current' or 'prior' (Toronto only). firstTime: first-time buyer refunds.
 * A refund is the lesser of the tax it refunds and its maximum, so it never makes the tax negative.
 */
export function landTransferTax({ price = 0, type = 'other', toronto = false, preset = 'current', firstTime = false } = {}) {
  const p = Math.max(0, Number(price) || 0);
  const kind = type === 'single' ? 'single' : 'other';
  const provincial = bracketTax(p, RATES.provincial[kind]);
  const municipalBands = toronto ? bands(kind, true, preset) : [];
  const municipal = toronto ? bracketTax(p, municipalBands) : 0;
  let rebates = 0;
  if (firstTime) {
    rebates += Math.min(provincial, RATES.rebates.ontario);
    if (toronto) rebates += Math.min(municipal, RATES.rebates.toronto);
  }
  const total = provincial + municipal;
  return {
    price: p,
    provincial: round2(provincial),
    municipal: round2(municipal),
    total: round2(total),
    rebates: round2(rebates),
    net: round2(total - rebates),
    effectiveRate: p > 0 ? total / p : 0,
    rows: breakdown(p, toronto ? municipalBands : RATES.provincial[kind]),
  };
}
