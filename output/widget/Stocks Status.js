// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: chart-line;

/** LiveStocks • Personal portfolio glance, v9.0
 * Native small / medium / large / extraLarge layouts for Scriptable.
 * Parameters: currency=ILS|USD; mode=value|pnl; baseurl=https://your-host
 * Run in Scriptable to store a personal read-only token in native Keychain.
 * Never put a token in script source, widget parameters, or iCloud files.
 * Daily change is the latest quoted holding movement, not a live account return.
 * Daily change follows the API: prior close, or entry for positions opened today.
 * ILS daily movement converts USD movement at current FX; excludes FX movement.
 * Response update time is not the exchange quote time. No invented chart/history.
 */
const SETTINGS = { baseUrl: "https://razmaz-live-stocks.vercel.app", refresh: 15, timeout: 15 };
const FAMILY = ["small", "medium", "large", "extraLarge"].includes(config.widgetFamily) ? config.widgetFamily : "medium";
const LARGE = FAMILY === "large" || FAMILY === "extraLarge";
const XL = FAMILY === "extraLarge";
const SMALL = FAMILY === "small";
function httpsOrigin(value) {
  // Scriptable does not guarantee the browser URL API. Accept an HTTPS origin only.
  const match = /^https:\/\/([a-z0-9](?:[a-z0-9.-]*[a-z0-9])?)(?::([0-9]{1,5}))?\/?$/i.exec(String(value || ""));
  if (!match || match[2] && (+match[2] < 1 || +match[2] > 65535)) return null;
  return `https://${match[1].toLowerCase()}${match[2] && +match[2] !== 443 ? ":" + Number(match[2]) : ""}`;
}
function options(raw) {
  const out = { baseUrl: httpsOrigin(args.queryParameters && args.queryParameters.baseurl || SETTINGS.baseUrl), currency: "ILS", mode: "value" };
  String(raw || "").split(/[;\n]/).forEach(part => {
    const i = part.indexOf("=");
    if (i < 1) return;
    const k = part.slice(0, i).trim().toLowerCase(), v = part.slice(i + 1).trim();
    if (["baseurl", "host", "url"].includes(k)) out.baseUrl = httpsOrigin(v);
    if (k === "currency" && /^(ILS|USD)$/i.test(v)) out.currency = v.toUpperCase();
    if (k === "mode" && /^(pnl|value)$/i.test(v)) out.mode = v.toLowerCase();
  });
  return out;
}
const OPTIONS = options(args.widgetParameter);
const C = {
  bg: Color.dynamic(new Color("F3F6FB"), new Color("0D1420")),
  ink: Color.dynamic(new Color("101E37"), new Color("EEF3FB")),
  muted: Color.dynamic(new Color("485B76"), new Color("B7C6DC")),
  card: Color.dynamic(new Color("FFFFFF"), new Color("182233")),
  line: Color.dynamic(new Color("DCE4F0"), new Color("31415A")),
  accent: Color.dynamic(new Color("1D51BD"), new Color("9DBFFF")),
  soft: Color.dynamic(new Color("E7EEFC"), new Color("202D43")),
  up: Color.dynamic(new Color("047454"), new Color("63E4B9")),
  down: Color.dynamic(new Color("BF2147"), new Color("FF91A6")),
  warning: Color.dynamic(new Color("8C5205"), new Color("FFD087")),
};
const n = v => typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null;
const ltr = s => `\u2066${s}\u2069`;
const tone = v => v === null || Math.abs(v) < 0.005 ? C.muted : v > 0 ? C.up : C.down;
function number(v, digits = 0, sign = false) {
  if (v === null || !Number.isFinite(v)) return "—";
  const p = sign && v > 0 ? "+" : v < 0 ? "−" : "";
  return p + Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}
