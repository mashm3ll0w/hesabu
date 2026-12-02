/* Mobile loans: M-Shwari, KCB M-PESA, Timiza, Tala and a comparison. */
(function () {
  'use strict';
  const { kes, pct, val, set, html, hero, ledger, showError, live, share, peek, onTab, tab, today, dueDate, esc } = H;

  /* Rates. Update here when lenders change their pricing. */
  const LENDERS = {
    mshwari: { name: 'M-Shwari', fee: 0.075, excise: 0.20, days: 30, feeName: 'Facility fee' },
    kcb: { name: 'KCB M-PESA', fee: 0.0906, excise: 0, days: 30, feeName: 'Facility fee' },
    timiza: { name: 'Timiza', fee: 0.0875, excise: 0.20, days: 30, feeName: 'Access fee' }
  };

  const dateEl = document.getElementById('date');
  if (dateEl && !dateEl.value) dateEl.value = today();

  function talaShown(t) { document.getElementById('tala-fields').hidden = !(t === 'tala' || t === 'compare'); }
  onTab(talaShown);
  talaShown(tab());

  function flatLoan(key, amt, date) {
    const L = LENDERS[key];
    const fee = Math.round(amt * L.fee);
    const excise = Math.round(fee * L.excise);
    return {
      key, name: L.name, amt, fee, excise,
      receive: amt - excise, repay: amt + fee, cost: fee + excise,
      days: L.days, due: dueDate(date, L.days),
      note: (L.fee * 100).toFixed(2).replace(/\.?0+$/, '') + '% ' + L.feeName.toLowerCase() + (L.excise ? ' + excise' : '') + ' · ' + L.days + ' days',
      feeName: L.feeName, feePct: L.fee * 100
    };
  }

  function talaLoan(amt, date, rate, days) {
    const interest = rate / 100 * amt * days;
    return {
      key: 'tala', name: 'Tala', amt, fee: interest, excise: 0,
      receive: amt, repay: amt + interest, cost: interest, days, due: dueDate(date, days),
      note: rate + '% a day · ' + days + ' days', rate
    };
  }

  function renderOne(r) {
    hero(r.key + '-hero', r.repay);
    html(r.key + '-sub', 'Due <strong>' + esc(r.due.label) + '</strong> (' + esc(r.due.countdown) + ')');
    html(r.key + '-stats',
      '<div class="stat good"><div class="stat-label">You receive</div><div class="stat-value">' + kes(r.receive) + '</div></div>' +
      '<div class="stat"><div class="stat-label">Total cost</div><div class="stat-value">' + kes(r.cost) + '</div><div class="stat-sub">' + pct(r.cost / r.amt * 100) + ' of the loan</div></div>' +
      '<div class="stat wide"><div class="stat-label">Cost per day</div><div class="stat-value">' + kes(r.cost / r.days) + '</div></div>');
    if (r.key === 'tala') {
      ledger('tala-ledger', [
        ['Loan amount', kes(r.amt)],
        ['Interest', '+' + kes(r.fee), { sub: r.rate + '% × ' + r.days + ' days' }],
        ['You repay', kes(r.repay), { total: true }]
      ]);
    } else {
      ledger(r.key + '-ledger', [
        ['Loan amount', kes(r.amt)],
        r.excise ? ['Excise duty (20% of fee)', '−' + kes(r.excise), { minus: true, sub: 'Taken from what you receive' }] : null,
        ['You receive', kes(r.receive), { total: true }],
        [r.feeName + ' (' + r.feePct.toFixed(2).replace(/\.?0+$/, '') + '%)', '+' + kes(r.fee)],
        ['You repay', kes(r.repay), { total: true }]
      ]);
    }
    peek(r.key, 'Repay ' + r.name, kes(r.repay));
    share(r.key, [
      r.name + ' loan of ' + kes(r.amt, 0),
      'You receive: ' + kes(r.receive),
      'Total cost: ' + kes(r.cost),
      'You repay: ' + kes(r.repay),
      'Due: ' + r.due.label
    ]);
  }

  function calc() {
    const amt = val('amount');
    const date = dateEl.value;
    if (!amt || amt <= 0 || !date) return showError('loan-error', true, 'Enter a loan amount and date.');
    const rate = val('tala-rate'), days = Math.round(val('tala-days') || 0);
    if (!rate || rate <= 0 || days < 1 || days > 61) return showError('loan-error', true, 'Tala needs a daily rate above 0 and a term of 1 to 61 days.');
    showError('loan-error', false);

    const all = [flatLoan('mshwari', amt, date), flatLoan('kcb', amt, date), flatLoan('timiza', amt, date), talaLoan(amt, date, rate, days)];
    all.forEach(renderOne);

    const ranked = all.slice().sort((a, b) => a.cost - b.cost);
    const best = ranked[0], worst = ranked[ranked.length - 1];
    set('cmp-hero', best.name);
    html('cmp-sub', 'Costs <strong>' + kes(best.cost) + '</strong>, which is ' + kes(worst.cost - best.cost) + ' less than ' + esc(worst.name) + '.');
    html('cmp-list', ranked.map((r, i) =>
      '<li' + (i === 0 ? ' class="best"' : '') + '><span class="pos">' + (i + 1) + '</span>' +
      '<span><span class="name">' + esc(r.name) + (i === 0 ? '<span class="tag">Cheapest</span>' : '') + '</span><br><span class="meta">' + esc(r.note) + '</span></span>' +
      '<span><span class="amt">' + kes(r.repay, 0) + '</span><br><span class="eff">cost ' + kes(r.cost, 0) + ' · ' + pct(r.cost / r.amt * 100) + '</span></span></li>'
    ).join(''));
    peek('compare', 'Cheapest: ' + best.name, kes(best.cost) + ' cost');
    share('compare', ['Mobile loans compared for ' + kes(amt, 0)]
      .concat(ranked.map((r, i) => (i + 1) + '. ' + r.name + ': repay ' + kes(r.repay, 0) + ' (cost ' + kes(r.cost, 0) + ')')));
  }

  live('#form-loan', calc);
})();
