/*!
 * hosting-true-cost: what a hosting plan really costs once the intro deal ends.
 * MIT licence. By Hostloupe, the hosting & domain price tracker: https://hostloupe.com/
 *
 * Prices are US$ per month for hosting and US$ per year for domains.
 * Works as an ES module, in Node (require/import) and in the browser (window.HostingTrueCost).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HostingTrueCost = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const num = (v, name) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) throw new TypeError(name + ' must be a number >= 0');
    return n;
  };

  /**
   * Hosting cost over `months`.
   * plan: { intro, renewal, term } (US$/month, US$/month, intro term in months)
   * The intro price is billed up front for the whole intro term. If the intro term is longer
   * than `months`, you still pay the whole term at checkout, so that is the cost (prepaid: true).
   */
  function hostingCost(plan, months) {
    const intro = num(plan.intro, 'intro');
    const renewal = plan.renewal == null ? intro : num(plan.renewal, 'renewal');
    const term = Math.max(1, Math.round(num(plan.term == null ? 1 : plan.term, 'term')));
    const m = Math.max(0, Math.round(num(months, 'months')));
    if (term > m) return { total: round(intro * term), introMonths: term, renewalMonths: 0, prepaid: true, coversMonths: term };
    return { total: round(intro * term + renewal * (m - term)), introMonths: term, renewalMonths: m - term, prepaid: false, coversMonths: m };
  }

  /** What you pay at checkout: the intro price times the intro term. */
  function checkout(plan) {
    return round(num(plan.intro, 'intro') * Math.max(1, Math.round(num(plan.term == null ? 1 : plan.term, 'term'))));
  }

  /** Renewal jump in percent (e.g. 2.99 -> 10.99 = 268). */
  function renewalJump(plan) {
    const i = num(plan.intro, 'intro'), r = plan.renewal == null ? i : num(plan.renewal, 'renewal');
    return i > 0 ? Math.round((r / i - 1) * 100) : 0;
  }

  /**
   * Domain cost over `years`.
   * domain: { register, renew } (US$/year). freeFirstYear: the host includes year one.
   */
  function domainCost(domain, years, freeFirstYear) {
    const y = Math.max(0, Math.round(num(years, 'years')));
    if (!y) return 0;
    const reg = num(domain.register, 'register'), ren = domain.renew == null ? reg : num(domain.renew, 'renew');
    return round((freeFirstYear ? 0 : reg) + ren * (y - 1));
  }

  /**
   * Full picture for one plan over `years`.
   * opts: { domain: {register, renew}, freeDomain: bool }
   */
  function trueCost(plan, years, opts) {
    opts = opts || {};
    const months = Math.round(num(years, 'years') * 12);
    const host = hostingCost(plan, months);
    const dom = opts.domain ? domainCost(opts.domain, years, !!opts.freeDomain) : 0;
    const total = round(host.total + dom);
    return {
      years: Number(years), checkout: checkout(plan), hosting: host.total, domain: dom, total,
      averageMonthly: round(total / Math.max(months, host.coversMonths, 1)),
      renewalJump: renewalJump(plan), prepaid: host.prepaid, coversMonths: host.coversMonths
    };
  }

  /**
   * Rank plans for a budget. plans: [{ name, intro, renewal, term, domain?, freeDomain? }]
   * budget: max average US$/month (optional). sort: 'total' | 'checkout' | 'jump'.
   */
  function rank(plans, years, budget, sort) {
    const rows = plans.map(p => Object.assign({ plan: p }, trueCost(p, years, { domain: p.domain, freeDomain: p.freeDomain })))
      .filter(r => !(budget > 0) || r.averageMonthly <= budget);
    const key = sort === 'checkout' ? 'checkout' : sort === 'jump' ? 'renewalJump' : 'total';
    return rows.sort((a, b) => a[key] - b[key]);
  }

  function round(v) { return Math.round(v * 100) / 100; }

  return { hostingCost, checkout, renewalJump, domainCost, trueCost, rank, version: '1.0.0' };
});

/*!
 * Hostloupe true-cost widget. MIT licence. https://github.com/hostloupe/hosting-true-cost
 *
 * <div class="hostloupe-cost" data-intro="2.99" data-renewal="10.99" data-term="48" data-name="Example Premium"></div>
 * <div class="hostloupe-cost" data-provider="hostinger" data-plan="Premium" data-type="shared"></div>  (latest prices from the open dataset)
 * <script src="https://cdn.jsdelivr.net/gh/hostloupe/hosting-true-cost@1/widget/hostloupe-cost.js" defer></script>
 */
