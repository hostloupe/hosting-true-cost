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
