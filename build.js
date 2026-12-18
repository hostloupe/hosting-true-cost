// Builds widget/hostloupe-cost.js = src/true-cost.js + widget/widget-src.js (no dependencies).
const fs = require('fs'), path = require('path');
const out = fs.readFileSync(path.join(__dirname, 'src/true-cost.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'widget/widget-src.js'), 'utf8');
fs.writeFileSync(path.join(__dirname, 'widget/hostloupe-cost.js'), out);
console.log('widget/hostloupe-cost.js', out.length, 'bytes');
