# hosting-true-cost

**What a hosting plan really costs once the intro deal ends.**

Hosting is sold on the intro price ("$2.99/mo") but billed for the whole term up front and then renewed at a much higher price. This small library (no dependencies, about 4 KB) works out the numbers buyers actually pay:

- **Pay at checkout**: intro price × intro term
- **Total for N years**: intro term + renewal months, plus an optional domain
- **Real average per month** over the time you are actually paying for
- **Renewal jump** in percent
- **Prepaid terms**: if the intro term is longer than the period you pick, the whole term is still paid, and the result says so

Made by [Hostloupe](https://hostloupe.com/), the hosting & domain price tracker. It is the same maths that powers the [hosting price calculator](https://hostloupe.com/tools/hosting-price-calculator) and [hosting budget planner](https://hostloupe.com/tools/hosting-budget-planner).

## Use it in code

```js
const T = require('hosting-true-cost');           // Node
// or <script src="src/true-cost.js"></script> → window.HostingTrueCost

const plan = { intro: 2.99, renewal: 10.99, term: 48 };     // US$/month, months
T.trueCost(plan, 3, { domain: { register: 9.99, renew: 15.99 }, freeDomain: true });
// → { checkout: 143.52, hosting: 143.52, domain: 31.98, total: 175.5,
//     averageMonthly: 3.66, renewalJump: 268, prepaid: true, coversMonths: 48, years: 3 }
```

| Function | Returns |
|---|---|
| `hostingCost(plan, months)` | `{ total, introMonths, renewalMonths, prepaid, coversMonths }` |
| `checkout(plan)` | intro × term |
| `renewalJump(plan)` | percent, e.g. `268` |
| `domainCost({register, renew}, years, freeFirstYear)` | domain total |
| `trueCost(plan, years, { domain, freeDomain })` | everything above in one object |
| `rank(plans, years, budget, sort)` | plans within an average monthly budget, sorted by `total`, `checkout` or `jump` |

## Embed the widget

Add a box to any page or blog post. It renders inside a shadow DOM, so it won't clash with your styles.

```html
<!-- your own numbers -->
<div class="hostloupe-cost" data-name="Example Premium" data-intro="2.99" data-renewal="10.99" data-term="48"></div>

<!-- or latest prices from the Hostloupe open dataset -->
<div class="hostloupe-cost" data-provider="hostinger" data-type="shared" data-plan="Premium"></div>

<script src="https://cdn.jsdelivr.net/gh/hostloupe/hosting-true-cost@1/widget/hostloupe-cost.js" defer></script>
```

Options: `data-years` (default 3), `data-name`, `data-checked` (date shown under the box). With `data-provider` + `data-plan` (+ optional `data-type`), the widget loads the newest row from [hosting-price-history](https://github.com/hostloupe/hosting-price-history) and links to that plan's price history.

## Develop

```
npm test        # node:test, no dependencies
npm run build   # rebuild widget/hostloupe-cost.js after editing src/ or widget/widget-src.js
```

## Licence

[MIT](LICENSE). Please keep the small "Prices by Hostloupe" line in the widget when you embed it.
