/* PAYE, net salary, raise analyser, contribution projection, loan limit. */
(function () {
  'use strict';
  const { kes, money, pct, val, radio, set, hero, ledger, html, showError, live, share, peek } = H;

  /* Statutory configuration (2026). Update here when rates change. */
  const CFG = {
    bands: [
      { upTo: 24000, rate: 0.10 },
      { upTo: 32333, rate: 0.25 },
      { upTo: 500000, rate: 0.30 },
      { upTo: 800000, rate: 0.325 },
      { upTo: Infinity, rate: 0.35 }
    ],
    personalRelief: 2400,
    nssf: { lower: 9000, upper: 108000, rate: 0.06 },
    shif: { rate: 0.0275, min: 300 },
    housing: 0.015,
    pensionMax: 20000,
    insurance: { rate: 0.15, max: 5000 }
  };
  const BAND_COLORS = ['#8fcfb0', '#3fa77a', '#0d7a54', '#e7a23a', '#b3412e'];
  const BAND_NAMES = ['10%', '25%', '30%', '32.5%', '35%'];

  function nssf(gross) {
    const g = Math.max(0, gross), { lower, upper, rate } = CFG.nssf;
    const tier1 = Math.min(g, lower) * rate;
    const tier2 = g > lower ? (Math.min(g, upper) - lower) * rate : 0;
    return { tier1, tier2, total: tier1 + tier2 };
  }
  const shif = g => Math.max(Math.max(0, g) * CFG.shif.rate, CFG.shif.min);
  const housing = g => Math.max(0, g) * CFG.housing;

  function bandSplit(taxable) {
    let rem = Math.max(0, taxable), lower = 0;
    return CFG.bands.map(b => {
      const width = b.upTo === Infinity ? rem : b.upTo - lower;
      const inBand = Math.max(0, Math.min(rem, width));
      rem -= inBand; lower = b.upTo;
      return { amount: inBand, tax: inBand * b.rate };
    });
  }

  function compute(basic, benefits, pension, insurance) {
    const gross = basic + benefits;
    const n = nssf(gross), s = shif(gross), h = housing(gross);
    const pensionDeduct = Math.min(Math.max(0, pension), CFG.pensionMax);
    const taxable = gross - (n.total + s + h + pensionDeduct);
    const split = bandSplit(taxable);
    const grossTax = split.reduce((a, b) => a + b.tax, 0);
    const insuranceRelief = Math.min(Math.max(0, insurance) * CFG.insurance.rate, CFG.insurance.max);
    const paye = Math.max(0, grossTax - CFG.personalRelief - insuranceRelief);
    const net = taxable - paye;
    const totalDeductions = n.total + s + h + pensionDeduct + paye;
    return {
      basic, benefits, gross, nssf: n, shif: s, housing: h, pensionDeduct, insuranceRelief,
      taxable, split, grossTax, paye, net, totalDeductions,
      effective: gross > 0 ? paye / gross * 100 : 0,
      employerTotal: gross + n.total + h
    };
  }

  let last = null;

  /* ---------- Net salary ---------- */
  function calcNet() {
    const basic = val('salary');
    if (basic === null || basic < 0) return showError('net-error', true);
    showError('net-error', false);
    const d = compute(basic, val('benefits') || 0, val('pension') || 0, val('insurance') || 0);
    last = d;

    const annual = radio('period') === 'annual';
    const m = annual ? 12 : 1;
    const P = n => kes(n * m);
    const per = annual ? 'per year' : 'per month';

    const topIdx = d.split.reduce((acc, b, i) => (b.amount > 0 ? i : acc), 0);

    set('n-label', 'Take-home pay ' + per);
    hero('n-net', d.net * m);
    html('n-sub', 'Effective tax rate <strong>' + pct(d.effective) + '</strong> · top band ' + BAND_NAMES[topIdx]);
    set('n-paye', P(d.paye));
    set('n-ded', P(d.totalDeductions));
    set('n-gross', P(d.gross));
    set('n-emp', P(d.employerTotal));

    const tot = d.taxable > 0 ? d.taxable : 1;
    html('n-bar', d.split.map((b, i) => '<span style="width:' + (b.amount / tot * 100).toFixed(2) + '%;background:' + BAND_COLORS[i] + '"></span>').join(''));
    html('n-legend', d.split.map((b, i) => b.amount > 0
      ? '<span><i style="background:' + BAND_COLORS[i] + '"></i>' + BAND_NAMES[i] + ' on ' + kes(b.amount * m, 0) + '</span>' : '').join(''));

    ledger('n-ledger', [
      ['Basic salary', P(d.basic)],
      d.benefits > 0 ? ['Allowances & benefits', P(d.benefits)] : null,
      ['Gross pay', P(d.gross), { total: true }],
      ['NSSF Tier I', '−' + P(d.nssf.tier1), { minus: true }],
      ['NSSF Tier II', '−' + P(d.nssf.tier2), { minus: true }],
      ['SHIF (2.75%)', '−' + P(d.shif), { minus: true }],
      ['Housing Levy (1.5%)', '−' + P(d.housing), { minus: true }],
      d.pensionDeduct > 0 ? ['Pension contribution', '−' + P(d.pensionDeduct), { minus: true }] : null,
      ['Taxable income', P(d.taxable), { total: true }],
      ['Tax on taxable income', P(d.grossTax)],
      ['Personal relief', '−' + P(CFG.personalRelief)],
      d.insuranceRelief > 0 ? ['Insurance relief', '−' + P(d.insuranceRelief)] : null,
      ['PAYE', '−' + P(d.paye), { minus: true }],
      ['Net pay', P(d.net), { total: true }]
    ]);
    ledger('n-employer', [
      ['Gross pay', P(d.gross)],
      ['Employer NSSF', '+' + P(d.nssf.total)],
      ['Employer Housing Levy', '+' + P(d.housing)],
      ['Total cost to employer', P(d.employerTotal), { total: true }]
    ]);

    // cross-tool fills
    document.getElementById('p-use').dataset.value = d.gross.toFixed(2);
    document.getElementById('l-use').dataset.value = d.net.toFixed(2);

    peek('net', 'Take-home ' + per, P(d.net));
    share('net', [
      'Kenya net salary (' + per + ')',
      'Gross pay: ' + P(d.gross),
      'PAYE: ' + P(d.paye) + ' (effective ' + pct(d.effective) + ')',
      'NSSF: ' + P(d.nssf.total),
      'SHIF: ' + P(d.shif),
      'Housing Levy: ' + P(d.housing),
      d.pensionDeduct > 0 ? 'Pension: ' + P(d.pensionDeduct) : null,
      'Net pay: ' + P(d.net),
      'Cost to employer: ' + P(d.employerTotal)
    ].filter(Boolean));
  }

  /* ---------- Raise ---------- */
  function calcRaise() {
    const cb = val('r-cur') || 0, cben = val('r-cur-b') || 0, nb = val('r-new') || 0, nben = val('r-new-b') || 0;
    if (!cb && !nb) return showError('raise-error', true);
    showError('raise-error', false);
    const a = compute(cb, cben, 0, 0), b = compute(nb, nben, 0, 0);
    const grossDiff = b.gross - a.gross;
    const netDiff = b.net - a.net;
    const payeDiff = b.paye - a.paye;
    const statDiff = (b.nssf.total + b.shif + b.housing) - (a.nssf.total + a.shif + a.housing);
    const keep = grossDiff !== 0 ? netDiff / grossDiff * 100 : 0;

    hero('r-gain', netDiff);
    html('r-sub', grossDiff > 0
      ? 'You keep <strong>' + pct(keep) + '</strong> of a ' + kes(grossDiff, 0) + ' gross raise.'
      : 'The new pay is not higher than the current pay.');
    set('r-net-cur', kes(a.net)); set('r-eff-cur', 'Effective tax ' + pct(a.effective));
    set('r-net-new', kes(b.net)); set('r-eff-new', 'Effective tax ' + pct(b.effective));
    set('r-year', kes(netDiff * 12));
    ledger('r-ledger', [
      ['Gross raise', kes(grossDiff)],
      ['Extra PAYE', '−' + kes(payeDiff), { minus: true }],
      ['Extra NSSF, SHIF & Housing Levy', '−' + kes(statDiff), { minus: true }],
      ['Extra take-home', kes(netDiff), { total: true }]
    ]);
    peek('raise', 'Extra take-home / month', kes(netDiff));
    share('raise', [
      'Pay rise: what I actually keep',
      'Gross raise: ' + kes(grossDiff) + ' a month',
      'Net pay: ' + kes(a.net) + ' → ' + kes(b.net),
      'Extra take-home: ' + kes(netDiff) + ' a month (' + pct(keep) + ' of the raise)'
    ]);
  }

  /* ---------- Projection ---------- */
  function calcProjection() {
    const gross = val('p-gross'), years = val('p-years');
    if (gross === null || gross < 0 || years === null || years <= 0) return showError('projection-error', true);
    showError('projection-error', false);
    const months = years * 12;
    const n = nssf(gross), s = shif(gross), h = housing(gross);
    const total = (n.total + s + h) * months;
    hero('pr-total', total, 0);
    set('pr-label', 'Your contributions over ' + years + ' year' + (years === 1 ? '' : 's'));
    set('pr-sub', 'On ' + kes(gross, 0) + ' a month, at current rates.');
    set('pr-th', 'Over ' + years + ' yrs');
    html('pr-body', [
      ['NSSF', n.total, 'Tier I ' + money(n.tier1) + ' · Tier II ' + money(n.tier2)],
      ['SHIF', s, ''],
      ['Housing Levy', h, '']
    ].map(r => '<tr><td>' + r[0] + (r[2] ? '<br><small style="color:var(--ink-3)">' + r[2] + '</small>' : '') + '</td><td>' + money(r[1]) + '</td><td>' + money(r[1] * months, 0) + '</td></tr>').join('') +
      '<tr><td><strong>Total</strong></td><td><strong>' + money(n.total + s + h) + '</strong></td><td><strong>' + money(total, 0) + '</strong></td></tr>');
    peek('projection', 'Over ' + years + ' years', kes(total, 0));
    share('projection', [
      'Statutory contributions on ' + kes(gross, 0) + '/month over ' + years + ' years',
      'NSSF: ' + kes(n.total * months, 0),
      'SHIF: ' + kes(s * months, 0),
      'Housing Levy: ' + kes(h * months, 0),
      'Total: ' + kes(total, 0)
    ]);
  }

  /* ---------- Loan ---------- */
  function calcLoan() {
    const net = val('l-net'), commit = Number(document.getElementById('l-commit').value), rate = val('l-rate'), years = val('l-years');
    set('l-commit-out', commit + '%');
    if (net === null || net < 0 || rate === null || rate < 0 || years === null || years <= 0) return showError('loan-error', true);
    showError('loan-error', false);
    const emi = net * commit / 100;
    const r = rate / 12 / 100, n = years * 12;
    const pow = Math.pow(1 + r, n);
    const principal = r === 0 ? emi * n : emi * (pow - 1) / (r * pow);
    const totalRepay = emi * n;
    hero('lo-max', principal, 0);
    set('lo-sub', 'Paying ' + kes(emi, 0) + ' a month for ' + years + ' years at ' + rate + '%.');
    ledger('lo-ledger', [
      ['Monthly repayment', kes(emi), { sub: commit + '% of ' + kes(net, 0) }],
      ['Amount you can borrow', kes(principal)],
      ['Total interest', kes(totalRepay - principal)],
      ['Total you repay', kes(totalRepay), { total: true }]
    ]);
    peek('loan', 'You could borrow', kes(principal, 0));
    share('loan', [
      'Loan affordability',
      'Net pay: ' + kes(net, 0) + ', ' + commit + '% to repayments = ' + kes(emi, 0) + '/month',
      'Rate ' + rate + '% for ' + years + ' years',
      'Borrow up to about ' + kes(principal, 0),
      'Total repaid: ' + kes(totalRepay, 0)
    ]);
  }

  live('#form-net', calcNet);
  live('#form-raise', calcRaise);
  live('#form-projection', calcProjection);
  live('#form-loan', calcLoan);
})();
