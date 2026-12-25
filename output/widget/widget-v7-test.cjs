const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=process.argv[2]||require('node:path').join(__dirname,'Stocks Status.js');
const source=fs.readFileSync(file,'utf8');
class Node {
 constructor(){this.children=[];}
 addStack(){const x=new Node();this.children.push(x);return x;}
 addText(text){const x=new Node();x.text=text;this.children.push(x);return x;}
 addImage(){const x=new Node();this.children.push(x);return x;}
 addSpacer(length){const x=new Node();x.flexible=length===undefined;this.children.push(x);return x;}
 layoutVertically(){this.horizontal=false;} layoutHorizontally(){this.horizontal=true;}
 centerAlignContent(){} topAlignContent(){} rightAlignText(){} setPadding(){}
 async presentSmall(){} async presentMedium(){} async presentLarge(){this.preview="large";} async presentExtraLarge(){}
}
const TOKEN='lst_widget_'+ 'a'.repeat(43);
const HOST='https://razmaz-live-stocks.vercel.app';
const fixture={widgetTokenExpiresAt:new Date(Date.now()+86400000).toISOString(),usdToIlsRate:3.7,summary:{totalValue:1000,totalNetPnLUsd:100,totalNetPnLIls:321,totalProjectedPnLUsd:40,totalProjectedPnLIls:134,totalForecastGapUsd:60,totalForecastGapIls:187},stocks:[{symbol:'AAA',quantity:2,currentPrice:100,totalValueUsd:200,totalValueIls:740,dailyChange:2,currentPnLUsd:10,currentPnLIls:37}]};
const texts=n=>[...(n.text!==undefined?[n.text]:[]),...n.children.flatMap(texts)];
function fingerprint(value) {
 let a=2166136261,b=3335557771;
 for(const char of value){a=Math.imul(a^char.charCodeAt(0),16777619)>>>0;b=Math.imul(b^char.charCodeAt(0),2246822519)>>>0;}
 return a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0');
}
async function run(payload=fixture,{family='large',currency='ILS',mode='value',offline=false,cached=false,token=TOKEN,baseUrl=HOST,status=200,invalidJSON=false,runsInWidget=true,alerts=[],savedAt=new Date(Date.now()-60000).toISOString(),storage:newStorage,keys:newKeys,parameter='',visuals={},script=source}={}){
 const storage=newStorage||new Map(), keys=newKeys||new Map(),requests=[],shownAlerts=[];
 const key='livestocks.widget.v1:'+baseUrl;
 if(token&&!newKeys)keys.set(key,token);
 if(cached)storage.set(`stocks-glance-v4-${fingerprint(baseUrl)}-${fingerprint(token)}.json`,JSON.stringify({origin:baseUrl,identity:fingerprint(token),payload,expiresAt:payload.widgetTokenExpiresAt,savedAt}));
 const noop=class {constructor(...args){this.args=args;}};
 const draw=new Proxy(class {getImage(){return {}}},{construct(T,args){return new Proxy(new T(...args),{get(o,k){return k in o?o[k]:()=>{}}})}});
 class Color{constructor(hex,alpha){this.hex=hex;this.alpha=alpha;}static dynamic(a,b){return a;}}
 const context={config:{widgetFamily:family,runsInWidget},args:{widgetParameter:`currency=${currency};mode=${mode};baseurl=${baseUrl};${parameter}`},Color,Font:new Proxy({},{get:()=>()=>({})}),Size:noop,Point:noop,Rect:noop,LinearGradient:noop,Path:class {move(){}addLine(){}},DrawContext:draw,SFSymbol:{named:()=>({image:{}})},ListWidget:Node,
 ...visuals,
 Request:class {constructor(url){this.url=url;requests.push(this)}async loadJSON(){if(offline)throw Error('offline');this.response={statusCode:status};if(invalidJSON)throw Error('invalid JSON');return payload}},
 Keychain:{contains:key=>keys.has(key),get:key=>{if(!keys.has(key))throw Error('Missing key');return keys.get(key)},set:(key,value)=>keys.set(key,value),remove:key=>keys.delete(key)},
 Alert:class {constructor(){this.mock=alerts.shift()||{choice:-1};this.actions=[];shownAlerts.push(this)}addAction(text){this.actions.push(text)}addDestructiveAction(text){this.actions.push(text)}addCancelAction(){}addSecureTextField(){this.secure=true}textFieldValue(){return this.mock.token||''}async presentAlert(){return this.mock.choice}async presentSheet(){return this.mock.choice}},
 FileManager:{local:()=>({documentsDirectory:()=>'',joinPath:(_,name)=>name,listContents:()=>Array.from(storage.keys()),remove:p=>storage.delete(p),fileExists:p=>storage.has(p),readString:p=>storage.get(p),writeString:(p,v)=>storage.set(p,v)})},Script:{setWidget(w){context.widget=w},name:()=> 'Stocks Status',complete(){}},console};
 const api=await vm.runInNewContext(`(async()=>{${script}\nreturn {normalize,cash,gapLabel,load,options,httpsOrigin,fingerprint,credentialKey,cacheLocation,setupCredential,disconnect};})()`,context);
 assert(context.widget); const rendered=texts(context.widget);assert(!rendered.some(s=>/NaN|Infinity|undefined/.test(s)));
 return {api,model:api.normalize(payload),rendered,storage,keys,requests,shownAlerts,widget:context.widget};
}
// Match what a reader sees, independent of how Scriptable isolates mixed Hebrew and numbers.
const visible = text => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '');
const links = node => [...(node.url ? [node.url] : []), ...node.children.flatMap(links)];
const nodes = node => [node, ...node.children.flatMap(nodes)];

