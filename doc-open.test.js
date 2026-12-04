/* Document-open modal and native/web routing. Run: node --test doc-open.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeDom(){
  const byId = new Map();
  function matches(el, sel){
    if(!sel) return false;
    sel = String(sel).trim();
    if(sel.startsWith('#')) return el.id === sel.slice(1);
    const parts = sel.match(/^([a-z0-9]*)(\[([^=\]]+)(?:=['"]?([^'"\]]*)['"]?)?\])?$/i);
    if(!parts) return false;
    const tag = parts[1];
    const attr = parts[3];
    const val = parts[4];
    if(tag && el.tagName !== tag.toUpperCase()) return false;
    if(!attr) return !tag?false:true;
    if(!el.hasAttribute(attr)) return false;
    if(val == null) return true;
    return el.getAttribute(attr) === val;
  }
  function walk(el, sel, many, out){
    if(matches(el, sel)){ out.push(el); if(!many) return true; }
    for(const c of el.children){ if(walk(c, sel, many, out) && !many) return true; }
    return false;
  }
  function el(tag){
    const node = {
      tagName: String(tag).toUpperCase(),
      children: [],
      parent: null,
      attrs: Object.create(null),
      listeners: Object.create(null),
      _id: '',
      _hidden: false,
      textContent: '',
      href: '',
      target: '',
      rel: '',
      type: '',
      onclick: null,
      style: { _css: '', display: '' },
    };
    Object.defineProperty(node.style, 'cssText', {
      get(){ return this._css; },
      set(v){
        this._css = String(v);
        const m = String(v).match(/display\s*:\s*([^;]+)/i);
        if(m) this.display = m[1].trim();
      }
    });
    Object.defineProperty(node, 'id', {
      get(){ return this._id; },
      set(v){ this._id = String(v||''); if(this._id) byId.set(this._id, node); }
    });
    Object.defineProperty(node, 'hidden', {
      get(){ return this._hidden; },
      set(v){
        this._hidden = !!v;
        if(this._hidden) node.attrs.hidden = '';
        else delete node.attrs.hidden;
      }
    });
    node.setAttribute = function(k,v){
      this.attrs[k] = v == null ? '' : String(v);
      if(k === 'id') this.id = this.attrs[k];
      if(k === 'hidden') this.hidden = true;
      if(k === 'href') this.href = this.attrs[k];
    };
    node.getAttribute = function(k){
      if(k === 'href' && this.href && this.attrs.href == null) return this.href;
      return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
    };
    node.hasAttribute = function(k){ return Object.prototype.hasOwnProperty.call(this.attrs, k) || (k==='href' && !!this.href); };
    node.removeAttribute = function(k){ delete this.attrs[k]; if(k==='hidden') this._hidden=false; };
    node.appendChild = function(c){ c.parent = this; this.children.push(c); return c; };
    node.remove = function(){
      if(!this.parent) return;
      this.parent.children = this.parent.children.filter(x => x !== this);
      this.parent = null;
      if(this._id) byId.delete(this._id);
    };
    node.querySelector = function(sel){ const o=[]; walk(this, sel, false, o); return o[0]||null; };
    node.querySelectorAll = function(sel){ const o=[]; walk(this, sel, true, o); return o; };
    node.closest = function(sel){ let n=this; while(n){ if(matches(n, sel)) return n; n=n.parent; } return null; };
    node.addEventListener = function(t, fn){ (this.listeners[t]=this.listeners[t]||[]).push(fn); };
    node.dispatchEvent = function(ev){
      ev.target = ev.target || this;
      ev.currentTarget = this;
      if(typeof this.onclick === 'function' && ev.type === 'click') this.onclick(ev);
      const list = this.listeners[ev.type]||[];
      for(const f of list) f(ev);
      if(!ev._stopped && this.parent && this.parent.dispatchEvent) this.parent.dispatchEvent(ev);
    };
    node.click = function(){
      const ev = { type:'click', target:node, preventDefault(){ this._prevented=true; }, stopPropagation(){ this._stopped=true; } };
      node.dispatchEvent(ev);
      return ev;
    };
    return node;
  }
  const documentElement = el('html');
  const body = el('body');
  documentElement.appendChild(body);
  const document = {
    documentElement,
    body,
    readyState: 'complete',
    createElement: (t) => el(t),
    getElementById: (id) => byId.get(String(id)) || null,
    addEventListener(){},
    querySelector(sel){ return body.querySelector(sel) || documentElement.querySelector(sel); }
  };
  return { document, byId, el };
}

function storage(){
  return {
    store: Object.create(null),
    getItem(k){ return Object.prototype.hasOwnProperty.call(this.store,k) ? this.store[k] : null; },
    setItem(k,v){ this.store[k]=String(v); },
    removeItem(k){ delete this.store[k]; }
  };
}

function loadApp(opts){
  opts = opts || {};
  const { document } = makeDom();
  const opens = [];
  const fetchCalls = [];
  const sandbox = {
    console,
    localStorage: storage(),
    sessionStorage: storage(),
    navigator: { language: opts.lang === 'en' ? 'en-US' : 'es-US', languages: [opts.lang === 'en' ? 'en-US' : 'es-US'] },
    location: { href: 'https://legacyownerfinance.net/app.html', hostname: 'legacyownerfinance.net', origin: 'https://legacyownerfinance.net', protocol: 'https:', pathname: '/app.html', search: '', hash: '' },
    URL, URLSearchParams, Date, Math, Number, String, Array, Object, Set, Map, JSON, Promise, parseInt, parseFloat, isNaN, isFinite, atob, btoa,
    setTimeout, clearTimeout, encodeURIComponent, decodeURIComponent,
    document,
    fetch: async (url, init) => {
      fetchCalls.push({ url, init });
      let body = {};
      try{ body = JSON.parse(init && init.body || '{}'); }catch(e){}
      if(typeof opts.fetch === 'function') return opts.fetch(url, init, body);
      if(body.action === 'document_url'){
        return { ok:true, status:200, json: async () => ({ ok:true, url: opts.docUrl || 'https://oxcgtjryfcatlwjaxier.supabase.co/storage/v1/object/sign/documents/x?token=abc', expiresIn: 120 }) };
      }
      return { ok:true, status:200, json: async () => ({}) };
    },
    window: null,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.window.open = function(url, name, specs){
    opens.push({ url:String(url||''), name, specs });
    if(typeof opts.windowOpen === 'function') return opts.windowOpen(url, name, specs, opens);
    return opts.popup || null;
  };
  if(opts.legacyNative) sandbox.LegacyNative = opts.legacyNative;
  if(opts.capacitor) sandbox.Capacitor = opts.capacitor;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'app-state.js'), 'utf8'), sandbox, { filename: 'app-state.js' });
  sandbox.AppState.lang = opts.lang || 'es';
  return { ctx: sandbox, opens, fetchCalls, document };
}

function notice(document){ return document.getElementById('doc-open-notice'); }
function visible(box){
  if(!box) return false;
  if(box.style && box.style.display === 'none') return false;
  return true;
}

test('Cerrar hides the pop-up-blocked modal even when it has inline display:flex', () => {
  const { ctx, document } = loadApp({ lang:'es' });
  ctx.AppState.showPopupBlocked('https://example.com/file.pdf');
  const box = notice(document);
  assert.ok(box);
  assert.equal(box.style.display, 'flex');
  assert.equal(box.querySelector('[data-doc-title]').textContent, 'Ventana emergente bloqueada');
  const close = box.querySelector('[data-doc-x]');
  assert.equal(close.textContent, 'Cerrar');
  close.click();
  assert.equal(box.style.display, 'none');
  assert.equal(box.hidden, true);
  assert.equal(visible(box), false);
});

test('backdrop click also closes the modal', () => {
  const { document, ctx } = loadApp({ lang:'en' });
  ctx.AppState.showPopupBlocked('https://example.com/a.pdf');
  const box = notice(document);
  assert.equal(box.querySelector('[data-doc-title]').textContent, 'Pop-up blocked');
  box.dispatchEvent({ type:'click', target:box, preventDefault(){}, stopPropagation(){} });
  assert.equal(box.style.display, 'none');
});

test('Abrir el archivo is a real link and closes the modal on the website', () => {
  const { ctx, document } = loadApp({ lang:'es' });
  const url = 'https://signed.example/doc?token=1';
  ctx.AppState.showPopupBlocked(url);
  const a = document.querySelector('[data-doc-open]');
  assert.ok(a);
  assert.equal(a.href, url);
  assert.equal(a.target, '_blank');
  assert.equal(a.textContent, 'Open the file / Abrir el archivo');
  a.click();
  assert.equal(notice(document).style.display, 'none');
});

test('on the website, a blocked window.open shows the fallback modal', async () => {
  const { ctx, document, opens } = loadApp({ lang:'es', popup:null });
  await ctx.AppState.openDocument('doc-1');
  assert.ok(opens.length >= 1);
  assert.equal(opens[0].url, '');
  const box = notice(document);
  assert.ok(box);
  assert.equal(box.style.display, 'flex');
  assert.equal(box.querySelector('[data-doc-title]').textContent, 'Ventana emergente bloqueada');
  assert.equal(document.querySelector('[data-doc-open]').href.includes('supabase.co') || document.querySelector('[data-doc-open]').href.startsWith('https://'), true);
});

test('on the website, a successful window.open never shows the fallback modal', async () => {
  const tab = { closed:false, location:{ href:'' }, document:{ open(){}, write(){}, close(){} } };
  const { ctx, document } = loadApp({
    lang:'en',
    windowOpen(url){
      if(url === '' || url === 'about:blank') return tab;
      tab.location.href = String(url);
      return tab;
    }
  });
  await ctx.AppState.openDocument('doc-2');
  assert.equal(tab.location.href.includes('supabase.co') || tab.location.href.startsWith('https://'), true);
  assert.equal(notice(document), null);
});

test('in the native app, openDocument uses the in-app browser and skips window.open', async () => {
  const inApp = [];
  const { ctx, opens, document } = loadApp({
    lang:'es',
    popup:null,
    legacyNative: {
      isNative: true,
      openInApp(url){ inApp.push(url); return Promise.resolve(true); }
    }
  });
  await ctx.AppState.openDocument('doc-3');
  assert.deepEqual(opens, []);
  assert.equal(inApp.length, 1);
  assert.match(inApp[0], /^https:\/\//);
  assert.equal(notice(document), null);
});

test('native Abrir el archivo goes through openInApp and closes the modal', async () => {
  const inApp = [];
  const { ctx, document } = loadApp({
    lang:'es',
    legacyNative: { isNative:true, openInApp(url){ inApp.push(url); return Promise.resolve(true); } }
  });
  const url = 'https://signed.example/file.jpg';
  ctx.AppState.showPopupBlocked(url);
  const ev = document.querySelector('[data-doc-open]').click();
  assert.equal(ev._prevented, true);
  assert.equal(notice(document).style.display, 'none');
  assert.deepEqual(inApp, [url]);
});

test('an expired signed URL shows the retry notice, and Cerrar dismisses it', async () => {
  const { ctx, document } = loadApp({
    lang:'es',
    fetch(url, init, body){
      if(body.action === 'document_url'){
        return { ok:true, status:200, json: async () => ({ ok:true, url:'https://example.com/x', expired:true, expiresIn:0 }) };
      }
      return { ok:true, status:200, json: async () => ({}) };
    }
  });
  await ctx.AppState.openDocument('doc-exp');
  const box = notice(document);
  assert.ok(box);
  assert.equal(box.style.display, 'flex');
  assert.equal(box.querySelector('[data-doc-title]').textContent, 'El enlace venció');
  box.querySelector('[data-doc-x]').click();
  assert.equal(box.style.display, 'none');
});
