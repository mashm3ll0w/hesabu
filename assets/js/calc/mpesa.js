/* M-PESA send / withdraw charges and Ziidi interest. */
(function () {
  'use strict';
  const { kes, money, val, radio, set, html, hero, ledger, showError, live, share, peek, daysInYear } = H;

  /* [min, max, fee] bands. Update here when Safaricom changes its tariff. */
  const SEND = [
    [1, 100, 0], [101, 500, 7], [501, 1000, 13], [1001, 1500, 23], [1501, 2500, 33],
    [2501, 3500, 53], [3501, 5000, 57], [5001, 7500, 78], [7501, 10000, 90],
    [10001, 15000, 100], [15001, 20000, 105], [20001, 250000, 108]
  ];
  const AGENT = [
    [50, 100, 11], [101, 2500, 29], [2501, 3500, 52], [3501, 5000, 69], [5001, 7500, 87],
    [7501, 10000, 115], [10001, 15000, 167], [15001, 20000, 185], [20001, 35000, 197],
    [35001, 50000, 270], [50001, 250000, 309]
  ];
  const ATM = [[200, 2500, 35], [2501, 5000, 69], [5001, 10000, 115], [10001, 35000, 203]];

  function lookup(table, amount) {
    const a = Math.ceil(amount);
    for (const [min, max, fee] of table) if (a >= min && a <= max) return fee;
    return null; // not available for this amount
  }

  /** Smallest amount S such that S minus the agent fee on S is at least `cash`. */
  function amountForCash(cash) {
    for (let s = Math.ceil(cash); s <= 250000; s++) {
      const f = lookup(AGENT, s);
      if (f !== null && s - f >= cash) return { send: s, fee: f };
    }
    return null;
  }

  function calcSend() {
    const mode = radio('mode');
    set('amount-label', mode === 'cash' ? 'Cash they need in hand' : 'Amount to send');
    const input = val('amount');
    if (input === null || input <= 0 || input > 250000) return showError('send-error', true);

    let amount = input, cashTarget = null;
    if (mode === 'cash') {
      if (input < 39) return showError('send-error', true, 'Agents only pay out from KES 50, so enter at least KES 39 cash.');
      const r = amountForCash(input);
      if (!r) return showError('send-error', true, 'That amount is above the M-PESA limit once the withdrawal fee is added.');
      amount = r.send; cashTarget = input;
    }
    showError('send-error', false, 'Enter an amount from KES 1 to KES 250,000.');

    const sendFee = lookup(SEND, amount) || 0;
    const agentFee = lookup(AGENT, amount);
    const atmFee = lookup(ATM, amount);
    const wallet = amount + sendFee;

    if (mode === 'cash') {
      set('s-label', 'Send this amount');
      hero('s-hero', amount, 0);
      html('s-sub', 'They withdraw at an agent and keep <strong>' + kes(cashTarget, 0) + '</strong>. You need ' + kes(wallet, 0) + ' in your M-PESA.');
    } else {
      set('s-label', 'You need in your M-PESA');
      hero('s-hero', wallet, 0);
      html('s-sub', sendFee === 0 ? 'Free to send at this amount.' : 'To send ' + kes(amount, 0) + ', including a <strong>' + kes(sendFee, 0) + '</strong> fee.');
    }

    set('s-fee', sendFee === 0 ? 'Free' : kes(sendFee, 0));
    set('s-agent', agentFee === null ? 'N/A' : kes(agentFee, 0));
    set('s-atm', atmFee === null ? 'N/A' : kes(atmFee, 0));
    set('s-both', agentFee === null ? 'N/A' : kes(sendFee + agentFee, 0));

    ledger('s-ledger', [
      ['Amount sent', kes(amount, 0)],
      ['Sending fee (paid by you)', '+' + kes(sendFee, 0)],
      ['Taken from your M-PESA', kes(wallet, 0), { total: true }],
      agentFee !== null ? ['Agent withdrawal fee (paid by them)', '−' + kes(agentFee, 0), { minus: true }] : ['Agent withdrawal', 'Not available'],
      agentFee !== null ? ['Cash after agent withdrawal', kes(amount - agentFee, 0), { total: true }] : null,
      atmFee !== null ? ['Or cash after ATM withdrawal', kes(amount - atmFee, 0), { sub: 'ATM fee ' + kes(atmFee, 0) }] : ['ATM withdrawal', 'Not available', { sub: 'ATMs pay out KES 200 – 35,000' }]
    ]);

    peek('send', mode === 'cash' ? 'Send' : 'Total from your M-PESA', kes(mode === 'cash' ? amount : wallet, 0));
    share('send', [
      'M-PESA charges for ' + kes(amount, 0),
      mode === 'cash' ? 'So they get ' + kes(cashTarget, 0) + ' cash after withdrawing' : null,
      'Sending fee: ' + kes(sendFee, 0),
      'Total from sender: ' + kes(wallet, 0),
      agentFee !== null ? 'Agent withdrawal fee: ' + kes(agentFee, 0) : null,
      atmFee !== null ? 'ATM withdrawal fee: ' + kes(atmFee, 0) : null
    ].filter(Boolean));
  }

  function calcZiidi() {
    const bal = val('z-bal'), rate = val('z-rate');
    if (bal === null || bal <= 0 || rate === null || rate < 0) return showError('ziidi-error', true);
    showError('ziidi-error', false);
    const days = daysInYear();
    const daily = bal * (rate / 100) / days;
    const yearly = bal * rate / 100;
    hero('z-month', daily * 30);
    set('z-sub', 'On ' + kes(bal, 0) + ' at ' + rate + '% a year.');
    set('z-day', kes(daily));
    set('z-year', kes(yearly));
    set('z-total', kes(bal + yearly));
    peek('ziidi', 'Ziidi interest / month', kes(daily * 30));
    share('ziidi', [
      'Ziidi interest on ' + kes(bal, 0) + ' at ' + rate + '%',
      'Per day: ' + kes(daily),
      'Per month: ' + kes(daily * 30),
      'Per year: ' + kes(yearly)
    ]);
  }

  // Reference table
  html('tariff', '<thead><tr><th>Amount (KES)</th><th>Send</th><th>Agent</th><th>ATM</th></tr></thead><tbody>' +
    (function () {
      // Every point where any of the three tariffs changes becomes a row.
      const cuts = new Set([1, 250001]);
      [SEND, AGENT, ATM].forEach(t => t.forEach(([min, max]) => { cuts.add(min); cuts.add(max + 1); }));
      const pts = Array.from(cuts).sort((a, b) => a - b);
      const rows = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1] - 1;
        if (a > 250000) break;
        const f = [lookup(SEND, a), lookup(AGENT, a), lookup(ATM, a)];
        const prev = rows[rows.length - 1];
        if (prev && prev.f.join() === f.join()) { prev.b = b; continue; } // merge identical rows
        rows.push({ a, b, f });
      }
      return rows.map(r => '<tr><td>' + money(r.a, 0) + ' – ' + money(r.b, 0) + '</td><td>' + (r.f[0] ? r.f[0] : 'Free') + '</td><td>' +
        (r.f[1] === null ? '–' : r.f[1]) + '</td><td>' + (r.f[2] === null ? '–' : r.f[2]) + '</td></tr>').join('');
    })() + '</tbody>');

  live('#form-send', calcSend);
  live('#form-ziidi', calcZiidi);
})();
