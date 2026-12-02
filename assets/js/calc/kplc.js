/* Kenya Power: prepaid tokens, postpaid bill and appliance cost.
   Used by both kenya-power-tokens-calculator.html and kenya-power-bill-calculator.html. */
(function () {
  'use strict';
  const { kes, money, val, radio, set, html, hero, ledger, showError, live, share, peek, esc } = H;
  const { TARIFFS, APPLIANCES } = window.KPLC;

  const CATS = {
    lifeline: 'Lifeline (up to 30 kWh a month)',
    ordinary1: 'Ordinary 1 (31–100 kWh a month)',
    ordinary2: 'Ordinary 2 (over 100 kWh a month)'
  };
  const monthName = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-KE', { month: 'long', year: 'numeric' });

  /* ---------- Settings ---------- */
  const monthEl = document.getElementById('kp-month');
  if (monthEl && !monthEl.value) {
    const d = new Date();
    monthEl.value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }

  function catFor(units) {
    const c = radio('kp-cat');
    if (c !== 'auto') return c;
    if (units === null || units === undefined) return 'ordinary2';
    return units <= 30 ? 'lifeline' : units <= 100 ? 'ordinary1' : 'ordinary2';
  }

  /** Latest tariff row for the category on or before the chosen month (else the newest). */
  function tariff(cat) {
    const target = new Date((monthEl.value || '2100-01') + '-28T00:00:00');
    const rows = TARIFFS.filter(r => r.customer_category === cat).sort((a, b) => a.billing_month < b.billing_month ? 1 : -1);
    return rows.find(r => new Date(r.billing_month + 'T00:00:00') <= target) || rows[0];
  }

  function perUnit(row) {
    const f = k => parseFloat(row[k]);
    const base = f('energy_rate_per_kwh');
    const fcc = f('fuel_cost_charge_per_kwh');
    const t = {
      energy: base,
      fcc,
      ferfa: f('ferfa_per_kwh'),
      ia: f('inflation_adjustment_per_kwh'),
      warma: f('warma_levy_per_kwh'),
      erc: f('erc_levy_per_kwh'),
      rep: base * f('rep_rate'),
      vat: (base + fcc) * f('vat_rate')
    };
    t.total = t.energy + t.fcc + t.ferfa + t.ia + t.warma + t.erc + t.rep + t.vat;
    return t;
  }

  function itemise(units, t) {
    return [
      ['Energy charge', kes(units * t.energy), { sub: money(t.energy, 2) + ' per kWh' }],
      ['Fuel cost charge', kes(units * t.fcc)],
      ['Forex adjustment (FERFA)', kes(units * t.ferfa)],
      ['Inflation adjustment', kes(units * t.ia)],
      ['WaRMA levy', kes(units * t.warma)],
      t.erc > 0 ? ['EPRA levy', kes(units * t.erc)] : null,
      ['REP levy (5% of energy)', kes(units * t.rep)],
      ['VAT (16% of energy + fuel)', kes(units * t.vat)]
    ];
  }

  function rateNote(row, cat, id) {
    set(id + '-rate', CATS[cat] + ' · rates gazetted for ' + monthName(row.billing_month) + '. All-in cost ' + kes(perUnit(row).total) + ' per kWh.');
  }

  /* ---------- Tokens: amount → units ---------- */
  function calcBuy() {
    if (!document.getElementById('form-buy')) return;
    const amount = val('buy-amount');
    if (amount === null || amount <= 0) return showError('buy-error', true);
    showError('buy-error', false);
    const cat = catFor(null), row = tariff(cat), t = perUnit(row);
    const units = amount / t.total;
    html('buy-hero', money(units, 1) + '<span class="cur" style="margin:0 0 0 8px">kWh</span>');
    set('buy-sub', 'For ' + kes(amount, 0) + ' at ' + kes(t.total) + ' per unit.');
    set('buy-energy', kes(units * t.energy));
    set('buy-other', kes(amount - units * t.energy));
    ledger('buy-ledger', itemise(units, t).concat([['Total paid', kes(amount), { total: true }]]));
    rateNote(row, cat, 'buy');
    peek('buy', 'Units for ' + kes(amount, 0), money(units, 1) + ' kWh');
    share('buy', ['KPLC tokens', kes(amount, 0) + ' buys about ' + money(units, 1) + ' units', 'Cost per unit: ' + kes(t.total), 'Tariff: ' + CATS[cat] + ', ' + monthName(row.billing_month)]);
  }

  /* ---------- Units → amount (tokens "plan" and postpaid bill) ---------- */
  function calcUnits(prefix) {
    if (!document.getElementById('form-' + prefix)) return;
    const units = val(prefix + '-units');
    if (units === null || units <= 0) return showError(prefix + '-error', true);
    showError(prefix + '-error', false);
    const cat = catFor(units), row = tariff(cat), t = perUnit(row);
    const amount = units * t.total;
    hero(prefix + '-hero', amount);
    set(prefix + '-sub', money(units, 0) + ' kWh at ' + kes(t.total) + ' per unit' + (radio('kp-cat') === 'auto' ? ' · ' + CATS[cat].split(' (')[0] + ' band' : '') + '.');
    set(prefix + '-energy', kes(units * t.energy));
    set(prefix + '-other', kes(amount - units * t.energy));
    ledger(prefix + '-ledger', itemise(units, t).concat([['Total', kes(amount), { total: true }]]));
    rateNote(row, cat, prefix);
    const label = prefix === 'bill' ? 'Bill for ' + money(units, 0) + ' kWh' : 'Cost of ' + money(units, 0) + ' units';
    peek(prefix, label, kes(amount));
    share(prefix, [prefix === 'bill' ? 'KPLC postpaid bill estimate' : 'KPLC token cost', money(units, 0) + ' kWh = ' + kes(amount), 'Cost per unit: ' + kes(t.total), 'Tariff: ' + CATS[cat] + ', ' + monthName(row.billing_month)]);
  }

  /* ---------- Appliance ---------- */
  const catSel = document.getElementById('app-cat');
  const appSel = document.getElementById('app-name');
  if (catSel) {
    catSel.innerHTML = '<option value="">Choose a category</option>' + Object.keys(APPLIANCES).map(c => '<option>' + esc(c) + '</option>').join('');
    catSel.addEventListener('change', () => {
      const list = APPLIANCES[catSel.value] || [];
      appSel.innerHTML = '<option value="">Choose an appliance</option>' + list.map((a, i) => '<option value="' + i + '">' + esc(a[0]) + '</option>').join('');
    });
    appSel.addEventListener('change', () => {
      const a = (APPLIANCES[catSel.value] || [])[appSel.value];
      if (!a) return;
      document.getElementById('app-watts').value = a[1];
      document.getElementById('app-hours').value = a[2];
      document.getElementById('app-days').value = a[3];
    });
    // sensible starting example
    catSel.value = 'Fridges & Freezers';
    catSel.dispatchEvent(new Event('change'));
    appSel.value = '4';
    appSel.dispatchEvent(new Event('change'));
  }

  function calcAppliance() {
    if (!document.getElementById('form-app')) return;
    const watts = val('app-watts'), hours = val('app-hours'), days = val('app-days'), qty = val('app-qty') || 1;
    if (watts === null || watts <= 0 || hours === null || hours < 0 || hours > 24 || days === null || days <= 0 || days > 31) {
      return showError('app-error', true);
    }
    showError('app-error', false);
    const kwh = watts / 1000 * hours * days * qty;
    const cat = catFor(null), row = tariff(cat), t = perUnit(row);
    const cost = kwh * t.total;
    const name = appSel && appSel.value !== '' ? appSel.options[appSel.selectedIndex].text : 'This appliance';
    hero('app-hero', cost);
    set('app-sub', (qty > 1 ? qty + ' × ' : '') + name + ' · ' + money(kwh, 1) + ' kWh a month');
    set('app-kwh', money(kwh, 1) + ' kWh');
    set('app-day', kes(cost / days));
    set('app-year', kes(cost * 12, 0));
    set('app-share', (kwh / 200 * 100).toFixed(0) + '%');
    rateNote(row, cat, 'app');
    peek('appliance', name + ' per month', kes(cost));
    share('appliance', ['Appliance running cost', (qty > 1 ? qty + ' × ' : '') + name + ': ' + watts + 'W, ' + hours + ' h/day, ' + days + ' days/month', 'Uses ' + money(kwh, 1) + ' kWh a month', 'Costs about ' + kes(cost) + ' a month (' + kes(cost * 12, 0) + ' a year)']);
  }

  function all() { calcBuy(); calcUnits('plan'); calcUnits('bill'); calcAppliance(); }

  live('#kp-settings', all);
  if (document.getElementById('form-buy')) live('#form-buy', calcBuy);
  if (document.getElementById('form-plan')) live('#form-plan', () => calcUnits('plan'));
  if (document.getElementById('form-bill')) live('#form-bill', () => calcUnits('bill'));
  if (document.getElementById('form-app')) live('#form-app', calcAppliance);
})();
