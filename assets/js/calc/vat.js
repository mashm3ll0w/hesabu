/* VAT: add/remove, withholding, payable. */
(function () {
  'use strict';
  const { kes, val, radio, set, html, hero, ledger, showError, live, share, peek } = H;

  const addVAT = (amount, rate) => amount * rate / 100;
  const reverseVAT = (total, rate) => total - total * 100 / (100 + rate);
  const r = n => (Math.round(n * 100) / 100).toString();

  /** VAT for a month is due on the 20th of the next month. */
  function nextDeadline() {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), 20);
    if (now.getDate() > 20) d.setMonth(d.getMonth() + 1);
    return d.toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function calcBasic() {
    const amount = val('b-amount'), rate = val('b-rate'), mode = radio('b-mode');
    if (amount === null || amount < 0 || rate === null || rate < 0) return showError('basic-error', true);
    showError('basic-error', false);
    let ex, vat, total;
    if (mode === 'add') { ex = amount; vat = addVAT(ex, rate); total = ex + vat; }
    else { total = amount; vat = reverseVAT(total, rate); ex = total - vat; }

    if (mode === 'add') {
      set('b-label', 'Price including ' + r(rate) + '% VAT');
      hero('b-hero', total);
      set('b-sub', 'VAT added: ' + kes(vat));
      set('b-formula', 'VAT   = ' + kes(ex) + ' × ' + r(rate) + '% = ' + kes(vat) + '\nTotal = ' + kes(ex) + ' + ' + kes(vat) + ' = ' + kes(total));
    } else {
      set('b-label', 'Price before VAT');
      hero('b-hero', ex);
      set('b-sub', 'VAT inside the price: ' + kes(vat));
      set('b-formula', 'VAT   = ' + kes(total) + ' × ' + r(rate) + ' ÷ ' + r(100 + rate) + ' = ' + kes(vat) + '\nPrice = ' + kes(total) + ' − ' + kes(vat) + ' = ' + kes(ex));
    }
    ledger('b-ledger', [
      ['Price before VAT', kes(ex)],
      ['VAT at ' + r(rate) + '%', kes(vat)],
      ['Price including VAT', kes(total), { total: true }]
    ]);
    const main = mode === 'add' ? total : ex;
    peek('basic', mode === 'add' ? 'Including VAT' : 'Before VAT', kes(main));
    share('basic', [
      mode === 'add' ? 'Adding ' + r(rate) + '% VAT' : 'Removing ' + r(rate) + '% VAT',
      'Before VAT: ' + kes(ex),
      'VAT: ' + kes(vat),
      'Including VAT: ' + kes(total)
    ]);
  }

  function calcWithholding() {
    const amount = val('wh-amount'), vatRate = val('wh-vat'), whRate = val('wh-rate'), basis = radio('wh-basis');
    if (amount === null || amount < 0 || vatRate === null || vatRate < 0 || whRate === null || whRate < 0) return showError('wh-error', true);
    showError('wh-error', false);
    let net, vat, gross;
    if (basis === 'exclusive') { net = amount; vat = addVAT(net, vatRate); gross = net + vat; }
    else { gross = amount; vat = reverseVAT(gross, vatRate); net = gross - vat; }
    const withheld = net * whRate / 100;
    const receive = gross - withheld;

    hero('wh-hero', receive);
    set('wh-sub', kes(withheld) + ' is withheld and paid to KRA on your behalf.');
    ledger('wh-ledger', [
      ['Invoice before VAT', kes(net)],
      ['VAT at ' + r(vatRate) + '%', kes(vat)],
      ['Invoice total', kes(gross), { total: true }],
      ['Withholding VAT', '−' + kes(withheld), { minus: true, sub: r(whRate) + '% of ' + kes(net, 0) }],
      ['You receive', kes(receive), { total: true }],
      ['VAT you still remit yourself', kes(vat - withheld), { sub: 'VAT charged minus the amount withheld' }]
    ]);
    peek('withholding', "You'll receive", kes(receive));
    share('withholding', [
      'Withholding VAT',
      'Invoice before VAT: ' + kes(net),
      'VAT (' + r(vatRate) + '%): ' + kes(vat),
      'Invoice total: ' + kes(gross),
      'Withheld (' + r(whRate) + '%): ' + kes(withheld),
      'You receive: ' + kes(receive)
    ]);
  }

  function calcPayable() {
    const sales = val('pay-sales'), purch = val('pay-purch'), rate = val('pay-rate');
    if (sales === null || sales < 0 || purch === null || purch < 0 || rate === null || rate < 0) return showError('pay-error', true);
    showError('pay-error', false);
    const sIncl = radio('sales-opt') === 'incl', pIncl = radio('purch-opt') === 'incl';
    const out = sIncl ? reverseVAT(sales, rate) : addVAT(sales, rate);
    const inp = pIncl ? reverseVAT(purch, rate) : addVAT(purch, rate);
    const salesEx = sIncl ? sales - out : sales;
    const purchEx = pIncl ? purch - inp : purch;
    const netVAT = out - inp;

    let label, sub, status, note;
    if (netVAT > 0.005) {
      label = 'VAT payable to KRA'; status = 'pay';
      sub = '<span class="pill pay">Payable</span>';
      note = 'File and pay through iTax by this date to avoid penalties and interest.';
    } else if (netVAT < -0.005) {
      label = 'VAT credit'; status = 'credit';
      sub = '<span class="pill credit">Credit position</span>';
      note = 'Nothing to pay. Carry the credit forward or apply for a refund. You must still file your return.';
    } else {
      label = 'Nil VAT'; status = 'nil';
      sub = '<span class="pill nil">Nothing due</span>';
      note = 'Nothing to pay, but you must still file a nil return.';
    }
    set('pay-label', label);
    hero('pay-hero', Math.abs(netVAT));
    html('pay-sub', sub);
    ledger('pay-ledger', [
      ['Sales before VAT', kes(salesEx)],
      ['Output VAT (charged on sales)', kes(out)],
      ['Purchases before VAT', kes(purchEx)],
      ['Input VAT (paid on purchases)', '−' + kes(inp), { minus: true }],
      [status === 'credit' ? 'Credit to carry forward' : 'VAT payable', kes(Math.abs(netVAT)), { total: true }],
      ['If every month is like this', kes(netVAT * 12), { sub: 'Yearly estimate (×12)' }]
    ]);
    set('pay-due', nextDeadline());
    set('pay-note', note);
    peek('payable', label, kes(Math.abs(netVAT)));
    share('payable', [
      'VAT payable estimate',
      'Output VAT: ' + kes(out),
      'Input VAT: ' + kes(inp),
      label + ': ' + kes(Math.abs(netVAT)),
      'Due by: ' + nextDeadline()
    ]);
  }

  live('#form-basic', calcBasic);
  live('#form-withholding', calcWithholding);
  live('#form-payable', calcPayable);
})();
