/* Buyer document slots (ID / proof of income up to 3 each) + optional description on every document. Run: node --test doc-slots.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const nodeModule = require('node:module');

const D = require('./doc-slots.js');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

/* ---------- client rules (doc-slots.js) ---------- */
test('ID and income start with one slot and the + stops at 3', () => {
  const st = {}, k = D.slotKey('o1', '', 'ID');
  assert.deepEqual(D.drafts(st, k, 0), ['']);            // 1 slot by default
  assert.equal(D.canAdd(st, k, 0), true);
  assert.equal(D.add(st, k, 0), true);                    // 2
  assert.equal(D.add(st, k, 0), true);                    // 3
  assert.equal(D.drafts(st, k, 0).length, 3);
  assert.equal(D.canAdd(st, k, 0), false);                // + hidden at 3
  assert.equal(D.add(st, k, 0), false);
  assert.equal(D.drafts(st, k, 0).length, 3);
});

test('uploaded files count toward the 3 and keep their slot 1', () => {
  const st = {}, k = 'o|u|INCOME';
  assert.deepEqual(D.drafts(st, k, 1), []);               // one uploaded: no empty slot until + is pressed
  assert.equal(D.canAdd(st, k, 1), true);
  D.add(st, k, 1); D.add(st, k, 1);
  assert.equal(D.drafts(st, k, 1).length, 2);             // 1 uploaded + 2 empty = 3
  assert.equal(D.canAdd(st, k, 1), false);
  assert.equal(D.canAdd(st, k, 3), false);                // three uploaded: no more
  assert.deepEqual(D.drafts({ [k]: ['', ''] }, k, 3), []); // stale drafts are trimmed to the limit
  assert.equal(D.canAdd({}, k, [{}, {}]), true);          // arrays of files work as counts
});

test('an empty slot can be removed before saving; the last slot of an empty type stays', () => {
  const st = {}, k = 'o||ID';
  assert.equal(D.canRemove(st, k, 0), false);             // only slot, nothing uploaded
  assert.equal(D.remove(st, k, 0, 0), false);
  D.add(st, k, 0);
  assert.equal(D.canRemove(st, k, 0), true);
  D.setDescription(st, k, 1, "Spouse's ID", 0);
  assert.equal(D.remove(st, k, 0, 0), true);
  assert.deepEqual(D.drafts(st, k, 0), ["Spouse's ID"]);  // the other slot keeps what was typed
  assert.equal(D.canRemove(st, k, 1), true);              // with one uploaded, an empty slot can go
  assert.equal(D.remove(st, k, 0, 1), true);
  assert.deepEqual(D.drafts(st, k, 1), []);
  assert.equal(D.remove(st, k, 5, 1), false);
});

test('a slot that uploaded is dropped from the drafts', () => {
  const st = { k: ['a', 'b'] };
  D.uploadedFrom(st, 'k', 0);
  assert.deepEqual(st.k, ['b']);
  D.uploadedFrom(st, 'missing', 0);
  assert.deepEqual(st.missing, []);
});

test('descriptions are optional, trimmed and capped at 120', () => {
  assert.equal(D.cleanDescription(undefined), '');
  assert.equal(D.cleanDescription(null), '');
  assert.equal(D.cleanDescription('  Paystub   Nov\n2026 '), 'Paystub Nov 2026');
  assert.equal(D.cleanDescription('x'.repeat(300)).length, 120);
  assert.equal(D.describe({ desc: "Spouse's ID" }), "Spouse's ID");
  assert.equal(D.describe({ description: 'Bank statement' }), 'Bank statement');
  assert.equal(D.describe({ name: 'old.pdf' }), '');       // existing files: missing description = empty
  assert.equal(D.describe(null), '');
});

test('existing single ID / income docs show as slot 1', () => {
  const oldPerson = { ID: { docId: 'a' }, INCOME: [{ docId: 'b' }] };
  assert.deepEqual(D.filesOf(oldPerson, 'ID').map(f => f.docId), ['a']);
  assert.deepEqual(D.filesOf(oldPerson, 'INCOME').map(f => f.docId), ['b']);
  const newPerson = { ID: { docId: 'z' }, IDS: [{ docId: 'y' }, { docId: 'z' }], INCOME: [] };
  assert.deepEqual(D.filesOf(newPerson, 'ID').map(f => f.docId), ['y', 'z']);
  assert.deepEqual(D.filesOf(null, 'ID'), []);
  assert.deepEqual(D.filesOf({}, 'INCOME'), []);
});