(function () {
  'use strict';
  const T = window.HostingTrueCost;
  const DATA = 'https://cdn.jsdelivr.net/gh/hostloupe/hosting-price-history@main/data/prices.json';
  const SITE = 'https://hostloupe.com/';
  let dataP = null;
  const money = v => '$' + (v >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CSS = ':host{all:initial;display:block;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a}'
    + '.w{border:1px solid #cbd5e1;border-radius:10px;padding:14px 16px;max-width:420px;background:#fff}'
    + '.h{font-size:15px;font-weight:700;margin:0 0 8px}label{font-size:13px;color:#475569}select{margin-left:6px;font:inherit;padding:2px 4px}'
    + 'dl{display:grid;grid-template-columns:1fr auto;gap:4px 12px;margin:10px 0}dt{color:#475569}dd{margin:0;text-align:right;font-variant-numeric:tabular-nums}'
    + '.t{font-weight:700}.up{color:#b91c1c;font-size:12px}.f{font-size:12px;color:#64748b;margin-top:6px}a{color:#0369a1}';

  function latest(rows, el) {
    const p = (el.dataset.provider || '').toLowerCase(), n = (el.dataset.plan || '').toLowerCase(), t = (el.dataset.type || '').toLowerCase();
    const m = rows.filter(r => r.provider === p && r.plan.toLowerCase() === n && (!t || r.type === t) && r.intro_usd_month != null);
    return m.sort((a, b) => a.date < b.date ? 1 : -1)[0] || null;
  }

  function render(el, plan) {
    const root = el.shadowRoot || el.attachShadow({ mode: 'open' });
    const years = +(el.dataset.years || 3);
    const opts = [1, 2, 3, 5].map(y => '<option value="' + y + '"' + (y === years ? ' selected' : '') + '>' + y + ' year' + (y > 1 ? 's' : '') + '</option>').join('');
    root.innerHTML = '<style>' + CSS + '</style><div class="w"><p class="h">' + esc(plan.name) + ': true cost</p><label>Keep it for<select>' + opts + '</select></label><dl></dl><div class="f"></div></div>';
    const sel = root.querySelector('select'), dl = root.querySelector('dl'), f = root.querySelector('.f');
    const draw = () => {
      const r = T.trueCost(plan, +sel.value);
      dl.innerHTML = '<dt>Intro price</dt><dd>' + money(plan.intro) + '/mo for ' + plan.term + ' mo</dd>'
        + '<dt>Renews at</dt><dd>' + money(plan.renewal) + '/mo' + (r.renewalJump > 0 ? ' <span class="up">+' + r.renewalJump + '%</span>' : '') + '</dd>'
        + '<dt>Pay at checkout</dt><dd>' + money(r.checkout) + '</dd>'
        + '<dt class="t">Total for ' + sel.value + ' yr</dt><dd class="t">' + money(r.total) + (r.prepaid ? '<br><small>covers ' + r.coversMonths + ' mo</small>' : '') + '</dd>'
        + '<dt>Real average</dt><dd>' + money(r.averageMonthly) + '/mo</dd>';
    };
    sel.onchange = draw; draw();
    f.innerHTML = (plan.checked ? 'Price checked ' + esc(plan.checked) + '. ' : '') + 'Prices by <a href="' + esc(plan.url || SITE) + '" target="_blank" rel="noopener">Hostloupe</a>';
  }

  function init(el) {
    if (el.dataset.hlDone) return; el.dataset.hlDone = '1';
    if (el.dataset.provider && el.dataset.plan) {
      dataP = dataP || fetch(DATA).then(r => r.json()).then(j => j.rows || []);
      dataP.then(rows => {
        const r = latest(rows, el);
        if (!r) { el.textContent = 'Price not found.'; return; }
        render(el, { name: el.dataset.name || (r.provider_name + ' ' + r.plan), intro: r.intro_usd_month, renewal: r.renewal_usd_month ?? r.intro_usd_month, term: r.intro_term_months || +(el.dataset.term || 12), checked: r.date, url: r.history_url });
      }).catch(() => { el.textContent = 'Prices could not be loaded.'; });
      return;
    }
    const intro = parseFloat(el.dataset.intro);
    if (!(intro >= 0)) return;
    render(el, { name: el.dataset.name || 'This plan', intro, renewal: el.dataset.renewal ? parseFloat(el.dataset.renewal) : intro, term: +(el.dataset.term || 12), checked: el.dataset.checked || '' });
  }

  const run = () => document.querySelectorAll('.hostloupe-cost').forEach(init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
