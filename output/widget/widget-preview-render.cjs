'use strict';

// HTML projection of a local Scriptable mock. Never copy widget links, identifiers
// or request metadata to the page. Background SVG comes from the drawing mock.
const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);

function color(value) {
  if (!value) return 'inherit';
  const hex = value.hex.replace(/^#/, '');
  const alpha = Math.max(0, Math.min(1, value.alpha ?? 1));
  return '#' + hex + (alpha < 1 ? Math.round(255 * alpha).toString(16).padStart(2, '0') : '');
}

function gradient({ colors, locations, startPoint, endPoint }) {
  const dx = (endPoint?.x ?? 1) - (startPoint?.x ?? 0);
  const dy = (endPoint?.y ?? 1) - (startPoint?.y ?? 0);
  const angle = Math.atan2(dx, -dy) * 180 / Math.PI;
  const stops = colors.map((c, i) => color(c) + (locations?.[i] == null ? '' : ' ' + locations[i] * 100 + '%'));
  return `linear-gradient(${angle}deg,${stops.join(',')})`;
}

// Approximate the four system glyphs using local strokes in a 24-point square.
const symbols = {
  'chart.bar.xaxis': '<path d="M2 21h20"/><path fill="currentColor" stroke="none" d="M3 11h4v7H3zm7-8h4v15h-4zm7 4h4v11h-4z"/>',
  'chart.line.uptrend.xyaxis': '<path d="M3 3v18h18M6 15l5-5 3 3 7-8m-5 0h5v5"/>',
  'wifi.exclamationmark': '<path d="M2 7a15 15 0 0 1 20 0M5 11a10 10 0 0 1 10-2M8 15a6 6 0 0 1 6-1m-3 5h.1m8-8v5m0 4h.1"/>',
  'lock.fill': '<rect fill="currentColor" stroke="none" x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/>',
};

function imageContent(image) {
  if (image?.svg) return image.svg;
  const glyph = symbols[image?.symbol];
  return glyph ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${glyph}</svg>` : '';
}

function dimension(axis) {
  return axis === 'row' ? 'width' : 'height';
}

// A free spacer expands its stack along its own axis, including through an
// unsized wrapper, but never stretches a row's height to fill a vertical parent.
function fills(node, axis) {
  if (node.type !== 'stack' || node.size?.[dimension(axis)]) return false;
  return node.children.some(child =>
    child.type === 'spacer' ? node.dir === axis && child.length == null : fills(child, axis)
  );
}

function render(n, axis = 'column') {
  if (n.type === 'spacer') {
    const flex = n.length == null ? '1 1 0' : `0 0 ${n.length}px`;
    return `<i aria-hidden="true" style="flex:${flex}"></i>`;
  }
  if (n.type === 'text') {
    const { size = 12, weight = 400, mono } = n.font || {};
    const min = Math.max(0, Math.min(1, n.minimumScaleFactor ?? 1));
    const style = `font-size:${size}px;font-weight:${weight};color:${color(n.textColor)};opacity:${n.textOpacity ?? 1}`;
    const align = n.textAlign === 'right' ? ' data-align="right"' : '';
    return `<span class="t${mono ? ' mono' : ''}" dir="auto"${align} style="${escape(style)}" data-size="${size}" data-min="${min}">${escape(n.text)}</span>`;
  }
  if (n.type === 'image') {
    const { width, height } = n.imageSize;
    const style = `width:${width}px;height:${height}px;color:${color(n.tintColor)};opacity:${n.imageOpacity ?? 1}`;
    return `<span class="symbol" aria-hidden="true" style="${escape(style)}">${imageContent(n.image)}</span>`;
  }

  const widget = n.type === 'widget';
  const dir = n.dir || (widget ? 'column' : 'row');
  const style = [
    'flex-direction:' + dir,
    'align-items:' + (n.align || (dir === 'row' ? 'flex-start' : 'stretch')),
  ];
  // A zero-width native stack uses its content width. An empty rule needs a
  // horizontal spacer to fill its column; stretching it would invent a line.
  if (axis === 'column' && n.size?.width === 0 && !n.children.length) {
    style.push('align-self:flex-start');
  }
  if (!widget && fills(n, axis)) style.push('flex-grow:1');
  if (axis === 'row' && !n.size?.width) style.push('flex-shrink:1');
  if (n.pad) style.push('padding:' + n.pad.map(x => x + 'px').join(' '));
  if (n.spacing) style.push(`gap:${n.spacing}px`);
  for (const key of ['width', 'height']) {
    if (n.size?.[key]) style.push(`${key}:${n.size[key]}px`);
  }
  if (n.backgroundColor) style.push('background-color:' + color(n.backgroundColor));
  if (n.backgroundGradient) style.push('background-image:' + gradient(n.backgroundGradient));
  if (n.cornerRadius) style.push(`border-radius:${n.cornerRadius}px`);
  // Browser borders round up to a device pixel. Paint hairlines inside the
  // native stack bounds instead of taking extra room away from its content.
  if (n.borderWidth) style.push(`box-shadow:inset 0 0 0 ${n.borderWidth}px ${color(n.borderColor)}`);
  const background = n.backgroundImage?.svg
    ? `<span class="drawing" aria-hidden="true">${n.backgroundImage.svg}</span>` : '';
  const children = n.children.map(child => render(child, dir)).join('');
  return `<div class="${widget ? 'widget' : 'stack'} ${dir}" style="${escape(style.join(';'))}">${background}${children}</div>`;
}

const css = `
/* Scriptable lays out horizontal stacks in physical insertion order. Only
   the individual label resolves its writing direction from its contents. */
.widget {
  width:100%; height:100%; direction:ltr;
  font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;
  line-height:1.18; letter-spacing:normal; text-align:left;
}
.widget, .widget * { box-sizing:border-box; min-width:0; }
.widget, .widget .stack { display:flex; position:relative; flex:none; isolation:isolate; }
.widget .drawing { position:absolute; inset:0; z-index:-1; border-radius:inherit; overflow:hidden; }
.widget .symbol { display:block; flex:none; }
.widget svg { display:block; width:100%; height:100%; }
.widget .t { display:block; unicode-bidi:isolate; white-space:pre; overflow:hidden; text-overflow:ellipsis; flex:none; }
/* WidgetText.rightAlignText() only applies directly inside ListWidget.
   Stacks position their children with fixed columns and explicit spacers. */
.widget > .t[data-align="right"] { text-align:right; }
.widget .row > .t { flex-shrink:1; }
.widget .t.mono { font-family:"SF Mono",Menlo,monospace; font-variant-numeric:tabular-nums; }
`;

// Re-fit from the original size after changing gallery cases or frame dimensions.
// Scale only horizontally constrained labels. Leave failures at the declared
// minimum measurable via scrollWidth, and leave vertical overflow intact for QA.
const fitScript = `
window.fit = () => {
  const labels = [...document.querySelectorAll('.widget .t')].filter(t => t.getClientRects().length);
  for (const t of labels) t.style.fontSize = t.dataset.size + 'px';
  let changes;
  do {
    changes = [];
    for (const t of labels) {
      const size = parseFloat(t.style.fontSize);
      const floor = Number(t.dataset.size) * Number(t.dataset.min);
      if (size - floor > 0.0001 && t.scrollWidth > t.clientWidth + 1) {
        changes.push([t, Math.max(floor, size - 0.25)]);
      }
    }
    for (const [t, size] of changes) t.style.fontSize = size + 'px';
  } while (changes.length);
};
if (document.readyState === 'complete') window.fit();
else window.addEventListener('load', window.fit, { once:true });
`;

module.exports = { render, css, fitScript };