/* ---------- server rules (extracted from the Edge Function source) ---------- */
function loadServer() {
  const src = read('supabase/functions/api/index.ts');
  const a = src.indexOf('// doc-slots:begin'), b = src.indexOf('// doc-slots:end');
  assert.ok(a > 0 && b > a, 'doc-slots markers present');
  const js = nodeModule.stripTypeScriptTypes(src.slice(a, b));
  const ctx = { out: {} };
  vm.createContext(ctx);
  vm.runInContext(js + '\nout.api={DOC_SLOT_MAX,DOC_DESC_MAX,cleanDocDescription,applyDocSlot,removeDocSlot,restoreDocSlot};', ctx);
  return ctx.out.api;
}
const SV = loadServer();
const ev = (docId, slot, o = {}) => Object.assign({ docId, slot, name: docId + '.pdf', at: '2026-12-04T10:00:0' + docId.length + 'Z', role: 'CLIENT', for: 'u1', by: 'u1' }, o);
const ids = a => Array.from(a, f => f.docId);
const fresh = () => ({ ID: null, IDS: [], INCOME: [] });

test('server: limits match the client', () => {
  assert.equal(SV.DOC_SLOT_MAX, D.MAX);
  assert.equal(SV.DOC_DESC_MAX, D.DESC_MAX);
  assert.equal(SV.cleanDocDescription('  a \n b '), 'a b');
  assert.equal(SV.cleanDocDescription('y'.repeat(500)).length, 120);
  assert.equal(SV.cleanDocDescription(undefined), '');
});

test('server: a buyer can keep several IDs (multi) and ID stays the newest', () => {
  const s = fresh();
  SV.applyDocSlot(s, ev('a', 'ID', { multi: true, desc: 'My ID' }));
  SV.applyDocSlot(s, ev('bb', 'ID', { multi: true, desc: "Spouse's ID" }));
  SV.applyDocSlot(s, ev('ccc', 'ID', { multi: true }));
  assert.deepEqual(ids(s.IDS), ['a', 'bb', 'ccc']);
  assert.equal(s.ID.docId, 'ccc');
  assert.equal(s.IDS[1].desc, "Spouse's ID");
  assert.equal(s.IDS[2].desc, '');
});

test('server: Replace and events written before v60 still replace the ID', () => {
  const s = fresh();
  SV.applyDocSlot(s, ev('a', 'ID', { multi: true }));
  SV.applyDocSlot(s, ev('bb', 'ID', { multi: true }));
  SV.applyDocSlot(s, ev('ccc', 'ID', { multi: true, replace: true }));
  assert.deepEqual(ids(s.IDS), ['ccc']);
  const old = fresh();
  SV.applyDocSlot(old, ev('a', 'ID'));                     // no multi flag: old behavior
  SV.applyDocSlot(old, ev('bb', 'ID'));
  assert.deepEqual(ids(old.IDS), ['bb']);
  assert.equal(old.ID.docId, 'bb');
  assert.equal(old.IDS[0].desc, '');                       // missing description = empty
});

test('server: income files append, Replace starts over', () => {
  const s = fresh();
  SV.applyDocSlot(s, ev('a', 'INCOME', { desc: 'Paystub Nov 2026' }));
  SV.applyDocSlot(s, ev('bb', 'INCOME'));
  assert.deepEqual(ids(s.INCOME), ['a', 'bb']);
  assert.equal(s.INCOME[0].desc, 'Paystub Nov 2026');
  SV.applyDocSlot(s, ev('ccc', 'INCOME', { replace: true }));
  assert.deepEqual(ids(s.INCOME), ['ccc']);
});

test('server: a set loaded from before v60 (ID only, no IDS) keeps its ID as slot 1', () => {
  const s = { ID: { docId: 'old', name: 'old.pdf', at: '2026-11-26T00:00:00Z' }, INCOME: [] };
  SV.applyDocSlot(s, ev('new', 'ID', { multi: true }));
  assert.deepEqual(ids(s.IDS), ['old', 'new']);
});