// Scriptable lays out horizontal stacks in the order in which their children
// were added. Inspect that physical order directly, without the browser preview.
async function checkHebrewLayout(families, render, check) {
  const portfolio = structuredClone(fixture);
  portfolio.stocks = [['AAA', 2], ['BBB', -4], ['CCC', 3], ['DDD', 1], ['EEE', 5]]
    .map(([symbol, dailyChange]) => ({ ...fixture.stocks[0], symbol, dailyChange }));

  for (const family of families) {
    const { widget, rendered } = await render(portfolio, { family, currency: 'USD', mode: 'value' });
    const labels = rendered.map(visible);
    const elements = nodes(widget);
    const brand = family === 'small' ? 'שווי התיק' : 'LiveStocks';
    const header = elements.find(node => node.horizontal && texts(node).some(t => t.includes('עכשיו')));
    const headerItems = header?.children.map(child => child.flexible ? 'spacer' : texts(child).join(' ')) ?? [];
    const time = headerItems.findIndex(t => t.includes('עכשיו'));
    const spacer = headerItems.indexOf('spacer', time + 1);
    check(time >= 0 && spacer > time && headerItems.findIndex(t => t.includes(brand)) > spacer,
      true, `${family}: update time should sit left of the right-aligned header`);

    if (family === 'small') continue;
    const gap = labels.indexOf('פער מהיעד');
    const net = labels.findIndex(t => t.includes('נטו'));
    if (family === 'medium') {
      check(net >= 0 && gap > net && labels.indexOf('$1,000') > gap,
        true, 'medium: stacked net and gap metrics belong to the left of portfolio value');
      continue;
    }
    check(gap >= 0 && net > gap, true, `${family}: gap should sit left of net profit`);

    const ring = labels.indexOf('20%');
    check(ring >= 0 && labels.indexOf('$1,000') > ring,
      true, `${family}: concentration belongs to the left of the portfolio value`);

    // Only daily rows use signed dollar amounts. The same ticker can also have
    // separate links in the concentration ring and the largest-holdings panel.
    const rows = elements.filter(node => node.url?.startsWith(`${HOST}/stock/`))
      .map(node => ({ url: node.url, cells: texts(node).map(visible) }))
      .filter(({ cells }) => cells.some(t => /^[+−]\$/.test(t)));
    if (family === 'large') {
      check(rows.map(row => row.url.split('/').at(-1)).join(','), 'EEE,BBB,CCC,AAA',
        'large: show the four largest daily contributions by absolute amount');
    }
    check(rows.length > 0, true, `${family}: daily rows missing`);
    for (const { url, cells } of rows) {
      const ticker = url.split('/').at(-1);
      const amount = cells.findIndex(t => /^[+−]\$/.test(t));
      check(cells.at(-1), ticker, `${family}: ${ticker} should be at the right edge of its row`);
      check(amount >= 0 && amount < cells.length - 1, true, `${family}: amount should precede ${ticker}`);
      if (family === 'large') {
        const percent = cells.findIndex(t => t.endsWith('%'));
        check(percent >= 0 && percent < amount, true, `large: percent should be left of ${ticker}'s amount`);
      }
    }
  }
}

