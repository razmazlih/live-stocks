// Run the distributed script through the same offline host as the regression tests.
// Only the drawing primitives are replaced here. All text and layout come from Scriptable calls.
const { run } = require('./widget-v7-test.cjs');

class Element {
  constructor(type = 'stack') {
    this.type = type;
    this.children = [];
    this.dir = 'row';
  }
  append(type, values) {
    const node = Object.assign(new Element(type), values);
    this.children.push(node);
    return node;
  }
  addStack() { return this.append('stack'); }
  addText(text) { return this.append('text', { text }); }
  addImage(image) { return this.append('image', { image }); }
  addSpacer(length) { return this.append('spacer', { length }); }
  layoutVertically() { this.dir = 'column'; }
  layoutHorizontally() { this.dir = 'row'; }
  centerAlignContent() { this.align = 'center'; }
  topAlignContent() { this.align = 'flex-start'; }
  setPadding(...pad) { this.pad = pad; }
  rightAlignText() { this.textAlign = 'right'; }
}

class ListWidget extends Element {
  constructor() { super('widget'); this.layoutVertically(); }
}

class Size { constructor(width, height) { Object.assign(this, { width, height }); } }
class Point { constructor(x, y) { Object.assign(this, { x, y }); } }
class Rect { constructor(x, y, w, h) { Object.assign(this, { x, y, w, h }); } }
class Path {
  constructor() { this.points = []; }
  move(p) { this.points = [p]; }
  addLine(p) { this.points.push(p); }
}

// Replay the concentration ring's actual drawing commands, including the partial arc.
class DrawContext {
  constructor() { this.shapes = []; }
  setStrokeColor(c) { this.stroke = `stroke="#${c.hex}" stroke-opacity="${c.alpha}"`; }
  setFillColor(c) { this.fill = `fill="#${c.hex}" fill-opacity="${c.alpha}"`; }
  setLineWidth(width) { this.width = width; }
  ellipse({ x, y, w, h }, attributes) {
    this.shapes.push(`<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" ${attributes}/>`);
  }
  strokeEllipse(rect) { this.ellipse(rect, this.stroke); }
  fillEllipse(rect) { this.ellipse(rect, this.fill); }
  addPath(path) { this.points = path.points; }
  strokePath() {
    const points = this.points.map(({x, y}) => x.toFixed(2) + ',' + y.toFixed(2)).join(' ');
    this.shapes.push(`<polyline points="${points}" ${this.stroke}/>`);
  }
  getImage() {
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.size.width} ${this.size.height}" fill="none" stroke-width="${this.width}">${this.shapes.join('')}</svg>` };
  }
}

function visuals(dark) {
  class Color {
    constructor(hex, alpha = 1) { Object.assign(this, { hex, alpha }); }
    static dynamic(lightColor, darkColor) { return dark ? darkColor : lightColor; }
  }
  const Font = new Proxy({}, { get: (_, key) => size => ({
    size, weight: /bold/i.test(key) ? 700 : /medium/i.test(key) ? 500 : 400, mono: /monospaced/i.test(key),
  }) });
  return { Color, Font, ListWidget, DrawContext, Point, Path, Rect, Size, LinearGradient: class {},
    SFSymbol: { named: symbol => ({ image: { symbol } }) } };
}

function sample(scenario) {
  const differentCurrency = scenario === 'usd';
  const fx = 3.6;
  const items = [
    ['NVDA', 7200, 62], ['MSFT', 5400, -38], ['AAPL', 4200, 29], ['AMZN', 2800, -17],
    ['TSLA', 2000, 12], ['META', 1500, -9], ['GOOG', 900, 3],
  ];
  const net = scenario === 'missing' ? null : scenario === 'above' ? 6200 : scenario === 'loss' ? -1510 : 3650;
  const limit = scenario === 'loss' ? -1 : 1;
  const payload = {
    widgetTokenExpiresAt: new Date(Date.now() + 86400000).toISOString(),
    summary: {
      totalValue: 24000 / fx, totalNetPnLIls: net, totalNetPnLUsd: net === null ? null : net / fx,
      totalProjectedPnLIls: 4800, totalProjectedPnLUsd: 4800 / fx,
    },
    usdToIlsRate: fx,
    dataQuality: { completeTransactionHistory: scenario !== 'missing' },
    stocks: items.map(([symbol, value, daily]) => ({
      symbol, quantity: 10, currentPrice: value / fx / 10, totalValueUsd: value / fx,
      totalValueIls: value, dailyChange: daily * limit / fx / 10,
    })),
  };
  const options = {
    currency: differentCurrency ? 'USD' : 'ILS', mode: differentCurrency ? 'pnl' : 'value',
    offline: scenario === 'stale' || scenario === 'offline', cached: scenario === 'stale',
    savedAt: new Date(Date.now() - 17 * 60000).toISOString(),
  };
  if (scenario === 'reconnect') options.token = null;
  return { payload, options };
}

async function widget(family, dark, scenario, script) {
  const { payload, options } = sample(scenario);
  const result = await run(payload, { ...options, family, script, visuals: visuals(dark) });
  return result.widget;
}

module.exports = { widget, visuals };
