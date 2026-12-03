/* 52-week savings challenge + interest. */
(function () {
  'use strict';
  const { kes, money, val, radio, set, html, hero, showError, live, share, peek, daysInYear } = H;

  const WEEKS = 52;
  const FACTOR = WEEKS * (WEEKS + 1) / 2; // 1,378
  // 4-4-5 weeks per quarter → 12 months covering exactly 52 weeks
  const MONTH_WEEKS = [4, 4, 5, 4, 4, 5, 4, 4, 5, 4, 4, 5];

  let lastTotal = 137800;
  let lastBase = 100;
  let lastReverse = false;

  /** Deposit for week w (1–52). Reverse order starts at 52× and steps down. */
  const deposit = (base, w, reverse) => base * (reverse ? WEEKS + 1 - w : w);

  /** Round a monthly figure up to a friendly payday amount. */
  function friendlyRoundUp(n) {
    const step = n >= 10000 ? 100 : n >= 1000 ? 50 : 10;
    return Math.ceil(n / step) * step;
  }

  function calcPlan() {
    const mode = radio('mode');
    document.getElementById('field-base').hidden = mode !== 'base';
    document.getElementById('field-goal').hidden = mode !== 'goal';

    const reverse = radio('order') === 'down';
    set('base-label', reverse ? 'Step amount (your smallest deposit)' : 'Week 1 amount');
    set('base-hint', reverse
      ? 'Week 1 is 52× this amount, and each week you save this much less. Week 52 is just this amount.'
      : 'Each week you save one more of this amount: week 2 is 2×, week 52 is 52×.');

    let base, total;
    if (mode === 'goal') {
      const goal = val('goal');
      if (goal === null || goal <= 0) return showError('plan-error', true, 'Enter a savings goal greater than zero.');
      total = goal;
      base = goal / FACTOR;
    } else {
      base = val('base');
      if (base === null || base <= 0) return showError('plan-error', true, 'Enter an amount greater than zero.');
      total = base * FACTOR;
    }
    showError('plan-error', false);
    lastTotal = total; lastBase = base; lastReverse = reverse;

    // Example sequences on the order choices
    const eg = n => money(base * n, base * n % 1 ? 2 : 0);
    set('order-up-eg', eg(1) + ', ' + eg(2) + ', ' + eg(3) + ' … ' + eg(52));
    set('order-down-eg', eg(52) + ', ' + eg(51) + ' … ' + eg(1));

    const first = deposit(base, 1, reverse), last = deposit(base, WEEKS, reverse);

    const monthly = total / 12;
    const avgWeek = total / WEEKS;
    let half = 0;
    for (let w = 1; w <= 26; w++) half += deposit(base, w, reverse);

    hero('p-total', total);
    set('p-sub', reverse
      ? 'Start with ' + kes(first) + ' in week 1 and save ' + kes(base) + ' less each week, down to ' + kes(last) + '.'
      : 'Start with ' + kes(first) + ' in week 1 and save ' + kes(base) + ' more each week, up to ' + kes(last) + '.');

    // Monthly callout
    set('p-monthly', kes(monthly));
    const rounded = friendlyRoundUp(monthly);
    const extra = rounded * 12 - total;
    const note = ['12 equal deposits on payday give you the same ' + kes(total, 0) + '.'];
    if (extra >= 1) note.push('Round it up to ' + kes(rounded, 0) + ' a month and you finish ' + kes(extra, 0) + ' ahead.');
    note.push('That is about ' + kes(total / 365, 0) + ' a day.');
    set('p-monthly-note', note.join(' '));

    set('p-min', kes(first));
    set('p-max', kes(last));
    set('p-avg', kes(avgWeek));
    set('p-half', kes(half));
    set('p-half-sub', Math.round(half / total * 100) + '% of the goal. ' + (reverse ? 'The hardest weeks are behind you.' : 'The second half is bigger.'));

    // Month-by-month
    let week = 0, runStep = 0, runEq = 0;
    const eq = Math.round(monthly * 100) / 100;
    let rows = '';
    MONTH_WEEKS.forEach((n, i) => {
      const from = week + 1, to = week + n;
      let stepped = 0;
      for (let w = from; w <= to; w++) stepped += deposit(base, w, reverse);
      week = to;
      const equal = i === 11 ? Math.round((total - eq * 11) * 100) / 100 : eq;
      runStep += stepped; runEq += equal;
      rows += '<tr><td>Month ' + (i + 1) + '</td><td>' + from + '–' + to + '</td><td>' + money(equal) + '</td><td>' + money(stepped) + '</td><td>' + money(runStep) + '</td></tr>';
    });
    html('p-months',
      '<thead><tr><th>Month</th><th>Weeks</th><th>Equal</th><th>Stepped</th><th>Saved so far</th></tr></thead><tbody>' + rows +
      '</tbody><tfoot><tr><td>Total</td><td></td><td>' + money(runEq) + '</td><td>' + money(runStep) + '</td><td></td></tr></tfoot>');

    // Weekly
    let wrows = '', run = 0;
    for (let w = 1; w <= WEEKS; w++) {
      const dep = deposit(base, w, reverse);
      run += dep;
      wrows += '<tr' + (w === 26 || w === 52 ? ' class="hl"' : '') + '><td>Week ' + w + '</td><td>' + money(dep) + '</td><td>' + money(run) + '</td></tr>';
    }
    html('p-weeks', '<thead><tr><th>Week</th><th>Deposit</th><th>Saved so far</th></tr></thead><tbody>' + wrows + '</tbody>');

    // Pre-fill interest tab
    const useTotal = document.getElementById('use-total');
    if (useTotal) useTotal.dataset.value = String(Math.round(total * 100) / 100);

    peek('plan', 'Monthly to reach ' + kes(total, 0), kes(monthly));
    share('plan', [
      '52-week savings challenge' + (reverse ? ' (reverse)' : ''),
      'Week 1: ' + kes(first) + ' → week 52: ' + kes(last),
      'Total after 52 weeks: ' + kes(total),
      '',
      'Paid monthly? Save ' + kes(monthly) + ' every month to reach the same total' + (extra >= 1 ? ' (or ' + kes(rounded, 0) + ' rounded up).' : '.')
    ]);
    calcInterest();
  }

  function calcInterest() {
    const balance = val('balance');
    const rate = val('rate');
    if (balance === null || balance <= 0 || rate === null || rate < 0) {
      return showError('interest-error', true);
    }
    showError('interest-error', false);

    const days = daysInYear();
    const daily = balance * (rate / 100) / days;
    const monthly = daily * 30;
    const yearly = balance * (rate / 100);

    hero('i-year', yearly);
    set('i-sub', 'On ' + kes(balance, 0) + ' at ' + rate + '% a year, simple interest over ' + days + ' days.');
    set('i-day', kes(daily));
    set('i-month', kes(monthly));
    set('i-after', kes(balance + yearly));

    // Interest earned while doing the challenge: each weekly deposit earns until week 52.
    let during = 0;
    for (let w = 1; w <= WEEKS; w++) during += deposit(lastBase, w, lastReverse) * (rate / 100) * ((WEEKS - w) * 7) / days;
    set('i-ch-title', 'About ' + kes(during, 0) + ' extra');
    set('i-ch-note', 'If you put each weekly deposit of your ' + kes(lastTotal, 0) + ' challenge into an account paying ' + rate + '%, this is roughly what it earns by week 52. ' + (lastReverse
      ? 'Starting big puts most of the money in early, so it earns far more than starting small.'
      : 'Most of the money arrives late in the year, so it earns less than a full year on the total. Starting big would earn more.'));

    peek('interest', 'Interest in a year', kes(yearly));
    share('interest', [
      'Savings interest estimate',
      'Balance: ' + kes(balance) + ' at ' + rate + '% p.a.',
      'Per day: ' + kes(daily),
      'Per month: ' + kes(monthly),
      'Per year: ' + kes(yearly)
    ]);
  }

  live('#form-plan', calcPlan);
  live('#form-interest', calcInterest);
})();
