/* ==========================================================================
   Hesabu core: shared helpers, header/footer, tabs, inputs, share, peek bar.
   Every calculator page loads this first, then its own file in js/calc/.
   ========================================================================== */
(function () {
  'use strict';

  const LOCALE = 'en-KE';
  const SITE = 'Hesabu';

  /* ---------- Calculator registry (drives menu, footer and home page) ---------- */
  const CALCS = [
    {
      group: 'Savings & money',
      blurb: 'Saving, sending and borrowing',
      items: [
        { href: '52-week-savings-calculator.html', name: '52-week savings challenge', desc: 'Your week-by-week plan, plus exactly what to set aside each month if you are paid monthly.', icon: 'jar', tags: 'save savings challenge ziidi monthly', featured: 'Most popular', example: ['KES 100 a week', 'KES 137,800 in a year', 'or KES 11,483 a month on a salary'] },
        { href: 'mpesa-calculator.html', name: 'M-PESA charges', desc: 'Sending, agent withdrawal and ATM fees for any amount.', icon: 'phone', tags: 'mpesa safaricom send withdraw fees tariff' },
        { href: 'mshwari-calculator.html', name: 'Mobile loans', desc: 'M-Shwari, KCB M-PESA, Timiza and Tala costs, side by side.', icon: 'coins', tags: 'mshwari kcb timiza tala loan' },
        { href: 'car-loan-calculator.html', name: 'Car loan', desc: 'Monthly repayments, a full schedule and how much car you can afford.', icon: 'car', tags: 'auto vehicle asset finance' }
      ]
    },
    {
      group: 'Pay & tax',
      blurb: 'Payslip deductions and tax',
      items: [
        { href: 'paye-calculator.html', name: 'PAYE & net salary', desc: 'Take-home pay after PAYE, NSSF, SHIF and the Housing Levy.', icon: 'payslip', tags: 'salary tax payslip net gross kra' },
        { href: 'nssf-calculator.html', name: 'NSSF', desc: 'Tier I and Tier II pension contributions for you and your employer.', icon: 'shield', tags: 'pension tier' },
        { href: 'shif-calculator.html', name: 'SHIF', desc: 'Your 2.75% Social Health Insurance contribution, with the KES 300 floor.', icon: 'health', tags: 'sha nhif health insurance' },
        { href: 'vat-calculator.html', name: 'VAT', desc: 'Add or strip 16% VAT, withholding VAT and VAT payable to KRA.', icon: 'receipt', tags: 'kra tax invoice withholding' }
      ]
    },
    {
      group: 'Power & roads',
      blurb: 'Electricity and tolls',
      items: [
        { href: 'kenya-power-tokens-calculator.html', name: 'KPLC tokens', desc: 'How many units your money buys, and what any number of units costs.', icon: 'bolt', tags: 'kplc prepaid units electricity token' },
        { href: 'kenya-power-bill-calculator.html', name: 'KPLC postpaid bill', desc: 'Estimate your monthly bill with every levy and VAT itemised.', icon: 'plug', tags: 'kplc postpaid bill electricity' },
        { href: 'nairobiexpressway-calculator.html', name: 'Nairobi Expressway tolls', desc: 'Toll for any entry and exit, plus monthly commuting cost.', icon: 'road', tags: 'toll expressway nairobi commute' }
      ]
    }
  ];

  const ICONS = {
    payslip: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
    health: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M12 9v5M9.5 11.5h5"/>',
    receipt: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/><path d="M15.5 15.5l2 2"/>',
    jar: '<path d="M8 3h8M7 6h10"/><path d="M7 6c-1.5 1.5-2 3-2 5v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7c0-2-.5-3.5-2-5"/><path d="M12 11v6M10 13h3a1 1 0 0 1 0 2h-2a1 1 0 0 0 0 2h3"/>',
    phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/><path d="M9 9h6l-2-2M15 12H9l2 2"/>',
    coins: '<ellipse cx="9" cy="7" rx="5" ry="2.5"/><path d="M4 7v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V7"/><path d="M10 15.4c.6 1.2 2.6 2.1 5 2.1 2.8 0 5-1.1 5-2.5v-4c0-1.2-1.6-2.2-3.8-2.4"/><path d="M4 11v4c0 1.4 2.2 2.5 5 2.5"/>',
    car: '<path d="M5 16V12l2-5h10l2 5v4"/><path d="M3 16h18v2H3z"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="16.5" cy="18.5" r="1.5"/><path d="M5 12h14"/>',
    bolt: '<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>',
    plug: '<path d="M9 2v5M15 2v5"/><path d="M6 7h12v4a6 6 0 0 1-12 0z"/><path d="M12 17v5"/>',
    road: '<path d="M8 3L4 21M16 3l4 18"/><path d="M12 4v3M12 10v3M12 16v3"/>',
    arrow: '<path d="M7 17L17 7M9 7h8v8"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/><path d="M9.2 8.6c.2-.5.6-.5.9-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c.6 1.1 1.5 2 2.6 2.6l.6-.5c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .7-.5.9-.6.3-1.7.5-3.4-.4a9 9 0 0 1-3.6-3.6c-.9-1.7-.7-2.8-.4-3.4z"/>'
  };

  function icon(name, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra ? ' class="' + extra + '"' : '') + '>' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------- Formatting ---------- */
  function money(n, dp) {
    dp = dp === undefined ? 2 : dp;
    const v = Number.isFinite(n) ? n : 0;
    return v.toLocaleString(LOCALE, { minimumFractionDigits: dp, maximumFractionDigits: dp });
  }
  function kes(n, dp) { return 'KES ' + money(n, dp); }
  function pct(n, dp) { return (Number.isFinite(n) ? n : 0).toFixed(dp === undefined ? 1 : dp) + '%'; }
  function num(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).replace(/[,\s]/g, '').trim();
    if (s === '') return null;
    const n = parseFloat(s);
    return Number.isNaN(n) ? null : n;
  }
  function commas(value) {
    const s = String(value).replace(/,/g, '').trim();
    if (s === '' || Number.isNaN(Number(s))) return s;
    const [i, d] = s.split('.');
    const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return d !== undefined ? int + '.' + d : int;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- DOM helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  function set(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }
  function html(id, markup) { const el = document.getElementById(id); if (el) el.innerHTML = markup; }
  function val(id) { const el = document.getElementById(id); return el ? num(el.value) : null; }
  function radio(name) { const el = document.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : null; }

  /** Big hero number with a small "KES" prefix. */
  function hero(id, amount, dp) {
    html(id, '<span class="cur">KES</span>' + money(amount, dp));
  }

  /** Receipt rows. rows: [label, value, opts] where opts may be {minus, total, sub}. */
  function ledger(id, rows) {
    html(id, rows.filter(Boolean).map(r => {
      const o = r[2] || {};
      const cls = [o.minus ? 'minus' : '', o.total ? 'total' : ''].join(' ').trim();
      return '<li' + (cls ? ' class="' + cls + '"' : '') + '><span class="l">' + esc(r[0]) +
        (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span><span class="v">' + esc(r[1]) + '</span></li>';
    }).join(''));
  }

  function showError(id, show, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    if (msg) el.textContent = msg;
    el.dataset.show = show ? 'true' : 'false';
  }

  /* ---------- Money inputs: commas on blur, raw on focus ---------- */
  function initMoneyInputs() {
    $$('input[data-money]').forEach(input => {
      input.setAttribute('inputmode', 'decimal');
      input.setAttribute('autocomplete', 'off');
      if (input.value) input.value = commas(input.value);
      input.addEventListener('focus', () => { input.value = input.value.replace(/,/g, ''); });
      input.addEventListener('blur', () => { if (input.value) input.value = commas(input.value); });
    });
  }

  /* ---------- Chips: <button class="chip" data-fill="inputId" data-value="500"> ---------- */
  function initChips() {
    document.addEventListener('click', e => {
      const chip = e.target.closest('.chip[data-fill]');
      if (!chip) return;
      const input = document.getElementById(chip.dataset.fill);
      if (!input) return;
      input.value = input.hasAttribute('data-money') ? commas(chip.dataset.value) : chip.dataset.value;
      $$('.chip[data-fill="' + chip.dataset.fill + '"]').forEach(c => c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'));
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // typing clears chip highlight
    document.addEventListener('input', e => {
      if (!e.isTrusted || !e.target.id) return;
      $$('.chip[data-fill="' + e.target.id + '"]').forEach(c => c.setAttribute('aria-pressed', 'false'));
    });
  }

  /* ---------- Tabs ---------- */
  const tabListeners = [];
  let activeTab = null;
  function activate(name, fromHash) {
    const btn = $('.tab[data-tab="' + name + '"]');
    if (!btn) return false;
    activeTab = name;
    $$('.tab').forEach(b => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
    $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== name; });
    $$('[data-result]').forEach(p => { p.hidden = p.dataset.result !== name; });
    if (!fromHash && history.replaceState) history.replaceState(null, '', '#' + name);
    tabListeners.forEach(fn => fn(name));
    refreshShare();
    refreshPeek();
    return true;
  }
  function initTabs() {
    const tabs = $$('.tab');
    if (!tabs.length) return;
    tabs.forEach(b => {
      b.setAttribute('role', 'tab');
      b.type = 'button';
      b.addEventListener('click', () => activate(b.dataset.tab));
    });
    const fromHash = location.hash.replace('#', '');
    if (!(fromHash && activate(fromHash, true))) activate(tabs[0].dataset.tab, true);
  }
  function onTab(fn) { tabListeners.push(fn); }
  function tab() { return activeTab; }

  /* ---------- Live calculation ---------- */
  /** Run fn whenever anything in the form changes; also on load. */
  function live(formSel, fn) {
    const form = typeof formSel === 'string' ? $(formSel) : formSel;
    if (!form) return;
    let t;
    const run = () => { clearTimeout(t); t = setTimeout(fn, 60); };
    form.addEventListener('input', run);
    form.addEventListener('change', run);
    form.addEventListener('submit', e => { e.preventDefault(); fn(); const r = $('.results'); if (r && window.innerWidth < 900) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    fn();
  }

  /* ---------- Share (WhatsApp + copy) ---------- */
  const shareTexts = {};
  function share(key, lines) {
    shareTexts[key || 'default'] = Array.isArray(lines) ? lines.join('\n') : lines;
    refreshShare();
  }
  function currentShareText() {
    return shareTexts[activeTab] || shareTexts.default || '';
  }
  function refreshShare() {
    const text = currentShareText();
    const footer = '\n\n' + SITE + ' · ' + location.href.split('#')[0];
    $$('[data-share="wa"]').forEach(a => {
      a.href = text ? 'https://wa.me/?text=' + encodeURIComponent(text + footer) : '#';
      a.setAttribute('aria-disabled', text ? 'false' : 'true');
    });
    $$('[data-share="copy"]').forEach(b => b.setAttribute('aria-disabled', text ? 'false' : 'true'));
  }
  function initShare() {
    $$('.share').forEach(bar => {
      bar.innerHTML =
        '<a class="btn wa" data-share="wa" target="_blank" rel="noopener" href="#">' + icon('whatsapp') + 'WhatsApp</a>' +
        '<button class="btn" type="button" data-share="copy">' + icon('copy') + '<span>Copy text</span></button>';
    });
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-share="copy"]');
      if (!b) return;
      const text = currentShareText();
      if (!text) return;
      const label = b.querySelector('span');
      const done = () => { label.textContent = 'Copied'; setTimeout(() => { label.textContent = 'Copy text'; }, 1800); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
      } else fallbackCopy(text, done);
    });
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (_) { /* ignore */ }
    ta.remove();
  }

  /* ---------- Mobile peek bar ---------- */
  const peekData = {};
  let peekEl = null, resultsVisible = true, resultsBelow = false;
  function peek(key, label, value) {
    peekData[key || 'default'] = { label, value };
    refreshPeek();
  }
  function refreshPeek() {
    if (!peekEl) return;
    const d = peekData[activeTab] || peekData.default;
    if (d) {
      peekEl.querySelector('.peek-label').textContent = d.label;
      peekEl.querySelector('.peek-value').textContent = d.value;
    }
    peekEl.dataset.show = (d && !resultsVisible && resultsBelow) ? 'true' : 'false';
  }
  function initPeek() {
    const results = $('.results');
    if (!results || !('IntersectionObserver' in window)) return;
    peekEl = document.createElement('button');
    peekEl.type = 'button';
    peekEl.className = 'peek';
    peekEl.setAttribute('aria-label', 'Jump to results');
    peekEl.innerHTML = '<span><span class="peek-label"></span><span class="peek-value"></span></span><span class="peek-go">See breakdown ↓</span>';
    peekEl.addEventListener('click', () => results.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    document.body.appendChild(peekEl);
    new IntersectionObserver(entries => {
      entries.forEach(en => {
        resultsVisible = en.isIntersecting;
        resultsBelow = en.boundingClientRect.top > 0;
      });
      refreshPeek();
    }, { threshold: 0.08 }).observe(results);
  }

  /* ---------- Dates ---------- */
  function today() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function dueDate(dateStr, days) {
    if (!dateStr) return { label: '—', countdown: '' };
    const d = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return { label: '—', countdown: '' };
    d.setDate(d.getDate() + days);
    const label = d.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const diff = Math.round((d - now) / 86400000);
    const countdown = diff > 1 ? 'in ' + diff + ' days' : diff === 1 ? 'tomorrow' : diff === 0 ? 'due today' : Math.abs(diff) + ' days overdue';
    return { label, countdown };
  }
  function daysInYear(y) {
    y = y || new Date().getFullYear();
    return ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 366 : 365;
  }

  /* ---------- Header, menu, footer ---------- */
  function page() { return location.pathname.split('/').pop() || 'index.html'; }

  function renderChrome() {
    const current = page();
    const header = $('#site-header');
    if (header) {
      header.className = 'site-header';
      header.innerHTML =
        '<div class="wrap">' +
        '<a class="brand" href="./"><span class="brand-mark">H</span><span class="brand-name">Hesabu<small>Kenya calculators</small></span></a>' +
        '<button class="nav-btn" type="button" aria-haspopup="dialog" aria-controls="menu">' + icon('menu') + 'Calculators</button>' +
        '</div>';
    }

    const menu = document.createElement('div');
    menu.className = 'menu'; menu.id = 'menu';
    menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-modal', 'true'); menu.setAttribute('aria-label', 'All calculators');
    menu.innerHTML =
      '<div class="menu-backdrop" data-close></div><div class="menu-panel">' +
      '<div class="menu-head"><h2>All calculators</h2><button class="menu-close" type="button" data-close aria-label="Close">×</button></div>' +
      CALCS.map(g => '<div class="menu-group"><h3>' + esc(g.group) + '</h3>' +
        g.items.map(i => '<a href="' + i.href + '"' + (i.href === current ? ' aria-current="page"' : '') + '>' + esc(i.name) + '<span>→</span></a>').join('') +
        '</div>').join('') +
      '</div>';
    document.body.appendChild(menu);

    let lastFocus = null;
    const open = () => { lastFocus = document.activeElement; menu.dataset.open = 'true'; document.body.style.overflow = 'hidden'; menu.querySelector('.menu-close').focus(); };
    const close = () => { menu.dataset.open = 'false'; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); };
    $$('.nav-btn').forEach(b => b.addEventListener('click', open));
    menu.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.dataset.open === 'true') close(); });

    const footer = $('#site-footer');
    if (footer) {
      footer.className = 'site-footer';
      footer.innerHTML =
        '<div class="wrap"><div>' +
        '<a class="brand" href="./"><span class="brand-mark">H</span><span class="brand-name">Hesabu</span></a>' +
        '<p style="margin-top:12px">Free calculators for everyday money in Kenya. Results are estimates for planning. Confirm final figures with KRA, NSSF, SHA, KPLC, Safaricom or your lender.</p>' +
        '<p>Everything runs in your browser. Nothing you type is sent anywhere.</p>' +
        '</div><nav class="footer-links" aria-label="Calculators">' +
        CALCS.flatMap(g => g.items).map(i => '<a href="' + i.href + '">' + esc(i.name) + '</a>').join('') +
        '</nav></div>';
    }
  }

  /* ---------- Home page ---------- */
  function renderHome() {
    const root = $('#calc-list');
    if (!root) return;
    root.innerHTML = CALCS.map(g =>
      '<section class="group" data-group><div class="group-head"><h2>' + esc(g.group) + '</h2><span>' + esc(g.blurb) + '</span></div><div class="cards" style="--n:' + g.items.filter(i => !i.example).length + '">' +
      g.items.map(i =>
        '<a class="card' + (i.example ? ' card-feature' : '') + '" href="' + i.href + '" data-search="' + esc((i.name + ' ' + i.desc + ' ' + (i.tags || '')).toLowerCase()) + '">' +
        '<div class="card-top"><span class="card-icon">' + icon(i.icon) + '</span>' + icon('arrow', 'card-arrow') + '</div>' +
        (i.featured ? '<span class="featured">' + esc(i.featured) + '</span>' : '') +
        '<h3>' + esc(i.name) + '</h3><p>' + esc(i.desc) + '</p>' +
        (i.example ? '<div class="feature-eg"><span>' + esc(i.example[0]) + '</span><span class="eq">→</span><strong>' + esc(i.example[1]) + '</strong><span class="alt">' + esc(i.example[2]) + '</span></div><span class="feature-cta">Plan my savings →</span>' : '') +
        '</a>'
      ).join('') + '</div></section>'
    ).join('') + '<p class="no-results" hidden>No calculator matches that. Try “salary”, “tokens” or “loan”.</p>';

    const q = $('#search');
    if (q) {
      const s = $('.search');
      if (s) s.querySelector('.input').insertAdjacentHTML('afterbegin', icon('search'));
      q.addEventListener('input', () => {
        const term = q.value.trim().toLowerCase();
        let any = false;
        $$('[data-group]').forEach(g => {
          let n = 0;
          $$('.card', g).forEach(c => { const hit = !term || c.dataset.search.includes(term); c.hidden = !hit; if (hit) n++; });
          g.hidden = n === 0; if (n) any = true;
        });
        $('.no-results').hidden = any;
      });
    }
  }

  /* ---------- Boot ---------- */
  function boot() {
    renderChrome();
    renderHome();
    initMoneyInputs();
    initChips();
    initShare();
    initPeek();
    initTabs();
  }

  window.H = {
    CALCS, icon, money, kes, pct, num, commas, esc,
    $, $$, set, html, val, radio, hero, ledger, showError,
    live, onTab, tab, activate, share, peek, today, dueDate, daysInYear,
    ready: fn => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn())
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