async function regressionTests() {
  let assertions = 0, renders = 0;
  const check = (actual, expected, message) => {
    assert.equal(actual, expected, message);
    assertions++;
  };
  const render = async (payload, options) => {
    const result = await run(payload, options);
    renders++;
    return result;
  };
  const families = ['small', 'medium', 'large', 'extraLarge'];
  const currencies = ['ILS', 'USD'];

  for (const currency of currencies) {
    const key = currency === 'ILS' ? 'Ils' : 'Usd';
    const symbol = currency === 'ILS' ? '₪' : '$';
    const base = currency === 'ILS' ? 187 : 60;
    const { api, model } = await render(fixture, { currency });
    check(model.forecastGap, base);
    check(model.pnl, currency === 'ILS' ? 321 : 100);
    check(model.historyIncomplete, false);
    check(model.commissionIncomplete, false);
    for (const [amount, expected] of [
      [321, `+${symbol}321`], [-321, `−${symbol}321`], [0, `${symbol}0`],
      [9999, `+${symbol}9,999`], [12300, `+${symbol}12.3K`], [-1500000, `−${symbol}1.5M`],
      [1700000000, `+${symbol}1.7B`],
      [-0.2, `−${symbol}0.20`], [0.01, `+${symbol}0.01`], [-0.001, `${symbol}0`],
    ]) {
      check(visible(api.cash(amount, true, true)), expected);
    }
    check(visible(api.cash(12300, false, false)), `${symbol}12,300`);

    // Authoritative reported amounts win, including zero. Derive missing gaps in the selected currency only.
    const exact = structuredClone(fixture);
    const gapField = `totalForecastGap${key}`;
    const targetField = `totalProjectedPnL${key}`;
    const netField = `totalNetPnL${key}`;
    for (const [amount, label] of [[-25, 'מתחת ליעד'], [-0.2, 'מתחת ליעד'], [0, 'בדיוק ביעד'], [0.01, 'מעל היעד'], [25, 'מעל היעד']]) {
      exact.summary[gapField] = amount;
      const out = await render(exact, { currency });
      check(out.model.forecastGap, amount);
      check(api.gapLabel(amount), label);
      check(out.rendered.some(t => t.includes(label)), true);
    }
    delete exact.summary[gapField];
    check(api.normalize(exact).forecastGap, base);
    for (const bad of [null, '', NaN, Infinity, 'bad']) {
      exact.summary[gapField] = bad;
      check(api.normalize(exact).forecastGap, base);
    }
    exact.summary[targetField] = null;
    check(api.normalize(exact).forecastGap, null);
    check(api.gapLabel(null), 'אין נתון יעד');
    exact.summary[targetField] = 0;
    exact.summary[netField] = 0;
    check(api.normalize(exact).forecastGap, 0);
    exact.summary[netField] = null;
    check(api.normalize(exact).forecastGap, null);
    exact.summary[gapField] = '12.5';
    check(api.normalize(exact).forecastGap, 12.5);
    check(api.gapLabel(12.5), 'מעל היעד');
    const noFx = structuredClone(fixture);
    delete noFx.usdToIlsRate;
    check(api.normalize(noFx).forecastGap, base);
    check(api.normalize(noFx).pnl, model.pnl);
    check(api.normalize(noFx).daily, currency === 'ILS' ? null : 4);
  }

  const noBasisDate = structuredClone(fixture);
  noBasisDate.stocks[0].currentPnLIls = null;
  check((await render(noBasisDate)).model.stocks[0].pnl, null);
  const noIls = { ...fixture, summary: { totalNetPnLUsd: 100, totalProjectedPnLUsd: 40, totalForecastGapUsd: 60 }, stocks: [] };
  const missing = await render(noIls);
  check(missing.model.forecastGap, null);
  check(missing.model.pnl, null);
  check(missing.rendered.some(t => t.includes('לא זמין')), true);

  for (const family of families) for (const currency of currencies) for (const mode of ['value', 'pnl']) for (const cached of [false, true]) {
    const out = await render(fixture, { family, currency, mode, offline: cached, cached });
    const label = `${family} ${currency} ${mode} ${cached ? 'cached' : 'live'}`;
    for (const expected of ['פער מהיעד', 'נטו', 'מעל היעד', currency === 'ILS' ? '₪3,700' : '$1,000', currency === 'ILS' ? '+₪321' : '+$100', currency === 'ILS' ? '+₪187' : '+$60']) {
      check(out.rendered.some(t => visible(t).includes(expected)), true, `${label} is missing ${expected}`);
    }
    check(out.rendered.some(t => t.includes('שמור')), cached);
    check(out.widget.url, `${HOST}/`);
    if (family === 'large' || family === 'extraLarge') {
      check(links(out.widget).includes(`${HOST}/stock/AAA`), true, `${label} stock link absent`);
    }
  }

  for (const family of families) {
    const offline = await render(fixture, { family, offline: true });
    check(offline.rendered.includes('לא ניתן לטעון את התיק'), true);
    // One missing quote invalidates portfolio movement but preserves known stock movement and current value.
    const partial = structuredClone(fixture);
    partial.stocks.push({ ...partial.stocks[0], symbol: 'BBB', dailyChange: null });
    const out = await render(partial, { family, currency: 'USD' });
    check(out.model.daily, null);
    check(out.model.dailyPercent, null);
    check(out.model.ranked[0].daily, 4);
    check(out.model.ranked[1].daily, null);
    check(out.model.known, 1);
    check(out.model.value, 1000);
    check(out.rendered.some(t => t.includes('אין נתון מלא')), true);
    partial.stocks[0].dailyChange = null;
    const unavailable = await render(partial, { family, currency: 'USD' });
    check(unavailable.model.known, 0);
    if (family === 'large' || family === 'extraLarge') {
      check(unavailable.rendered.includes('שווי ההחזקות'), true);
      check(unavailable.rendered.some(t => visible(t) === '$200'), true);
    }
    partial.stocks.forEach(stock => { stock.dailyChange = 0; });
    const flat = await render(partial, { family, currency: 'USD' });
    check(flat.model.daily, 0);
    check(flat.model.dailyPercent, 0);
    check(flat.rendered.some(t => t.includes('אין נתון מלא')), false);
    check(flat.rendered.some(t => t.includes('0.0%')), true);
  }

  for (const [field, reason] of [
    ['completeTransactionHistory', 'היסטוריה חלקית'],
    ['completeCommissionHistory', 'חסרות עמלות'],
  ]) {
    const incomplete = structuredClone(fixture);
    incomplete.dataQuality = { [field]: false };
    for (const key of ['Ils', 'Usd']) for (const metric of ['totalNetPnL', 'totalProjectedPnL', 'totalForecastGap']) {
      incomplete.summary[metric + key] = null;
    }
    for (const family of families) for (const mode of ['value', 'pnl']) {
      const out = await render(incomplete, { family, mode });
      const label = `${family} ${mode} ${field}`;
      check(out.model.historyIncomplete, field === 'completeTransactionHistory');
      check(out.model.commissionIncomplete, field === 'completeCommissionHistory');
      check(out.model.pnl, null);
      check(out.model.forecastGap, null);
      check(out.model.value, 3700);
      check(out.rendered.some(t => t.includes(reason)), true, `${label}: missing reason`);
      const unavailable = out.rendered.join(' ').match(/לא זמין/g) ?? [];
      check(unavailable.length >= 2, true, `${label}: P/L and target gap must both display unavailable`);
      check(out.rendered.some(t => /בדיוק ביעד|מעל היעד|מתחת ליעד/.test(t)), false);
    }
  }

  const preview = await render(fixture, { family: null, runsInWidget: false, alerts: [{ choice: 0 }] });
  check(preview.widget.preview, 'large', 'Preview the full iPhone layout inside Scriptable');
  check(preview.rendered.includes('השפעה יומית'), true);
  await checkHebrewLayout(families, render, check);
  console.log(`PASS ${assertions} assertions, ${renders} mocked widget renders including RTL layout, currency, cache, data-quality and daily-change scenarios.`);
}
module.exports={run,fixture,TOKEN,HOST,fingerprint,links};
if(require.main===module)regressionTests().catch(e=>{console.error(e);process.exit(1)});
