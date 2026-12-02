/* Nairobi Expressway tolls. */
(function () {
  'use strict';
  const { kes, val, radio, set, html, hero, ledger, showError, live, share, peek } = H;

  /* Class 3 base fares (KES, one way). Key: ENTRY-EXIT. */
  const FARES = {
    'MLO-XSGR': 250, 'MLO-XEAS': 250, 'MLO-XSOU': 330, 'MLO-XCAP': 410, 'MLO-XHAI': 410, 'MLO-XMUS': 500, 'MLO-XWES': 500,
    'SYO-XSGR': 170, 'SYO-XEAS': 250, 'SYO-XSOU': 330, 'SYO-XCAP': 330, 'SYO-XHAI': 410, 'SYO-XMUS': 410, 'SYO-XWES': 500,
    'SGR-XEAS': 170, 'SGR-XSOU': 250, 'SGR-XCAP': 330, 'SGR-XHAI': 330, 'SGR-XMUS': 410, 'SGR-XWES': 410,
    'JKI-XEAS': 170, 'JKI-XSOU': 250, 'JKI-XCAP': 250, 'JKI-XHAI': 330, 'JKI-XMUS': 330, 'JKI-XWES': 410,
    'EAS-XSOU': 170, 'EAS-XCAP': 250, 'EAS-XHAI': 250, 'EAS-XMUS': 330, 'EAS-XWES': 410,
    'SOU-XHAI': 170, 'SOU-XMUS': 250, 'SOU-XWES': 330,
    'CAP-XMUS': 170, 'CAP-XHAI': 170, 'CAP-XWES': 250,
    'HAI-XMUS': 170, 'HAI-XWES': 250,
    'EWES-XXMUS': 170, 'EWES-XXHAI': 250, 'EWES-XXCAP': 250, 'EWES-XXSOU': 330, 'EWES-XXEAS': 410, 'EWES-XXJKI': 410, 'EWES-XXSYO': 500, 'EWES-XXMLO': 500,
    'EMAL-XXMUS': 170, 'EMAL-XXHAI': 170, 'EMAL-XXCAP': 250, 'EMAL-XXSOU': 250, 'EMAL-XXEAS': 330, 'EMAL-XXJKI': 410, 'EMAL-XXSYO': 500, 'EMAL-XXMLO': 500,
    'EMUS-XXHAI': 170, 'EMUS-XXCAP': 170, 'EMUS-XXSOU': 250, 'EMUS-XXEAS': 330, 'EMUS-XXJKI': 330, 'EMUS-XXSYO': 410, 'EMUS-XXMLO': 500,
    'EHAI-XXCAP': 170, 'EHAI-XXSOU': 170, 'EHAI-XXEAS': 250, 'EHAI-XXJKI': 330, 'EHAI-XXSYO': 410, 'EHAI-XXMLO': 410,
    'ECAP-XXSOU': 170, 'ECAP-XXEAS': 250, 'ECAP-XXJKI': 250, 'ECAP-XXSYO': 330, 'ECAP-XXMLO': 410,
    'ESOU-XXEAS': 170, 'ESOU-XXJKI': 250, 'ESOU-XXSYO': 330, 'ESOU-XXMLO': 330,
    'EEAS-XXSYO': 250, 'EEAS-XXMLO': 250
  };
  const MULT = { 3: 1, 4: 1.5, 5: 4, 6: 5 };
  const CLASS = { 3: 'Class 3', 4: 'Class 4', 5: 'Class 5', 6: 'Class 6' };
  const DISCOUNT = { cash: 1, mtc: 0.98, etc: 0.98 };

  const NAMES = {
    MLO: 'Mlolongo', SYO: 'Syokimau', SGR: 'SGR Terminus', JKI: 'JKIA', EAS: 'Eastern Bypass', SOU: 'Southern Bypass',
    CAP: 'Capital Centre', HAI: 'Haile Selassie', MUS: 'Museum Hill', WES: 'Westlands', MAL: 'The Mall'
  };
  const CHAIN = {
    east: ['MLO', 'SYO', 'SGR', 'JKI', 'EAS', 'SOU', 'CAP', 'HAI', 'MUS', 'WES'],
    west: ['WES', 'MAL', 'MUS', 'HAI', 'CAP', 'SOU', 'EAS', 'JKI', 'SYO', 'MLO']
  };
  const entryCode = (dir, st) => dir === 'east' ? st : 'E' + st;
  const exitCode = (dir, st) => dir === 'east' ? 'X' + st : 'XX' + st;

  const entryEl = document.getElementById('entry');
  const exitEl = document.getElementById('exit');
  let lastDir = null;

  function fillEntries(dir) {
    const keep = entryEl.value;
    const opts = CHAIN[dir].filter(st => Object.keys(FARES).some(k => k.startsWith(entryCode(dir, st) + '-')));
    entryEl.innerHTML = opts.map(st => '<option value="' + st + '">' + NAMES[st] + '</option>').join('');
    if (opts.includes(keep)) entryEl.value = keep;
  }
  function fillExits(dir) {
    const keep = exitEl.value;
    const e = entryCode(dir, entryEl.value);
    const opts = CHAIN[dir].filter(st => FARES[e + '-' + exitCode(dir, st)] !== undefined);
    exitEl.innerHTML = opts.map(st => '<option value="' + st + '">' + NAMES[st] + '</option>').join('');
    exitEl.value = opts.includes(keep) ? keep : opts[opts.length - 1];
  }

  function drawStations(dir, from, to) {
    const chain = CHAIN[dir];
    const a = chain.indexOf(from), b = chain.indexOf(to);
    html('stations', chain.map((st, i) => {
      const cls = [i === a || i === b ? 'on' : '', i >= a && i <= b ? 'in' : '', i === a ? 'from' : '', i === b ? 'to' : ''].join(' ').trim();
      return '<span' + (cls ? ' class="' + cls + '"' : '') + '>' + NAMES[st] + '</span>';
    }).join(''));
    const on = document.querySelector('#stations .on');
    if (on) document.getElementById('stations').scrollLeft = Math.max(0, on.offsetLeft - 20);
  }

  function calc() {
    const dir = radio('dir');
    if (dir !== lastDir) {
      fillEntries(dir);
      if (!lastDir) entryEl.value = dir === 'east' ? 'SYO' : 'WES';
      lastDir = dir;
    }
    fillExits(dir);
    const from = entryEl.value, to = exitEl.value;
    drawStations(dir, from, to);

    const fare = FARES[entryCode(dir, from) + '-' + exitCode(dir, to)];
    const days = Math.round(val('days') || 0);
    if (fare === undefined || days < 1) return showError('ex-error', true);
    showError('ex-error', false);

    const cls = radio('veh'), tripsPerDay = Number(radio('trip'));
    const perTrip = fare * MULT[cls];
    const trips = days * tripsPerDay;
    const total = perTrip * trips;

    set('x-label', 'Total toll · ' + trips + ' trip' + (trips === 1 ? '' : 's'));
    hero('x-total', total, 0);
    set('x-sub', NAMES[from] + ' → ' + NAMES[to] + ' · ' + CLASS[cls] + ' · ' + (tripsPerDay === 2 ? 'return' : 'one way') + ', ' + days + ' day' + (days === 1 ? '' : 's'));
    set('x-trip', kes(perTrip, 0));
    set('x-day', kes(perTrip * tripsPerDay, 0));
    ledger('x-proj', [
      ['A week (5 days)', kes(perTrip * 2 * 5, 0)],
      ['A month (22 working days)', kes(perTrip * 2 * 22, 0)],
      ['A year (240 working days)', kes(perTrip * 2 * 240, 0), { total: true }]
    ]);
    ledger('x-pay', [
      ['Cash', kes(total * DISCOUNT.cash)],
      ['Prepaid card (MTC)', kes(total * DISCOUNT.mtc), { sub: 'estimate' }],
      ['Electronic tag (ETC)', kes(total * DISCOUNT.etc), { sub: 'estimate' }]
    ]);
    peek('default', NAMES[from] + ' → ' + NAMES[to], kes(total, 0));
    share('default', [
      'Nairobi Expressway toll',
      NAMES[from] + ' → ' + NAMES[to] + ' (' + CLASS[cls] + ')',
      'Per trip: ' + kes(perTrip, 0),
      'Total for ' + trips + ' trip' + (trips === 1 ? '' : 's') + ': ' + kes(total, 0),
      'Daily return commute, per month (22 days): ' + kes(perTrip * 44, 0)
    ]);
  }

  // Changing entry should refresh exits before calculating; the form listener handles it.
  live('#form-ex', calc);
})();
