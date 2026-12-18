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
