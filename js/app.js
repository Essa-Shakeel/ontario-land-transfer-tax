// UI wiring for Ontario Land Transfer Tax.
import { $, money, pct, readForm, onInput, kpis, table, ready } from './ui.js';
import { landTransferTax } from './calc.js';

function render() {
  const r = landTransferTax(readForm($('#inputs')));

  kpis($('#kpis'), [
    { label: 'Total land transfer tax', value: money(r.total), tone: 'main' },
    { label: 'First-time rebates', value: money(r.rebates), tone: r.rebates > 0 ? 'good' : '' },
    { label: 'Net tax you pay', value: money(r.net) },
    { label: 'Effective rate', value: pct(r.effectiveRate) },
  ]);

  const parts = [`Ontario tax is ${money(r.provincial)}`];
  if (r.municipal) parts.push(`Toronto tax is ${money(r.municipal)}`);
  $('#verdict').textContent = parts.join('. ') + '. ' + (r.rebates > 0
    ? `Rebates take off ${money(r.rebates)}, leaving ${money(r.net)} to pay at closing.`
    : 'Tick the first-time buyer box if you qualify for the rebate.');

  table($('#table'), ['From', 'To', 'Rate', 'Amount in band', 'Tax'],
    r.rows.map((x) => [money(x.from, 0), x.to === Infinity ? 'and up' : money(x.to, 0), pct(x.rate, 2), money(x.amount), money(x.tax)]),
    { num: [2, 3, 4] });
}

onInput($('#inputs'), render);
render(); ready();
