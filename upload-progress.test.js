/* Document upload overlay (Option D) and XHR progress. Run: node --test upload-progress.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('path');
const vm = require('node:vm');
const root = __dirname;
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

function el(tag, byId){
  const node = {
    tagName: String(tag).toUpperCase(),
    children: [],
    parent: null,
    attrs: Object.create(null),
    listeners: Object.create(null),
    className: '',
    textContent: '',
    src: '',
    alt: '',
    type: '',
    href: '',
    onclick: null,
    _id: '',
    _hidden: false,
    style: { _css: '', display: '', width: '' },
  };
  Object.defineProperty(node.style, 'cssText', {
    get(){ return this._css; },
    set(v){
      this._css = String(v);
      const m = String(v).match(/display\s*:\s*([^;]+)/i);
      if (m) this.display = m[1].trim();
    }
  });
  Object.defineProperty(node, 'id', {
    get(){ return this._id; },
    set(v){ this._id = String(v || ''); if (this._id) byId.set(this._id, node); }
  });
  Object.defineProperty(node, 'hidden', {
    get(){ return this._hidden; },
    set(v){
      this._hidden = !!v;
      if (this._hidden) node.attrs.hidden = '';
      else delete node.attrs.hidden;
    }
  });
  node.setAttribute = function(k, v){
    this.attrs[k] = v == null ? '' : String(v);
    if (k === 'id') this.id = this.attrs[k];
    if (k === 'hidden') this.hidden = true;
    if (k === 'src') this.src = this.attrs[k];
  };
  node.getAttribute = function(k){
    return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
  };
  node.hasAttribute = function(k){ return Object.prototype.hasOwnProperty.call(this.attrs, k); };
  node.removeAttribute = function(k){ delete this.attrs[k]; if (k === 'hidden') this._hidden = false; };
  node.appendChild = function(c){ c.parent = this; this.children.push(c); return c; };
  node.remove = function(){
    if (!this.parent) return;
    this.parent.children = this.parent.children.filter(c => c !== this);
    this.parent = null;
  };
  function matches(el, sel){
    sel = String(sel || '').trim();
    if (sel.startsWith('#')) return el.id === sel.slice(1);
    if (sel.startsWith('.')) return (' ' + (el.className || '') + ' ').includes(' ' + sel.slice(1).split(' ')[0] + ' ');
    const attr = sel.match(/^\[([^=\]]+)\]$/);
    if (attr) return el.hasAttribute(attr[1]);
    if (/^[a-z][a-z0-9]*$/i.test(sel)) return el.tagName === sel.toUpperCase();
    return false;
  }
  function walk(el, sel, many, out){
    if (matches(el, sel)) { out.push(el); if (!many) return true; }
    for (const c of el.children) { if (walk(c, sel, many, out) && !many) return true; }
    return false;
  }
  node.querySelector = function(sel){
    const out = [];
    walk(this, sel, false, out);
    return out[0] || null;
  };
  node.querySelectorAll = function(sel){
    const out = [];
    walk(this, sel, true, out);
    return out;
  };
  node.addEventListener = function(type, fn){
    (this.listeners[type] || (this.listeners[type] = [])).push(fn);
  };
  node.click = function(){
    const ev = { preventDefault(){}, stopPropagation(){}, target: node };
    const list = this.listeners.click || [];
    list.forEach(fn => fn(ev));
    if (typeof this.onclick === 'function') this.onclick(ev);
  };
  node.focus = function(){ node._focused = true; };
  return node;
}

function makeDom(){
  const byId = new Map();
  const body = el('body', byId);
  const docEl = el('html', byId);
  const document = {
    documentElement: docEl,
    body,
    createElement(tag){ return el(tag, byId); },
    getElementById(id){ return byId.get(String(id)) || null; },
    querySelector(sel){ return body.querySelector(sel) || docEl.querySelector(sel); },
  };
  return { document, byId, body };
}

function makeXHR(opts = {}){
  function XHR(){
    this.upload = { onprogress: null };
    this.status = 0;
    this._headers = {};
    XHR.instances.push(this);
  }
  XHR.instances = [];
  XHR.puts = [];
  XHR.status = opts.status == null ? 200 : opts.status;
  XHR.hold = !!opts.hold; // wait for .finish() / .fail()
  XHR.prototype.open = function(method, url){ this._method = method; this._url = url; };
  XHR.prototype.setRequestHeader = function(k, v){ this._headers[k] = v; };
  XHR.prototype.send = function(body){
    this._body = body;
    XHR.puts.push({ method: this._method, url: this._url, headers: Object.assign({}, this._headers), body });
    const total = (body && body.size) || 0;
    this._total = total;
    if (!XHR.hold) {
      if (this.upload.onprogress && total) this.upload.onprogress({ lengthComputable: true, loaded: total, total });
      this.status = XHR.status;
      if (this.status >= 200 && this.status < 300) { if (this.onload) this.onload(); }
      else if (this.onerror) this.onerror();
    }
  };
  XHR.prototype.abort = function(){
    this._aborted = true;
    if (this.onabort) this.onabort();
  };
  XHR.prototype.progressTo = function(loaded, total){
    if (this.upload.onprogress) this.upload.onprogress({ lengthComputable: true, loaded, total: total == null ? this._total : total });
  };
  XHR.prototype.finish = function(status){
    this.status = status == null ? XHR.status : status;
    if (this.status >= 200 && this.status < 300) { if (this.onload) this.onload(); }
    else if (this.onerror) this.onerror();
  };
  return XHR;
}

function load(opts = {}){
  const { document, body } = opts.dom || { document: { documentElement: { lang: '' } }, body: null };
  if (body && !document.body) document.body = body;
  const store = {};
  const calls = [];
  const fetchImpl = opts.fetch || (async (url, o) => {
    const body = o && o.body;
    calls.push({ url: String(url), body });
    if (String(url).startsWith('https://signed')) return { ok: true, json: async () => ({}) };
    let b = {};
    try { b = JSON.parse(body || '{}'); } catch (e) {}
    if (b.action === 'document_upload_init') {
      if (opts.initDelay) await new Promise(r => setTimeout(r, opts.initDelay));
      if (opts.initFail) return { ok: true, json: async () => ({ ok: false }) };
      return { ok: true, json: async () => ({ ok: true, path: 'f/1_a.pdf', signedUrl: 'https://signed/put', mime: 'application/pdf' }) };
    }
    if (b.action === 'document_upload_done') {
      if (opts.doneFail) return { ok: true, json: async () => ({ ok: true }) };
      return { ok: true, json: async () => ({ ok: true, document: { id: 'd1', docType: b.docType || 'GENERAL', name: b.name, description: b.description } }) };
    }
    return { ok: true, json: async () => ({ ok: true }) };
  });
  const XHR = opts.XHR || makeXHR(opts.xhr || {});
  const sandbox = {
    console,
    localStorage: { getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
    sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    navigator: { languages: opts.lang === 'es' ? ['es-MX'] : ['en-US'], language: opts.lang === 'es' ? 'es-MX' : 'en-US' },
    document,
    Intl, Date, setTimeout, clearTimeout,
    fetch: fetchImpl,
    URLSearchParams, encodeURIComponent, decodeURIComponent,
    XMLHttpRequest: XHR,
    AbortController,
    matchMedia: opts.matchMedia || (() => ({ matches: !!opts.reducedMotion })),
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read('app-state.js'), sandbox, { filename: 'app-state.js' });
  const S = sandbox.AppState;
  S.lang = opts.lang || 'en';
  S.user = { id: 'u1', role: 'BUYER' };
  S.data = S.data || {};
  S.data.documents = [];
  S.save = () => {};
  S._uploadSuccessMs = opts.successMs == null ? 0 : opts.successMs;
  return { S, sandbox, XHR, calls, document };
}

const file = { name: 'talon-noviembre-2026.pdf', type: 'application/pdf', size: 3100 };

test('source: signed-URL PUT uses XHR, not fetch; overlay CSS hides with display:none', () => {
  const js = read('app-state.js');
  assert.match(js, /S\.putFileWithProgress=/);
  assert.match(js, /xhr\.upload\.onprogress/);
  assert.match(js, /new XMLHttpRequest/);
  assert.doesNotMatch(js, /fetch\(init\.signedUrl/);
  assert.match(js, /S\.hideUploadOverlay/);
  assert.match(js, /style\.display='none'/);
  const css = read('styles.css');
  assert.match(css, /#lof-upload-overlay\[hidden\]\{display:none!important\}/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /lof-up-logo/);
  for (const f of ['app.html', 'index.html', '404.html']) {
    const h = read(f);
    assert.match(h, /app-state\.js\?v=20261204up/);
    assert.match(h, /styles\.css\?v=20261204up/);
  }
});

test('putFileWithProgress: PUT to the signed URL, headers, and real %', async () => {
  const { S, XHR } = load();
  const ticks = [];
  const r = await S.putFileWithProgress('https://signed/put', file, 'application/pdf', (loaded, total) => ticks.push([loaded, total]));
  assert.equal(r.ok, true);
  assert.equal(XHR.puts.length, 1);
  assert.equal(XHR.puts[0].method, 'PUT');
  assert.equal(XHR.puts[0].url, 'https://signed/put');
  assert.equal(XHR.puts[0].headers['Content-Type'], 'application/pdf');
  assert.equal(XHR.puts[0].headers['x-upsert'], 'false');
  assert.deepEqual(ticks[ticks.length - 1], [3100, 3100]);
});

test('putFileWithProgress: abort rejects with cancelled and does not resolve', async () => {
  const XHR = makeXHR({ hold: true });
  const { S } = load({ XHR });
  const ac = new AbortController();
  const p = S.putFileWithProgress('https://signed/put', file, 'application/pdf', () => {}, ac.signal);
  assert.equal(XHR.instances.length, 1);
  ac.abort();
  await assert.rejects(p, e => e.code === 'cancelled');
  assert.equal(XHR.instances[0]._aborted, true);
});

test('uploadDocument: init → PUT with progress → done; overlay goes Preparando, %, Guardando, success, then hides', async () => {
  const dom = makeDom();
  const XHR = makeXHR({ hold: true });
  const { S, calls } = load({ dom, XHR, successMs: 0 });
  const p = S.uploadDocument(file, { docType: 'OFFER_INCOME', offerId: 'o1', listingId: 'l1', description: 'Talón nov 2026' });
  // let init finish, then hold the PUT
  await new Promise(r => setTimeout(r, 5));
  const box = dom.document.getElementById('lof-upload-overlay');
  assert.ok(box);
  assert.equal(box.style.display, 'flex');
  assert.equal(box.hidden, false);
  const title = box.querySelector('#lof-up-title');
  // after init, phase is bytes (0%)
  assert.equal(XHR.instances.length, 1);
  XHR.instances[0].progressTo(1457, 3100);
  assert.match(title.textContent, /Uploading document/);
  assert.equal(box.querySelector('.lof-up-pct').textContent, '47%');
  assert.equal(box.querySelector('.lof-up-name').textContent, 'talon-noviembre-2026.pdf');
  XHR.instances[0].finish(200);
  const d = await p;
  assert.equal(d.id, 'd1');
  assert.equal(d.description, 'Talón nov 2026');
  const actions = calls.map(c => { try { return JSON.parse(c.body).action; } catch (e) { return ''; } }).filter(Boolean);
  assert.deepEqual(actions, ['document_upload_init', 'document_upload_done']);
  assert.equal(box.hidden, true);
  assert.equal(box.style.display, 'none');
  assert.equal(box.hasAttribute('hidden'), true);
});

test('uploadDocument (ES): overlay labels are Spanish, including Cerrar and Reintentar', async () => {
  const dom = makeDom();
  const { S } = load({ dom, lang: 'es', xhr: { status: 500 }, successMs: 0 });
  const p = S.uploadDocument(file, { docType: 'GENERAL', description: '' });
  const boxed = await Promise.race([
    p.then(v => ({ type: 'done', v })),
    new Promise(r => setTimeout(() => r({ type: 'ui' }), 20))
  ]);
  assert.equal(boxed.type, 'ui');
  const box = dom.document.getElementById('lof-upload-overlay');
  assert.match(box.querySelector('#lof-up-title').textContent, /No se pudo subir/);
  assert.equal(box.querySelector('[data-up-retry]').textContent, 'Reintentar');
  assert.equal(box.querySelector('[data-up-close]').textContent, 'Cerrar');
  assert.equal(box.querySelector('[data-up-close]').hidden, false);
  assert.equal(box.querySelector('[data-up-close]').style.display, '');
  box.querySelector('[data-up-close]').click();
  const v = await p;
  assert.equal(v, null);
  assert.equal(box.style.display, 'none');
  assert.equal(box.hidden, true);
});

test('Cerrar hides the overlay even when it was shown with inline display:flex (WKWebView)', async () => {
  const dom = makeDom();
  const { S } = load({ dom, xhr: { status: 500 }, successMs: 0 });
  const p = S.uploadDocument(file, { description: '' });
  await new Promise(r => setTimeout(r, 15));
  const box = dom.document.getElementById('lof-upload-overlay');
  // Simulate the bug: inline display:flex would beat a hidden attribute alone
  box.style.display = 'flex';
  box.hidden = true;
  assert.equal(box.style.display, 'flex'); // hidden alone did not clear display
  S.hideUploadOverlay();
  assert.equal(box.style.display, 'none');
  assert.equal(box.hidden, true);
  // settle the pending error UI
  const close = box.querySelector('[data-up-close]');
  if (close) close.click();
  await p;
});

test('Cancel during the PUT aborts the XHR, skips document_upload_done, and returns null', async () => {
  const dom = makeDom();
  const XHR = makeXHR({ hold: true });
  const { S, calls } = load({ dom, XHR, successMs: 0 });
  const p = S.uploadDocument(file, { docType: 'OFFER_ID', description: 'ID' });
  await new Promise(r => setTimeout(r, 10));
  assert.equal(XHR.instances.length, 1);
  const box = dom.document.getElementById('lof-upload-overlay');
  const cancel = box.querySelector('[data-up-cancel]');
  assert.equal(cancel.hidden, false);
  cancel.click();
  assert.equal(await p, null);
  assert.equal(XHR.instances[0]._aborted, true);
  const actions = calls.map(c => { try { return JSON.parse(c.body).action; } catch (e) { return ''; } }).filter(Boolean);
  assert.deepEqual(actions, ['document_upload_init']);
  assert.equal(S.data.documents.length, 0);
  assert.equal(box.style.display, 'none');
});

test('Reintentar after a failed PUT uploads again and succeeds', async () => {
  const dom = makeDom();
  let attempt = 0;
  const XHR = makeXHR({ hold: true });
  const origSend = XHR.prototype.send;
  XHR.prototype.send = function(body){
    attempt += 1;
    this._attempt = attempt;
    return origSend.call(this, body);
  };
  const { S } = load({ dom, XHR, successMs: 0 });
  const p = S.uploadDocument(file, { docType: 'GENERAL', description: '' });
  await new Promise(r => setTimeout(r, 10));
  assert.equal(XHR.instances.length, 1);
  XHR.instances[0].finish(500); // first PUT fails (onerror/onload with bad status)
  await new Promise(r => setTimeout(r, 10));
  const box = dom.document.getElementById('lof-upload-overlay');
  const retry = box.querySelector('[data-up-retry]');
  assert.equal(retry.hidden, false);
  assert.equal(retry.textContent, 'Retry');
  retry.click();
  await new Promise(r => setTimeout(r, 10));
  assert.ok(XHR.instances.length >= 2);
  const last = XHR.instances[XHR.instances.length - 1];
  last.finish(200);
  const d = await p;
  assert.equal(d.id, 'd1');
  assert.equal(S.data.documents.length, 1);
});

test('prefers-reduced-motion uses a 0ms success pause', async () => {
  const dom = makeDom();
  const { S } = load({ dom, reducedMotion: true });
  delete S._uploadSuccessMs;
  const start = Date.now();
  const d = await S.uploadDocument(file, { description: '' });
  assert.equal(d.id, 'd1');
  assert.ok(Date.now() - start < 400);
  const box = dom.document.getElementById('lof-upload-overlay');
  assert.equal(box.style.display, 'none');
});