test('server: soft delete and restore keep every other ID', () => {
  const s = fresh();
  SV.applyDocSlot(s, ev('a', 'ID', { multi: true }));
  SV.applyDocSlot(s, ev('bb', 'ID', { multi: true, desc: 'Spouse' }));
  SV.applyDocSlot(s, ev('x', 'INCOME'));
  const r = SV.removeDocSlot(s, 'bb');
  assert.equal(r.slot, 'ID');
  assert.deepEqual(ids(s.IDS), ['a']);
  assert.equal(s.ID.docId, 'a');
  assert.equal(SV.removeDocSlot(s, 'nope'), null);
  SV.restoreDocSlot(s, 'ID', r.hit);
  assert.deepEqual(ids(s.IDS), ['a', 'bb']);
  assert.equal(s.IDS[1].desc, 'Spouse');
  const r2 = SV.removeDocSlot(s, 'x');
  assert.equal(r2.slot, 'INCOME');
  assert.equal(s.INCOME.length, 0);
});

/* ---------- wiring ---------- */
test('server wiring: cap check, description saved best-effort, no unique/RLS change', () => {
  const api = read('supabase/functions/api/index.ts');
  assert.match(api, /async function docSlotFull/);
  assert.match(api, /await docSlotFull\(me, b, lang\);\n  const path/);                 // at init
  assert.match(api, /try \{ await docSlotFull\(me, b, lang\); \} catch \(e\) \{ await db\.storage/); // and again at save time
  assert.match(api, /"max_docs"/);
  assert.match(api, /await db\.from\("documents"\)\.update\(\{ description \}\)/);
  assert.match(api, /description, size, mimeType: mime, hasFile: true/);              // returned to the client / kv
  assert.match(api, /desc: cleanDocDescription\(desc\), multi: slot === "ID" && multi === true, replace: !!replace/);
  assert.match(api, /IDS: s0\.IDS \|\| \(s0\.ID \? \[s0\.ID\] : \[\]\)/);              // docPeople lists every ID
  // listing the doc table must not break before the migration: description is read in its own best-effort query
  assert.doesNotMatch(api, /select\("id,listing_id,category,file_name,data_url,storage_path,created_at,description"\)/);
});

test('migration is additive, bounded, and has a rollback', () => {
  const up = read('supabase/migrations/20261204120000_document_description.sql');
  const down = read('supabase/rollback/20261204120000_document_description_rollback.sql');
  assert.match(up, /add column if not exists description text/);
  assert.match(up, /char_length\(description\) <= 120/);
  assert.doesNotMatch(up.replace(/^--.*$/gm, ''), /drop (table|column|policy)|disable row level|create policy|delete from/i);
  assert.match(down, /drop column if exists description/);
});

test('app wiring: script is loaded before tours.js on every page; uploads send description + multi', () => {
  for (const f of ['app.html', 'index.html', '404.html']) {
    const h = read(f);
    assert.ok(h.indexOf('doc-slots.js') > 0 && h.indexOf('doc-slots.js') < h.indexOf('tours.js'), f);
  }
  const tours = read('tours.js'), ui = read('app-ui.js');
  assert.match(tours, /data-dadd=/);
  assert.match(tours, /data-dremove=/);
  assert.match(tours, /multi:!!key/);
  assert.match(tours, /Agregar otro/);
  assert.match(tours, /Description \(optional\)/);
  assert.match(ui, /function docDescHtml/);
  assert.match(ui, /docDescHtml\(d\)/);
});

/* ---------- uploadDocument sends the description ---------- */
function loadState(fetchImpl) {
  const store = {};
  function XHR(){
    this.upload = { onprogress: null };
    this.status = 0;
  }
  XHR.prototype.open = function(method, url){ this._url = url; this._method = method; };
  XHR.prototype.setRequestHeader = function(){};
  XHR.prototype.send = function(body){
    const xhr = this;
    const total = (body && body.size) || 1;
    if (xhr.upload.onprogress) xhr.upload.onprogress({ lengthComputable: true, loaded: total, total });
    xhr.status = 200;
    if (xhr.onload) xhr.onload();
  };
  XHR.prototype.abort = function(){ if (this.onabort) this.onabort(); };
  const sandbox = {
    console,
    localStorage: { getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } },
    sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    navigator: { languages: ['en-US'], language: 'en-US' },
    document: { documentElement: { lang: '' } },
    Intl, Date, setTimeout, clearTimeout, fetch: fetchImpl, URLSearchParams, encodeURIComponent, decodeURIComponent,
    XMLHttpRequest: XHR, AbortController
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read('i18n.js'), sandbox, { filename: 'i18n.js' });
  vm.runInContext(read('app-state.js'), sandbox, { filename: 'app-state.js' });
  return sandbox.AppState;
}

