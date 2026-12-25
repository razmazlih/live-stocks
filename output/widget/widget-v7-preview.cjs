const fs = require('node:fs');
const path = require('node:path');
const { widget } = require('./widget-preview-data.cjs');
const { render, css, fitScript } = require('./widget-preview-render.cjs');

const families = {
  small: ['קטן', 155, 155],
  medium: ['בינוני', 329, 155],
  large: ['גדול', 329, 329],
  extraLarge: ['גדול במיוחד', 715, 345],
};
const scenarios = {
  below: 'מתחת ליעד', above: 'מעל היעד', loss: 'יום של ירידות',
  usd: 'דולר · רווח נטו', missing: 'היסטוריה חלקית', stale: 'נתונים שמורים',
  offline: 'אין חיבור', reconnect: 'נדרש חיבור לחשבון',
};

async function main() {
  const baseline = process.env.WIDGET_PREVIEW_BASELINE;
  const scripts = baseline ? { before: fs.readFileSync(baseline, 'utf8'), after: undefined } : { after: undefined };
  const cases = {};
  for (const [version, script] of Object.entries(scripts)) {
    for (const family of Object.keys(families)) for (const dark of [true, false]) {
      for (const scenario of Object.keys(scenarios)) {
        const key = [version, family, dark ? 'dark' : 'light', scenario].join('-');
        cases[key] = render(await widget(family, dark, scenario, script));
      }
    }
  }
  const page = fs.readFileSync(path.join(__dirname, 'widget-preview.template.html'), 'utf8')
    .replace('/* WIDGET_CSS */', () => css)
    .replace('/* WIDGET_FIT */', () => fitScript)
    .replace('/* WIDGET_DATA */', () => 'const catalogue = ' + JSON.stringify({ cases, families, scenarios, compare: !!baseline }).replace(/</g, '\\u003c') + ';');
  const output = process.env.WIDGET_PREVIEW_OUTPUT || path.join(__dirname, 'preview.html');
  fs.writeFileSync(output, page);
  console.log('Saved', Object.keys(cases).length, 'offline preview cases to', output);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
