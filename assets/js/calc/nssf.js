/* NSSF Tier I / Tier II (Year 4, Feb 2026). */
(function () {
  'use strict';
  const { kes, money, val, set, html, hero, showError, live, share, peek } = H;
  const NSSF = { tier1Limit: 9000, tier2Upper: 108000, rate: 0.06 };

  function calc() {
    const pay = val('pay');
    if (pay === null || pay <= 0) return showError('nssf-error', true);
    showError('nssf-error', false);

    const used = Math.min(pay, NSSF.tier2Upper);
    const t1Base = Math.min(used, NSSF.tier1Limit);
    const t2Base = Math.max(0, used - NSSF.tier1Limit);
    const t1 = t1Base * NSSF.rate, t2 = t2Base * NSSF.rate;
    const emp = t1 + t2, total = emp * 2;

    hero('n-emp', emp);
    set('n-sub', pay > NSSF.tier2Upper
      ? 'Capped: only the first KES 108,000 of your pay counts.'
      : '6% of ' + kes(used, 0) + ' pensionable pay.');
    set('n-er', kes(emp));
    set('n-total', kes(total));
    set('n-year', kes(total * 12));
    html('n-rows',
      '<tr><td>Tier I</td><td>' + money(t1Base) + '</td><td>' + money(t1) + '</td><td>' + money(t1) + '</td></tr>' +
      '<tr><td>Tier II</td><td>' + money(t2Base) + '</td><td>' + money(t2) + '</td><td>' + money(t2) + '</td></tr>' +
      '<tr><td><strong>Total</strong></td><td>' + money(used) + '</td><td><strong>' + money(emp) + '</strong></td><td><strong>' + money(emp) + '</strong></td></tr>');

    peek('default', 'Your NSSF per month', kes(emp));
    share('default', [
      'NSSF on ' + kes(pay, 0) + ' a month (2026 rates)',
      'Tier I: ' + kes(t1) + ' · Tier II: ' + kes(t2),
      'You: ' + kes(emp) + ' · Employer: ' + kes(emp),
      'Total per month: ' + kes(total) + ' · per year: ' + kes(total * 12)
    ]);
  }

  live('#form-nssf', calc);
})();