test('uploadDocument: description + multi reach the server; cancelling the dialog uploads nothing', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url: String(url), body: opts && opts.body });
    if (String(url).startsWith('https://signed')) return { ok: true, json: async () => ({}) };
    const b = JSON.parse(opts.body);
    if (b.action === 'document_upload_init') return { ok: true, json: async () => ({ ok: true, path: 'f/1_a.pdf', signedUrl: 'https://signed/put', mime: 'application/pdf' }) };
    if (b.action === 'document_upload_done') return { ok: true, json: async () => ({ ok: true, document: { id: 'd1', docType: b.docType, name: b.name, description: b.description } }) };
    return { ok: true, json: async () => ({ ok: true }) };
  };
  const S = loadState(fetchImpl);
  S.user = { id: 'u1', role: 'BUYER' };
  S.data = S.data || {}; S.data.documents = [];
  S.save = () => {};
  const file = { name: 'id.pdf', type: 'application/pdf', size: 1000 };
  const d = await S.uploadDocument(file, { docType: 'OFFER_ID', offerId: 'o1', listingId: 'l1', description: "  Spouse's   ID ", multi: true });
  assert.equal(d.description, "Spouse's ID");
  const init = JSON.parse(calls.find(c => /document_upload_init/.test(c.body || '')).body);
  assert.equal(init.description, "Spouse's ID");
  assert.equal(init.multi, true);
  assert.equal(init.replace, false);
  // a type without its own field asks through the dialog; cancel = no upload
  const before = calls.length;
  S.askDocDescription = async () => null;
  assert.equal(await S.uploadDocument(file, { docType: 'EM_RECEIPT' }), null);
  assert.equal(calls.length, before);
  S.askDocDescription = async () => 'EM receipt';
  const e = await S.uploadDocument(file, { docType: 'EM_RECEIPT' });
  assert.equal(e.description, 'EM receipt');
  // no description at all is fine
  S.askDocDescription = async () => '';
  assert.equal((await S.uploadDocument(file, { docType: 'GENERAL' })).description, '');
});

/* ---------- rendering (tours.js) ---------- */
function loadTours(lang) {
  const S = loadState(async () => ({ ok: true, json: async () => ({}) }));
  S.lang = lang || 'en';
  S.user = { id: 'u1', role: 'BUYER', name: 'Test Buyer' };
  const listeners = [];
  const doc = { addEventListener(t, f) { listeners.push([t, f]); }, querySelectorAll() { return []; }, getElementById() { return null; }, documentElement: { lang: '' }, readyState: 'loading', createElement() { return {}; } };
  const sandbox = { console, window: null, document: doc, location: { hash: '', search: '', href: '' }, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    Intl, Date, setTimeout() {}, clearTimeout() {}, setInterval() {}, URLSearchParams, encodeURIComponent, decodeURIComponent, navigator: { userAgent: '' } };
  sandbox.window = sandbox; sandbox.AppState = S; sandbox.LegacyDocSlots = D; sandbox.addEventListener = () => {}; sandbox.removeEventListener = () => {}; sandbox.dispatchEvent = () => {};
  vm.createContext(sandbox);
  vm.runInContext(read('tours.js'), sandbox, { filename: 'tours.js' });
  return { T: sandbox.LegacyTours, S };
}
const pipe = (people, o = {}) => Object.assign({ offerId: 'o1', listingId: 'l1', decision: 'PRE_APPROVED', docPeople: people, docsMissing: [] }, o);
const person = (o = {}) => Object.assign({ userId: 'u1', name: 'Test Buyer', kind: 'CLIENT', ID: null, IDS: [], INCOME: [], missing: ['ID', 'INCOME'] }, o);
const count = (html, re) => (html.match(re) || []).length;

