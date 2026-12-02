/* SHIF: 2.75% of income, minimum KES 300. */
(function () {
  'use strict';
  const { kes, pct, val, set, hero, ledger, showError, live, share, peek } = H;
  const SHIF = { rate: 0.0275, min: 300 };

  function calc() {
    const income = val('income');
    if (income === null || income <= 0) return showError('shif-error', true);
    showError('shif-error', false);

    const standard = income * SHIF.rate;
    const monthly = Math.max(standard, SHIF.min);
    const minApplied = standard < SHIF.min;
    const eff = monthly / income * 100;

    hero('s-month', monthly);
    set('s-sub', minApplied ? 'The KES 300 minimum applies at this income.' : '2.75% of ' + kes(income, 0) + '.');
    set('s-year', kes(monthly * 12));
    set('s-eff', pct(eff, 2));
    ledger('s-ledger', [
      ['Monthly income', kes(income)],
      ['2.75% of income', kes(standard)],
      ['Minimum applied?', minApplied ? 'Yes, KES 300' : 'No'],
      ['You pay', kes(monthly), { total: true }]
    ]);

    peek('default', 'SHIF per month', kes(monthly));
    share('default', [
      'SHIF on ' + kes(income, 0) + ' a month',
      'Per month: ' + kes(monthly) + (minApplied ? ' (KES 300 minimum)' : ''),
      'Per year: ' + kes(monthly * 12),
      'Effective rate: ' + pct(eff, 2)
    ]);
  }

  live('#form-shif', calc);
})();