function cash(v, compact = false, sign = false) {
  if (v === null) return ltr("—");
  let unit = "", scale = 1;
  if (compact && Math.abs(v) >= 1e9) { unit = "B"; scale = 1e9; }
  else if (compact && Math.abs(v) >= 1e6) { unit = "M"; scale = 1e6; }
  else if (compact && Math.abs(v) >= 1e4) { unit = "K"; scale = 1e3; }
  // Only a sub-unit amount needs cents in the glance view. Keep signed zero neutral.
  const digits = scale > 1 ? 1 : Math.abs(v) < 1 && Math.abs(v) >= 0.005 ? 2 : 0;
  const prefix = Math.abs(v) < 0.005 ? "" : v < 0 ? "−" : sign && v > 0 ? "+" : "";
  const currency = OPTIONS.currency === "ILS" ? "₪" : "$";
  return ltr(`${prefix}${currency}${number(Math.abs(v) / scale, digits)}${unit}`);
}
function money(value, compact = false, sign = false) {
  return value === null ? "לא זמין" : cash(value, compact || Math.abs(value) >= 1e6, sign);
}
function pct(v) {
  if (v === null) return ltr("—");
  if (Math.abs(v) < 0.005) return ltr("0.0%");
  return ltr(`${number(v, Math.abs(v) < 0.1 ? 2 : 1, true)}%`);
}
function text(parent, value, size = 11, color = C.ink, weight = "regular", numeric = false) {
  const t = parent.addText(String(value));
  t.font = numeric ? (weight === "bold" ? Font.boldMonospacedSystemFont(size) : Font.mediumMonospacedSystemFont(size)) : weight === "bold" ? Font.boldSystemFont(size) : weight === "medium" ? Font.mediumSystemFont(size) : Font.systemFont(size);
  t.textColor = color; t.lineLimit = 1; t.minimumScaleFactor = 0.85; t.rightAlignText();
  return t;
}
function stack(parent, vertical = true) { const s = parent.addStack(); vertical ? s.layoutVertically() : s.layoutHorizontally(); if (!vertical) s.centerAlignContent(); return s; }
function panel(parent, pad = 12) { const s = stack(parent); s.backgroundColor = C.card; s.cornerRadius = 18; s.borderWidth = 0.5; s.borderColor = C.line; s.setPadding(pad, pad, pad, pad); return s; }
function rule(parent, gap = 6) { parent.addSpacer(gap); const s = stack(parent, false); s.size = new Size(0, 0.5); s.backgroundColor = C.line; parent.addSpacer(gap); }
function icon(parent, name, color, size = 12) {
  const sym = SFSymbol.named(name) || SFSymbol.named("chart.bar.xaxis");
  const im = parent.addImage(sym.image);
  im.imageSize = new Size(size, size);
  im.tintColor = color;
}
function sumKnown(list) { return list.length && list.every(v => v !== null) ? list.reduce((a, b) => a + b, 0) : null; }
function normalize(payload) {
  const s = payload.summary || {}, fx = n(payload.usdToIlsRate) ?? n(s.usdToIlsRate);
  const convert = usd => usd !== null && (OPTIONS.currency === "USD" || fx !== null && fx > 0) ? usd * (OPTIONS.currency === "USD" ? 1 : fx) : null;
  const source = Array.isArray(payload.stocks) ? payload.stocks : payload.topStocks || [];
  const groups = new Map();
  source.forEach(raw => {
    if (!raw || typeof raw !== "object") return;
    const symbol = String(raw.symbol || "").trim().toUpperCase();
    const q = n(raw.quantity);
    if (!symbol || q !== null && q <= 0) return;
    const daily = n(raw.dailyChange), usdValue = n(raw.totalValueUsd);
    const item = { symbol, value: OPTIONS.currency === "ILS" ? n(raw.totalValueIls) ?? convert(usdValue) : usdValue,
      pnl: OPTIONS.currency === "ILS" ? n(raw.currentPnLIls) : n(raw.currentPnLUsd),
      daily: daily !== null && q !== null ? convert(daily * q) : null,
      // Base value includes entry price for new positions, matching API semantics.
      base: daily !== null && q !== null && n(raw.currentPrice) !== null ? convert((n(raw.currentPrice) - daily) * q) : null };
    if (!groups.has(symbol)) groups.set(symbol, []);
    groups.get(symbol).push(item);
  });
  const stocks = Array.from(groups.entries()).map(([symbol, rows]) => {
    const value = sumKnown(rows.map(r => r.value)), daily = sumKnown(rows.map(r => r.daily)), base = sumKnown(rows.map(r => r.base));
    return { symbol, value, daily, base, pnl: sumKnown(rows.map(r => r.pnl)), dailyPercent: daily !== null && base > 0 ? daily / base * 100 : null };
  });
  const full = Array.isArray(payload.stocks);
  const value = convert(n(s.totalValue)) ?? (full ? sumKnown(stocks.map(r => r.value)) : null);
  const pnl = OPTIONS.currency === "ILS" ? n(s.totalNetPnLIls) : n(s.totalNetPnLUsd);
  // Same-currency authoritative gap includes realized P/L and the API tax model.
  const projected = n(OPTIONS.currency === "ILS" ? s.totalProjectedPnLIls : s.totalProjectedPnLUsd);
  const reportedGap = n(OPTIONS.currency === "ILS" ? s.totalForecastGapIls : s.totalForecastGapUsd);
  const forecastGap = reportedGap ?? (pnl !== null && projected !== null ? n(pnl - projected) : null);
  const known = stocks.filter(r => r.daily !== null);
  const complete = full && stocks.length > 0 && known.length === stocks.length;
  const daily = complete ? sumKnown(stocks.map(r => r.daily)) : null;
  const base = complete ? sumKnown(stocks.map(r => r.base)) : null;
  const ranked = stocks.slice().sort((a, b) => {
    if (a.daily === null && b.daily !== null) return 1;
    if (a.daily !== null && b.daily === null) return -1;
    return Math.abs(b.daily ?? 0) - Math.abs(a.daily ?? 0) || (b.value ?? 0) - (a.value ?? 0);
  });
  const largest = stocks.slice().sort((a, b) => (b.value ?? 0) - (a.value ?? 0))[0];
  return {
    historyIncomplete: payload.dataQuality?.completeTransactionHistory === false,
    commissionIncomplete: payload.dataQuality?.completeCommissionHistory === false,
    value, pnl, projected, forecastGap, daily, dailyPercent: daily !== null && base > 0 ? daily / base * 100 : null,
    stocks, ranked, known: known.length, full, fx, largest,
    concentration: full && stocks.every(r => r.value !== null && r.value >= 0) && largest && largest.value !== null && value > 0 ? largest.value / value * 100 : null,
    winners: known.filter(r => r.daily > 0).length, losers: known.filter(r => r.daily < 0).length };
}
function fingerprint(value) {
  // Non-secret cache identity only; authorization always uses the full opaque token.
  let a = 2166136261, b = 3335557771;
  for (const char of value) {
    a = Math.imul(a ^ char.charCodeAt(0), 16777619) >>> 0;
    b = Math.imul(b ^ char.charCodeAt(0), 2246822519) >>> 0;
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
}
function credentialKey() { return `livestocks.widget.v1:${OPTIONS.baseUrl}`; }
function readCredential() {
  try {
    if (!OPTIONS.baseUrl || !Keychain.contains(credentialKey())) return null;
    const token = Keychain.get(credentialKey());
    return /^lst_widget_[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
  } catch (_) { return null; }
}
function readCredentialMetadata() {
  try { return JSON.parse(Keychain.get(credentialKey() + ":metadata")); } catch (_) { return null; }
}
function cacheLocation(token) {
  const fm = FileManager.local();
  const identity = fingerprint(token);
  return { fm, identity, path: fm.joinPath(fm.documentsDirectory(), `stocks-glance-v4-${fingerprint(OPTIONS.baseUrl)}-${identity}.json`) };
}
function clearCaches(legacyOnly = false) {
  try {
    const fm = FileManager.local(), directory = fm.documentsDirectory();
    const currentPrefix = OPTIONS.baseUrl ? `stocks-glance-v4-${fingerprint(OPTIONS.baseUrl)}-` : null;
    for (const name of fm.listContents(directory)) {
      if (/^stocks-glance-v3-[a-f0-9]+\.json$/.test(name) || !legacyOnly && currentPrefix && name.startsWith(currentPrefix) && /^[a-f0-9]+\.json$/.test(name.slice(currentPrefix.length))) {
        fm.remove(fm.joinPath(directory, name));
      }
    }
  } catch (_) {}
}
function disconnect() {
  clearCaches();
  try {
    for (const key of [credentialKey(), credentialKey() + ":metadata"]) if (Keychain.contains(key)) Keychain.remove(key);
  } catch (_) {}
}
async function setupCredential() {
  if (!OPTIONS.baseUrl) return;
  if (readCredential()) {
    const menu = new Alert(); menu.title = "החשבון האישי בווידג׳ט";
    menu.message = OPTIONS.baseUrl;
    menu.addAction("הצגת הווידג׳ט"); menu.addAction("החלפת טוקן"); menu.addDestructiveAction("ניתוק במכשיר זה"); menu.addCancelAction("ביטול");
    const choice = await menu.presentSheet();
    if (choice === 2) { disconnect(); return; }
    if (choice !== 1) return;
  }
  const prompt = new Alert(); prompt.title = "חיבור LiveStocks";
  prompt.message = `יש ליצור טוקן אישי בהגדרות החשבון ולהדביק כאן. הטוקן יישמר ב־Keychain רק עבור ${OPTIONS.baseUrl}`;
  prompt.addSecureTextField("טוקן אישי לווידג׳ט"); prompt.addAction("שמירה"); prompt.addCancelAction("ביטול");
  if (await prompt.presentAlert() !== 0) return;
  const token = prompt.textFieldValue(0).trim();
  if (!/^lst_widget_[A-Za-z0-9_-]{43}$/.test(token)) {
    const error = new Alert(); error.title = "הטוקן אינו תקין"; error.message = "יש להעתיק את הטוקן המלא ממסך ההגדרות."; error.addAction("אישור"); await error.presentAlert(); return;
  }
  disconnect();
  Keychain.set(credentialKey(), token);
}
function valid(p) { return p && !p.error && p.summary && typeof p.summary === "object" && Array.isArray(p.stocks); }
function reconnect() { clearCaches(); return { payload: null, stale: false, reconnect: true }; }
function readCachedPortfolio(cache) {
  try {
    if (cache.fm.fileExists(cache.path)) {
      const state = JSON.parse(cache.fm.readString(cache.path));
      const savedAt = new Date(state.savedAt).getTime(), expiresAt = new Date(state.expiresAt).getTime();
      if (state.origin === OPTIONS.baseUrl && state.identity === cache.identity && valid(state.payload) && Number.isFinite(savedAt) && savedAt <= Date.now() && expiresAt > Date.now()) return { ...state, stale: true };
      cache.fm.remove(cache.path);
    }
  } catch (_) {}
  return null;
}
function lostPortfolioMetrics(payload, previousPayload) {
  if (!payload.stocks.length) return false;
  const current = normalize(payload), previous = normalize(previousPayload);
  if (["value", "daily"].some(key => current[key] === null && previous[key] !== null)) return true;
  // An explicit history or commission limitation supersedes older calculated results.
  const quality = payload.dataQuality;
  if (quality?.completeTransactionHistory === false || quality?.completeCommissionHistory === false) return false;
  return ["pnl", "forecastGap"].some(key => current[key] === null && previous[key] !== null);
}
async function load() {
  clearCaches(true);
  if (!OPTIONS.baseUrl) return reconnect();
  const token = readCredential();
  if (!token) return reconnect();
  const cache = cacheLocation(token), metadata = readCredentialMetadata();
  if (metadata && metadata.identity === cache.identity && new Date(metadata.expiresAt).getTime() <= Date.now()) {
    disconnect(); return reconnect();
  }
  let req;
  try {
    req = new Request(`${OPTIONS.baseUrl}/api/widget/summary`);
    req.method = "POST"; req.timeoutInterval = SETTINGS.timeout;
    req.allowInsecureRequest = false;
    // Never forward a personal credential to a redirected host or path.
    req.onRedirect = () => null;
    req.headers = { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${token}` };
    req.body = JSON.stringify({ targetCurrency: OPTIONS.currency });
    const payload = await req.loadJSON();
    const status = req.response && req.response.statusCode;
    if (status === 401 || status === 403) { disconnect(); return reconnect(); }
    if (status && status >= 300 || !valid(payload)) throw new Error("Portfolio unavailable");
    if (readCredential() !== token) return reconnect();
    const expiresAt = payload.widgetTokenExpiresAt;
    const expiry = new Date(expiresAt).getTime();
    if (!Number.isFinite(expiry)) throw new Error("Missing widget token expiry");
    if (expiry <= Date.now()) { disconnect(); return reconnect(); }
    const saved = readCachedPortfolio(cache);
    if (saved && lostPortfolioMetrics(payload, saved.payload)) return saved;
    const state = { origin: OPTIONS.baseUrl, identity: cache.identity, payload, expiresAt, savedAt: new Date().toISOString(), stale: false };
    try { Keychain.set(credentialKey() + ":metadata", JSON.stringify({ identity: cache.identity, expiresAt })); } catch (_) {}
    try { cache.fm.writeString(cache.path, JSON.stringify(state)); } catch (_) {}
    return state;
  } catch (_) {
    const status = req && req.response && req.response.statusCode;
    if (status === 401 || status === 403) { disconnect(); return reconnect(); }
    if (readCredential() !== token) return reconnect();
    return readCachedPortfolio(cache) || { payload: null, stale: false };
  }
}
function age(date, short = false) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000));
  if (minutes < 1) return short ? "עכשיו" : "עודכן עכשיו";
  const label = minutes < 60 ? `${minutes} דק׳` : minutes < 1440 ? `${Math.floor(minutes / 60)} שע׳` : `${Math.floor(minutes / 1440)} י׳`;
  return short ? label : "לפני " + label;
}

function header(w, state) {
  const row = stack(w, false);
  if (!SMALL || !state.stale) {
    const logo = stack(row, false);
    logo.backgroundColor = new Color("245FE3");
    logo.cornerRadius = SMALL ? 4 : 5;
    logo.setPadding(3, 3, 3, 3);
    icon(logo, "chart.line.uptrend.xyaxis", new Color("FFFFFF"), SMALL ? 10 : 12);
    row.addSpacer(5);
  }
  text(row, SMALL ? "שווי התיק" : "LiveStocks", SMALL ? 10 : 13, C.ink, "bold");
  row.addSpacer();
  const status = (state.stale ? "שמור · " : "") + age(state.savedAt, SMALL);
  text(row, status, SMALL ? 9 : 10, state.stale ? C.warning : C.muted, "medium");
}
function gapLabel(gap) {
  if (gap === null) return "אין נתון יעד";
  if (Math.abs(gap) < 0.005) return "בדיוק ביעד";
  return gap > 0 ? "מעל היעד" : "מתחת ליעד";
}
function metricReason(m, value, fallback) {
  if (value !== null) return fallback;
  if (m.historyIncomplete) return "היסטוריה חלקית";
  if (m.commissionIncomplete) return "חסרות עמלות";
  return "חסרים נתונים";
}

function renderSmall(w, m) {
  w.addSpacer();
  const hero = text(w, money(m.value, Math.abs(m.value) >= 100000), 25, C.ink, "bold");
  hero.minimumScaleFactor = 0.75;
  w.addSpacer(2);
  const day = stack(w, false);
  text(day, "היום", 10, C.muted, "medium");
  day.addSpacer();
  if (m.daily === null) {
    text(day, "אין נתון מלא", 10, C.muted);
  } else {
    text(day, cash(m.daily, true, true), 11, tone(m.daily), "bold");
    if (m.dailyPercent !== null) {
      day.addSpacer(5);
      text(day, pct(m.dailyPercent), 10, tone(m.daily), "medium");
    }
  }
  w.addSpacer();
  rule(w, 4);
  const metric = (name, value) => {
    const row = stack(w, false);
    text(row, name, 10, C.muted, "medium");
    row.addSpacer();
    text(row, money(value, true, true), 13, tone(value), "bold");
  };
  metric(m.pnl < 0 ? "הפסד נטו" : "רווח נטו", m.pnl);
  w.addSpacer(4);
  metric("פער מהיעד", m.forecastGap);
  w.addSpacer(2);
  const missing = m.pnl === null || m.forecastGap === null;
  text(w, missing ? metricReason(m, null) : gapLabel(m.forecastGap), 9, missing ? C.warning : C.muted);
}

function renderMedium(w, m) {
  w.addSpacer();
  const body = stack(w, false);
  const main = stack(body);
  text(main, "שווי התיק", 11, C.muted, "medium");
  main.addSpacer(2);
  const hero = text(main, money(m.value, Math.abs(m.value) >= 100000), 28, C.ink, "bold");
  hero.minimumScaleFactor = 0.73;
  main.addSpacer(7);
  dailyLine(main, m);
  body.addSpacer();
  const summary = panel(body, 8);
  summary.size = new Size(139, 0);
  summary.cornerRadius = 13;
  const metric = (label, value) => {
    text(summary, label, 10, C.muted, "medium");
    summary.addSpacer(1);
    text(summary, money(value, true, true), 17, tone(value), "bold");
  };
  metric("רווח / הפסד נטו", m.pnl);
  rule(summary, 4);
  metric("פער מהיעד", m.forecastGap);
  summary.addSpacer(2);
  const missing = m.pnl === null || m.forecastGap === null;
  text(summary, missing ? metricReason(m, null) : gapLabel(m.forecastGap), 9, missing ? C.warning : C.muted);
  w.addSpacer();
}

function concentrationImage(value, size) {
  const ctx = new DrawContext();
  ctx.size = new Size(size, size); ctx.opaque = false; ctx.respectScreenScale = true;
  const mid = size / 2, inset = 3, radius = mid - inset;
  // A rasterized ring needs colors with contrast on both appearances.
  ctx.setLineWidth(4);
  ctx.setStrokeColor(new Color("869DC4", 0.25));
  ctx.strokeEllipse(new Rect(inset, inset, radius * 2, radius * 2));
  if (value > 0) {
    const arc = new Path(), span = 2 * Math.PI * Math.min(100, value) / 100;
    const steps = Math.max(2, Math.ceil(span * radius));
    for (let i = 0; i <= steps; i++) {
      const angle = -Math.PI / 2 + span * i / steps;
      const point = new Point(mid + radius * Math.cos(angle), mid + radius * Math.sin(angle));
      if (i === 0) arc.move(point); else arc.addLine(point);
    }
    ctx.addPath(arc); ctx.setStrokeColor(new Color("477FF7")); ctx.strokePath();
  }
  return ctx.getImage();
}
function concentration(parent, m, size) {
  if (m.concentration === null || !m.largest) return;
  const box = stack(parent);
  box.size = new Size(88, 0);
  box.url = `${OPTIONS.baseUrl}/stock/${encodeURIComponent(m.largest.symbol)}`;
  const frame = stack(box, false); frame.addSpacer();
  const ring = stack(frame);
  ring.size = new Size(size, size);
  ring.backgroundImage = concentrationImage(m.concentration, size);
  ring.addSpacer();
  const center = stack(ring, false); center.addSpacer();
  text(center, ltr(`${number(m.concentration)}%`), XL ? 15 : 13, C.ink, "bold");
  center.addSpacer(); ring.addSpacer(); frame.addSpacer();
  box.addSpacer(3);
  const label = stack(box, false); label.addSpacer();
  text(label, `משקל ${ltr(m.largest.symbol)}`, XL ? 11 : 10, C.accent, "medium");
  label.addSpacer();
}
function dailyLine(parent, m) {
  const chip = stack(parent, false);
  chip.backgroundColor = m.daily === null || m.daily === 0 ? C.soft : m.daily > 0
    ? Color.dynamic(new Color("157148", 0.09), new Color("80E3B4", 0.12))
    : Color.dynamic(new Color("B82F4D", 0.08), new Color("FFA4B6", 0.12));
  chip.cornerRadius = 7; chip.setPadding(3, 7, 3, 7);
  const amount = money(m.daily, true, true);
  const percent = m.dailyPercent === null ? "" : ` · ${pct(m.dailyPercent)}`;
  text(chip, m.daily === null ? "היום · אין נתון מלא" : `היום  ${amount}${percent}`, XL ? 12 : 11, tone(m.daily), "bold");
}
function valueBlock(parent, m) {
  const net = OPTIONS.mode === "pnl", value = net ? m.pnl : m.value;
  const reason = net && value === null ? metricReason(m, value, "חסרים נתונים") : null;
  const label = net ? "רווח / הפסד נטו" : "שווי התיק";
  text(parent, reason ? `${label} · ${reason}` : label, 11, C.muted, "medium");
  parent.addSpacer(1);
  const amount = text(parent, money(value, false, net), XL ? 30 : 27, net ? tone(value) : C.ink, "bold");
  amount.minimumScaleFactor = 0.7;
  parent.addSpacer(4); dailyLine(parent, m);
}
function metricCell(parent, label, value, caption, signed = true) {
  const cell = stack(parent);
  text(cell, label, 11, C.muted, "medium");
  cell.addSpacer(2);
  const amount = text(cell, money(value, false, signed), XL ? 19 : 17, signed ? tone(value) : C.ink, "bold");
  amount.minimumScaleFactor = 0.75;
  if (caption) { cell.addSpacer(2); text(cell, caption, 10, C.muted); }
  return cell;
}
function stockCount(m) { return m.stocks.length === 1 ? "מניה אחת" : `${m.stocks.length} מניות`; }
function metricRail(parent, m) {
  const rail = panel(parent, 7); rail.cornerRadius = 13; rail.layoutHorizontally(); rail.centerAlignContent();
  if (OPTIONS.mode === "pnl") {
    metricCell(rail, "שווי התיק", m.value, stockCount(m), false);
  } else {
    metricCell(rail, "רווח / הפסד נטו", m.pnl, metricReason(m, m.pnl, "כולל מימושים ומס"));
  }
  rail.addSpacer();
  const divider = stack(rail); divider.size = new Size(0.5, 39); divider.backgroundColor = C.line;
  rail.addSpacer();
  metricCell(rail, "פער מהיעד", m.forecastGap, metricReason(m, m.forecastGap, gapLabel(m.forecastGap)));
}
function impactRow(parent, r, maximum, detailed, byValue) {
  const row = stack(parent, false);
  row.url = `${OPTIONS.baseUrl}/stock/${encodeURIComponent(r.symbol)}`;
  const value = byValue ? r.value : r.daily;
  const color = byValue && value !== null ? C.accent : tone(value);
  const name = stack(row); name.size = new Size(detailed ? 70 : 60, 0);
  text(name, ltr(r.symbol), detailed ? 13 : 12, C.ink, "bold", true);
  row.addSpacer();
  // Shared scale across visible rows. A missing figure never gets a synthetic bar.
  const width = detailed ? 96 : byValue ? 91 : 72;
  const track = stack(row, false); track.size = new Size(width, 5); track.cornerRadius = 2.5;
  if (value !== null) {
    track.backgroundColor = C.line;
    if (value !== 0 && maximum > 0) {
      const fill = stack(track);
      fill.size = new Size(width * Math.abs(value) / maximum, 5);
      fill.backgroundColor = color; fill.cornerRadius = 2.5;
      track.addSpacer();
    }
  }
  row.addSpacer();
  const amounts = stack(row); amounts.size = new Size(detailed ? 88 : 68, 0);
  text(amounts, money(value, true, !byValue), detailed ? 14 : 12, color, "bold", true);
  if (!detailed && !byValue) {
    row.addSpacer(5);
    const change = stack(row);
    change.size = new Size(49, 0);
    text(change, pct(r.dailyPercent), 10, C.muted, "medium", true);
  } else if (detailed && !byValue && r.dailyPercent !== null) {
    amounts.addSpacer(1); text(amounts, pct(r.dailyPercent), 10, C.muted, "medium", true);
  }
}
function movers(parent, m, count) {
  const p = panel(parent, XL ? 12 : 8); p.cornerRadius = 14;
  const title = stack(p, false);
  const byValue = m.known === 0;
  text(title, byValue ? "שווי ההחזקות" : "השפעה יומית", XL ? 13 : 12, C.ink, "bold");
  title.addSpacer();
  const partial = m.known < m.stocks.length;
  text(title, partial ? `כיסוי יומי ${ltr(m.known + "/" + m.stocks.length)}` : stockCount(m), 10, partial ? C.warning : C.muted);
  const rows = m.ranked.slice(0, count);
  if (!rows.length) {
    p.addSpacer(); text(p, "אין החזקות פעילות", 11, C.muted); p.addSpacer();
    return p;
  }
  const maximum = Math.max(...rows.map(r => Math.abs((byValue ? r.value : r.daily) ?? 0)));
  p.addSpacer(XL ? 7 : 5);
  rows.forEach((r, i) => {
    p.addSpacer();
    impactRow(p, r, maximum, XL, byValue);
    p.addSpacer();
    if (i < rows.length - 1) rule(p, XL ? 3 : 2);
  });
  return p;
}
function footer(w, m, state) {
  w.addSpacer(5);
  const r = stack(w, false);
  text(r, state.stale ? "נתונים שמורים" : "לתיק המלא ↗", 10, state.stale ? C.warning : C.accent, "medium");
  r.addSpacer();
  text(r, m.fx !== null ? ltr(`USD/ILS  ${number(m.fx, 3)}`) : "שער לא זמין", 10, C.muted, "regular", true);
}
function renderLarge(w, m, state) {
  w.addSpacer(6);
  const hero = stack(w, false);
  valueBlock(stack(hero), m); hero.addSpacer(); concentration(hero, m, 49);
  w.addSpacer(6); metricRail(w, m);
  w.addSpacer(6); movers(w, m, 3);
  footer(w, m, state);
}
function renderXL(w, m, state) {
  w.addSpacer(9);
  const columns = stack(w, false); columns.topAlignContent();
  const summary = stack(columns); summary.size = new Size(320, 261);
  const hero = stack(summary, false);
  valueBlock(stack(hero), m); hero.addSpacer(); concentration(hero, m, 57);
  summary.addSpacer(9); metricRail(summary, m);
  summary.addSpacer(9);
  const info = panel(summary, 9); info.cornerRadius = 14;
  text(info, "ההחזקות הגדולות", 12, C.ink, "bold");
  if (m.concentration === null) {
    info.addSpacer(); text(info, m.stocks.length ? "אין נתוני משקל מלאים" : "אין החזקות פעילות", 11, C.muted); info.addSpacer();
  } else {
    const top = m.stocks.slice().sort((a, b) => b.value - a.value).slice(0, 3);
    top.forEach(r => {
      info.addSpacer();
      const row = stack(info, false);
      row.url = `${OPTIONS.baseUrl}/stock/${encodeURIComponent(r.symbol)}`;
      text(row, ltr(r.symbol), 11, C.ink, "bold", true);
      row.addSpacer();
      text(row, money(r.value), 11, C.muted, "medium", true);
      row.addSpacer(9);
      const weight = stack(row); weight.size = new Size(49, 0);
      text(weight, ltr(`${number(r.value / m.value * 100, 1)}%`), 11, C.accent, "bold", true);
    });
  }
  columns.addSpacer(12);
  const movement = movers(columns, m, 6); movement.size = new Size(0, 261);
  footer(w, m, state);
}

async function main() {
  if (!config.runsInWidget) await setupCredential();
  const state = await load(), w = new ListWidget();
  w.backgroundColor = C.bg;
  const gradient = new LinearGradient();
  gradient.colors = [Color.dynamic(new Color("E1EBFF"), new Color("152847")), C.bg, C.bg];
  gradient.locations = [0, 0.65, 1];
  gradient.startPoint = new Point(1, 0); gradient.endPoint = new Point(0, 1);
  w.backgroundGradient = gradient;
  const pad = SMALL ? 10 : XL ? 16 : 12;
  w.setPadding(pad, pad, pad, pad);
  w.url = state.reconnect
    ? "scriptable:///run?scriptName=" + encodeURIComponent(Script.name()) + (OPTIONS.baseUrl ? "&baseurl=" + encodeURIComponent(OPTIONS.baseUrl) : "")
    : `${OPTIONS.baseUrl}/`;
  w.refreshAfterDate = new Date(Date.now() + (state.stale || !state.payload ? 7 : SETTINGS.refresh) * 60000);
  if (!state.payload) {
    const title = stack(w, false);
    icon(title, state.reconnect ? "lock.fill" : "wifi.exclamationmark", C.accent, 16);
    title.addSpacer(6);
    text(title, "LiveStocks", 13, C.ink, "bold");
    w.addSpacer();
    text(w, state.reconnect ? "נדרש חיבור אישי" : "לא ניתן לטעון את התיק", SMALL ? 13 : 18, C.ink, "bold");
    w.addSpacer(5);
    text(w, state.reconnect ? "להגדרה ב־Scriptable ↗" : "לפתיחת LiveStocks ↗", 11, C.accent, "medium");
    w.addSpacer();
  } else {
    const m = normalize(state.payload);
    header(w, state);
    if (SMALL) renderSmall(w, m);
    else if (FAMILY === "medium") renderMedium(w, m);
    else if (XL) renderXL(w, m, state);
    else renderLarge(w, m, state);
  }
  Script.setWidget(w);
  if (!config.runsInWidget) {
    if (SMALL) await w.presentSmall(); else if (XL && typeof w.presentExtraLarge === "function") await w.presentExtraLarge(); else if (LARGE) await w.presentLarge(); else await w.presentMedium();
  }
  Script.complete();
}
await main();
