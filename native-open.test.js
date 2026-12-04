/* Native URL opening (Browser plugin vs App.openUrl). Run: node --test native-open.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function el(tag){
  const node = {
    tagName: String(tag).toUpperCase(),
    children: [],
    parent: null,
    attrs: Object.create(null),
    listeners: Object.create(null),
    style: { cssText: '', display: '' },
    textContent: '',
    href: '',
    onclick: null,
    className: '',
  };
  node.setAttribute = function(k,v){ this.attrs[k] = v == null ? '' : String(v); if(k==='href') this.href=this.attrs[k]; };
  node.getAttribute = function(k){ if(k==='href') return this.href || this.attrs.href || null; return Object.prototype.hasOwnProperty.call(this.attrs,k)?this.attrs[k]:null; };
  node.hasAttribute = function(k){ return Object.prototype.hasOwnProperty.call(this.attrs,k); };
  node.appendChild = function(c){ c.parent=this; this.children.push(c); return c; };
  node.remove = function(){ if(this.parent) this.parent.children=this.parent.children.filter(x=>x!==this); };
  node.closest = function(sel){
    let n=this;
    while(n){
      if(sel === 'a[href]' && n.tagName === 'A' && (n.href || n.hasAttribute('href'))) return n;
      if(sel === 'a[data-open-external]' && n.tagName === 'A' && n.hasAttribute('data-open-external')) return n;
      n=n.parent;
    }
    return null;
  };
  node.addEventListener = function(t,fn,cap){ (this.listeners[t]=this.listeners[t]||[]).push({fn,cap:!!cap}); };
  node.querySelector = function(){ return null; };
  return node;
}

function loadNative(opts){
  opts = opts || {};
  const isNative = opts.isNative !== false;
  const browserOpens = [];
  const appOpens = [];
  const rawOpens = [];
  const body = el('body');
  const documentElement = el('html');
  documentElement.appendChild(body);
  const docListeners = [];
  const document = {
    documentElement,
    body,
    readyState: 'complete',
    documentElement,
    createElement: (t)=>el(t),
    getElementById(){ return null; },
    addEventListener(t,fn,cap){ docListeners.push({t,fn,cap:!!cap}); },
    querySelector(){ return null; },
    lang: 'es'
  };
  const location = {
    href: 'https://legacyownerfinance.net/app.html',
    hostname: 'legacyownerfinance.net',
    origin: 'https://legacyownerfinance.net',
    protocol: 'https:',
    pathname: '/app.html',
    search: '',
    hash: '',
  };
  const plugins = {
    Browser: { open: async ({url}) => { browserOpens.push(url); } },
    App: {
      openUrl: async ({url}) => { appOpens.push(url); },
      addListener: async () => {},
    }
  };
  if(opts.noBrowser) delete plugins.Browser;
  if(opts.browserFail){
    plugins.Browser = { open: async () => { throw new Error('nope'); } };
  }
  const sandbox = {
    console,
    localStorage: { getItem(){return null;}, setItem(){}, removeItem(){} },
    navigator: { onLine: true, language: 'es', share: undefined, canShare: undefined },
    location,
    URL, URLSearchParams, Date, Math, Number, String, Array, Object, JSON, Promise, setTimeout, clearTimeout,
    document,
    history: { back(){} },
    Capacitor: {
      isNativePlatform: () => isNative,
      getPlatform: () => opts.platform || 'ios',
      Plugins: plugins,
      registerPlugin(name){ return plugins[name] || null; }
    },
    window: null,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.window.open = function(url, name, specs){
    rawOpens.push({url:String(url||''), name, specs});
    return { closed:false };
  };
  sandbox.window.addEventListener = function(){};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'native.js'), 'utf8'), sandbox, { filename: 'native.js' });
  function click(a){
    const ev = { type:'click', target:a, preventDefault(){ this._prevented=true; }, stopPropagation(){ this._stopped=true; } };
    for(const l of docListeners){
      if(l.t==='click' && l.cap) l.fn(ev);
    }
    return ev;
  }
  return { ctx: sandbox, browserOpens, appOpens, rawOpens, document, location, click, el, docListeners };
}

test('LegacyNative is inactive on the website and does not patch window.open', () => {
  const { ctx, rawOpens } = loadNative({ isNative:false });
  assert.equal(ctx.LegacyNative.isNative, false);
  ctx.window.open('https://example.com/x', '_blank');
  assert.equal(rawOpens.length, 1);
  assert.equal(ctx.LegacyNative.preferSystemApp('https://www.google.com/maps/search/?api=1&query=1,2'), true);
});

test('preferSystemApp is true for Maps, WhatsApp and Google Calendar only', () => {
  const { ctx } = loadNative({ isNative:false });
  const P = ctx.LegacyNative.preferSystemApp;
  assert.equal(P('https://www.google.com/maps/search/?api=1&query=35,-97'), true);
  assert.equal(P('https://maps.apple.com/?q=OKC'), true);
  assert.equal(P('https://wa.me/15722411405'), true);
  assert.equal(P('https://calendar.google.com/calendar/render?x=1'), true);
  assert.equal(P('https://oxcgtjryfcatlwjaxier.supabase.co/storage/v1/object/sign/documents/x?token=a'), false);
  assert.equal(P('https://legacyownerfinance.net/guia/guia-owner-finance.pdf'), false);
  assert.equal(P('https://checkout.stripe.com/c/pay/cs_test'), false);
});

test('documents and other https links use the Browser plugin in the native app', async () => {
  const { ctx, browserOpens, appOpens } = loadNative();
  const url = 'https://oxcgtjryfcatlwjaxier.supabase.co/storage/v1/object/sign/documents/id.pdf?token=t';
  assert.equal(await ctx.LegacyNative.openInApp(url), true);
  assert.deepEqual(browserOpens, [url]);
  assert.deepEqual(appOpens, []);
});

test('Maps and WhatsApp use App.openUrl so the native app can open', async () => {
  const { ctx, browserOpens, appOpens } = loadNative();
  const maps = 'https://www.google.com/maps/search/?api=1&query=35.4,-97.5';
  assert.equal(await ctx.LegacyNative.openUrl(maps), true);
  assert.deepEqual(appOpens, [maps]);
  assert.deepEqual(browserOpens, []);
  const wa = 'https://wa.me/15722411405';
  assert.equal(await ctx.LegacyNative.openExternal(wa), true);
  assert.deepEqual(appOpens, [maps, wa]);
});

test('if the Browser plugin fails, documents fall back to App.openUrl', async () => {
  const { ctx, appOpens } = loadNative({ browserFail:true });
  const url = 'https://example.com/file.pdf';
  assert.equal(await ctx.LegacyNative.openInApp(url), true);
  assert.deepEqual(appOpens, [url]);
});

test('target=_blank document-like links are intercepted and opened in the Browser plugin', async () => {
  const { click, el, browserOpens, appOpens } = loadNative();
  const a = el('a');
  a.href = 'https://legacyownerfinance.net/guia/guia-owner-finance.pdf';
  a.setAttribute('href', a.href);
  a.setAttribute('target', '_blank');
  const ev = click(a);
  assert.equal(ev._prevented, true);
  await Promise.resolve();
  assert.deepEqual(browserOpens, [a.href]);
  assert.deepEqual(appOpens, []);
});

test('target=_blank Google Maps links use App.openUrl', async () => {
  const { click, el, browserOpens, appOpens } = loadNative();
  const a = el('a');
  a.href = 'https://www.google.com/maps/search/?api=1&query=1,2';
  a.setAttribute('href', a.href);
  a.setAttribute('target', '_blank');
  click(a);
  await Promise.resolve();
  assert.deepEqual(appOpens, [a.href]);
  assert.deepEqual(browserOpens, []);
});

test('window.open of a signed file URL in the native app goes to the Browser plugin, not a pop-up', async () => {
  const { ctx, browserOpens, rawOpens } = loadNative();
  const url = 'https://oxcgtjryfcatlwjaxier.supabase.co/storage/v1/object/sign/documents/x?token=z';
  const w = ctx.window.open(url, '_blank', 'noopener');
  await Promise.resolve();
  assert.equal(w.closed, false);
  assert.deepEqual(browserOpens, [url]);
  assert.equal(rawOpens.length, 0);
});

test('window.open of the in-app investor map only changes the hash, and stays in the WebView', () => {
  const { ctx, location, browserOpens, rawOpens } = loadNative();
  ctx.window.open('https://legacyownerfinance.net/app.html#investor-map', 'legacyInvestorMap');
  assert.equal(location.hash, '#investor-map');
  assert.deepEqual(browserOpens, []);
  assert.equal(rawOpens.length, 0);
});

test('blank window.open is left alone so a website-style tab open still gets a window object', () => {
  const { ctx, rawOpens, browserOpens } = loadNative();
  const w = ctx.window.open('', '_blank');
  assert.ok(w);
  assert.equal(rawOpens.length, 1);
  assert.equal(rawOpens[0].url, '');
  assert.deepEqual(browserOpens, []);
});
