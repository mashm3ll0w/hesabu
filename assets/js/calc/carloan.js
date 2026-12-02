/* Car loan repayments and affordability. */
(function () {
  'use strict';
  const { kes, money, val, set, html, hero, ledger, showError, live, share, peek, commas } = H;

  const termLabel = m => m + ' months (' + (m / 12).toFixed(m % 12 ? 1 : 0) + ' yr' + (m === 12 ? '' : 's') + ')';
  const payment = (P, r, n) => r === 0 ? P / n : P * r / (1 - Math.pow(1 + r, -n));

  // Deposit % chips
  document.getElementById('dep-chips').addEventListener('click', e => {
    const c = e.target.closest('[data-pct]');
    if (!c) return;
    const price = val('price') || 0;
    const dep = document.getElementById('deposit');
    dep.value = commas(Math.round(price * Number(c.dataset.pct) / 100));
    dep.dispatchEvent(new Event('input', { bubbles: true }));
  });

  function calcLoan() {
    const price = val('price'), dep = val('deposit') || 0;
    const rate = Number(document.getElementById('rate').value);
    const n = Number(document.getElementById('term').value);
    set('rate-out', rate.toFixed(1) + '% p.a.');
    set('term-out', termLabel(n));
    if (price === null || price <= 0) return showError('car-error', true, 'Enter the car price.');
    if (dep < 0 || dep >= price) return showError('car-error', true, 'The deposit must be less than the car price.');
    showError('car-error', false);

    const P = price - dep, r = rate / 100 / 12;
    const pmt = payment(P, r, n);
    const totalRep = pmt * n, interest = totalRep - P;

    hero('c-pmt', pmt);
    set('c-sub', 'For ' + termLabel(n) + ' at ' + rate.toFixed(1) + '%, after a ' + kes(dep, 0) + ' deposit (' + Math.round(dep / price * 100) + '%).');
    set('c-fin', kes(P, 0));
    set('c-int', kes(interest, 0));
    set('c-rep', kes(totalRep, 0));
    set('c-cost', kes(totalRep + dep, 0));

    let bal = P, rows = '', yrows = '', yP = 0, yI = 0;
    for (let m = 1; m <= n; m++) {
      const i = bal * r, p = pmt - i;
      bal = Math.max(0, bal - p);
      yP += p; yI += i;
      rows += '<tr><td>' + m + '</td><td>' + money(pmt) + '</td><td>' + money(p) + '</td><td>' + money(i) + '</td><td>' + money(bal) + '</td></tr>';
      if (m % 12 === 0 || m === n) {
        yrows += '<tr><td>Year ' + Math.ceil(m / 12) + '</td><td>' + money(yP, 0) + '</td><td>' + money(yI, 0) + '</td><td>' + money(bal, 0) + '</td></tr>';
        yP = 0; yI = 0;
      }
    }
    html('c-years', '<thead><tr><th>Year</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead><tbody>' + yrows + '</tbody>');
    html('c-sched', '<thead><tr><th>Month</th><th>Payment</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead><tbody>' + rows + '</tbody>');

    peek('loan', 'Monthly repayment', kes(pmt, 0));
    share('loan', [
      'Car loan',
      'Car price: ' + kes(price, 0) + ', deposit ' + kes(dep, 0),
      'Financed: ' + kes(P, 0) + ' at ' + rate.toFixed(1) + '% for ' + n + ' months',
      'Monthly repayment: ' + kes(pmt),
      'Total interest: ' + kes(interest, 0),
      'Total cost of car: ' + kes(totalRep + dep, 0)
    ]);
  }

  function calcAfford() {
    const budget = val('budget'), dep = val('a-deposit') || 0;
    const rate = Number(document.getElementById('a-rate').value);
    const n = Number(document.getElementById('a-term').value);
    set('a-rate-out', rate.toFixed(1) + '% p.a.');
    set('a-term-out', termLabel(n));
    if (budget === null || budget <= 0 || dep < 0) return showError('afford-error', true);
    showError('afford-error', false);

    const r = rate / 100 / 12;
    const maxLoan = r === 0 ? budget * n : budget * (1 - Math.pow(1 + r, -n)) / r;
    const maxCar = dep + maxLoan;
    const totalRep = budget * n;

    hero('a-max', maxCar, 0);
    set('a-sub', kes(budget, 0) + ' a month for ' + termLabel(n) + ' at ' + rate.toFixed(1) + '%, plus your ' + kes(dep, 0) + ' deposit.');
    set('a-80', kes(maxCar * 0.8, 0));
    set('a-90', kes(maxCar * 0.9, 0));
    ledger('a-ledger', [
      ['Deposit', kes(dep, 0)],
      ['Most you can borrow', kes(maxLoan, 0)],
      ['Highest car price', kes(maxCar, 0), { total: true }],
      ['Total interest', kes(totalRep - maxLoan, 0)],
      ['Total you pay (deposit + repayments)', kes(dep + totalRep, 0)]
    ]);
    peek('afford', 'Car budget up to', kes(maxCar, 0));
    share('afford', [
      'Car affordability',
      'Budget: ' + kes(budget, 0) + '/month for ' + n + ' months at ' + rate.toFixed(1) + '%',
      'Deposit: ' + kes(dep, 0),
      'Highest car price: ' + kes(maxCar, 0),
      'Comfortable (80%): ' + kes(maxCar * 0.8, 0)
    ]);
  }

  live('#form-car', calcLoan);
  live('#form-afford', calcAfford);
})();