test('render: a buyer with nothing uploaded sees one ID slot and one income slot, each with a description field and a +', () => {
  const { T } = loadTours('en');
  const html = T.docSlotsBox(pipe([person()]), 'CLIENT');
  assert.equal(count(html, /data-tslot="ID"/g), 1);
  assert.equal(count(html, /data-tslot="INCOME"/g), 1);
  assert.equal(count(html, /class="ds-desc-in"/g), 2);
  assert.equal(count(html, /data-dadd=/g), 2);
  assert.equal(count(html, /data-dremove=/g), 0);       // the only slot cannot be removed
  assert.match(html, /Add another \(1\/3\)/);
  assert.match(html, /Description \(optional\)/);
});

test('render: existing single ID and income files show as slot 1 with + still available', () => {
  const { T } = loadTours('en');
  const p = pipe([person({ ID: { docId: 'a', name: 'drivers-license.pdf', desc: '' }, IDS: undefined, INCOME: [{ docId: 'b', name: 'paystub.pdf' }] })]);
  const html = T.docSlotsBox(p, 'CLIENT');
  assert.match(html, /data-opendoc="a"/);
  assert.match(html, /data-opendoc="b"/);
  assert.equal(count(html, /data-tslot="ID" data-trepl="0" data-dkey/g), 0);   // 1 uploaded: no empty slot until + is pressed
  assert.match(html, /Add another \(1\/3\)/);
  assert.equal(count(html, /data-trepl="1"/g), 2);      // Replace all still works for both
});

test('render: at 3 files the + is gone and the file descriptions show', () => {
  const { T } = loadTours('en');
  const ids = ['a', 'b', 'c'].map((x, i) => ({ docId: x, name: x + '.pdf', desc: i === 1 ? "Spouse's ID" : '' }));
  const inc = ['d', 'e', 'f'].map(x => ({ docId: x, name: x + '.pdf', desc: x === 'd' ? 'Paystub Nov 2026' : '' }));
  const html = T.docSlotsBox(pipe([person({ ID: ids[2], IDS: ids, INCOME: inc })], { docsUploadedAt: '2026-12-04T10:00:00Z', docSlots: { ID: ids[2], IDS: ids, INCOME: inc } }), 'CLIENT');
  assert.equal(count(html, /data-dadd=/g), 0);
  assert.equal(count(html, /Up to 3 files\./g), 2);
  assert.equal(count(html, /class="ds-desc-in"/g), 0);
  assert.match(html, /· Spouse&#39;s ID/);
  assert.match(html, /· Paystub Nov 2026/);
});

test('render: pressing + adds an empty slot (with ✕) and the description is escaped', () => {
  const { T } = loadTours('es');
  const key = D.slotKey('o1', '', 'INCOME');
  // drive the same state the click handler uses through the exported rules
  const st = {};
  D.add(st, key, 0);
  assert.equal(D.drafts(st, key, 0).length, 2);
  const html = T.docSlotsBox(pipe([person({ INCOME: [{ docId: 'x', name: 'x.pdf', desc: '<img onerror=1>' }] })]), 'CLIENT');
  assert.doesNotMatch(html, /<img onerror/);
  assert.match(html, /&lt;img onerror=1&gt;/);
  assert.match(html, /Agregar otro/);                    // Spanish
});

test('render: agent / admin view shows descriptions and uploads for the buyer with the same slots', () => {
  const { T } = loadTours('en');
  const p = pipe([person({ userId: 'u2', name: 'Buyer Two', ID: { docId: 'a', name: 'a.pdf', desc: 'Passport' }, IDS: [{ docId: 'a', name: 'a.pdf', desc: 'Passport' }], INCOME: [] })]);
  const html = T.docSlotsBox(p, 'AGENT');
  assert.match(html, /· Passport/);
  assert.match(html, /data-tfor="u2"/);
  assert.match(html, /Upload proof for the buyer/);
  assert.match(html, /data-tdocdel="a"/);                // agents can still remove a buyer's file
  const seller = T.docSlotsBox(p, 'SELLER');
  assert.match(seller, /· Passport/);
  assert.doesNotMatch(seller, /data-dadd=/);             // the seller never uploads
});
