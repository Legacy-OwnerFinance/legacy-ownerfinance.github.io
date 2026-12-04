/* Document-deadline extension + "Reanudar oferta" fix. Run: node --test docs-extension.test.js
   Backend helpers and pipelineOf are cut out of supabase/functions/api/index.ts (types stripped) and run in a vm;
   the front end (tours.js) runs in a vm with a tiny fake DOM. No network, no database. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { stripTypeScriptTypes } = require('node:module');

/* ---------------- backend pieces ---------------- */
const TS = fs.readFileSync(path.join(__dirname, 'supabase/functions/api/index.ts'), 'utf8');
function between(a, b) {
  const i = TS.indexOf(a), j = TS.indexOf(b, i + 1);
  assert.ok(i >= 0 && j > i, 'markers found: ' + a);
  return TS.slice(i, j);
}
function loadBackend() {
  const code = [
    'const TOUR_OFFER_DOC_HOURS = 12;',
    TS.match(/const OFFER_DEPOSIT_HOURS = 72[^\n]*/)[0],
    TS.match(/const VOID_GRACE_HOURS = 48;[^\n]*/)[0],
    TS.match(/const DEAD_TABLE_STATUS = [^\n]*/)[0],
    between('function deadReasonOf(', '// A showing is dead when'),
    between('// DOCS-EXT-BEGIN', '// DOCS-EXT-END'),
    between('function pipelineOf(', 'async function sellersFor('),
  ].join('\n');
  const js = stripTypeScriptTypes(code);
  const sb = { Date, Math, Number, String, Array, Object, Set, Map, Intl, JSON, console };
  vm.createContext(sb);
  vm.runInContext(js + '\nthis.api={parseExtHours,foldDocsExt,docsExtNewDue,docsExtEligible,pipelineOf,DOCS_EXT_MAX_PER_ROUND};', sb);
  return sb.api;
}
let B;
try { B = loadBackend(); } catch (e) { console.error(e); throw e; }

const H = 3600e3;
const iso = (ms) => new Date(ms).toISOString();

test('extension hours: whole numbers from 1 to 72 only', () => {
  assert.equal(B.parseExtHours(6), 6);
  assert.equal(B.parseExtHours('12'), 12);
  assert.equal(B.parseExtHours(72), 72);
  assert.equal(B.parseExtHours(1), 1);
  for (const bad of [0, -3, 73, 100, 2.5, 'abc', '', null, undefined, NaN, Infinity]) assert.equal(B.parseExtHours(bad), null, String(bad));
});

test('new deadline counts from now when expired, and adds to the remaining time when still running', () => {
  const now = Date.parse('2026-12-04T18:00:00Z');
  assert.equal(B.docsExtNewDue(iso(now - 5 * H), now, 6), iso(now + 6 * H)); // expired: from now
  assert.equal(B.docsExtNewDue(null, now, 6), iso(now + 6 * H));
  assert.equal(B.docsExtNewDue(iso(now + 2 * H), now, 6), iso(now + 8 * H)); // 2 h left + 6 h
});

test('folding the step log: open, approved and declined requests', () => {
  const t = Date.parse('2026-12-04T12:00:00Z');
  let f = B.foldDocsExt([{ step: 'DOCS_EXT_REQUEST', hours: 6, role: 'AGENT', at: iso(t) }]);
  assert.equal(f.last.status, 'OPEN'); assert.equal(f.until, null); assert.equal(f.count, 1);
  f = B.foldDocsExt([
    { step: 'DOCS_EXT_REQUEST', hours: 6, role: 'AGENT', at: iso(t) },
    { step: 'DOCS_EXT_REJECT', note: 'no', at: iso(t + H) },
  ]);
  assert.equal(f.last.status, 'REJECTED'); assert.equal(f.until, null); assert.equal(f.last.answerNote, 'no');
  f = B.foldDocsExt([
    { step: 'DOCS_EXT_REQUEST', hours: 6, role: 'CLIENT', at: iso(t) },
    { step: 'DOCS_EXT_APPROVE', hours: 6, until: iso(t + 7 * H), at: iso(t + H) },
    { step: 'DOCS_EXT_REQUEST', hours: 3, role: 'AGENT', at: iso(t + 8 * H) },
  ]);
  assert.equal(f.count, 2); assert.equal(f.last.status, 'OPEN'); assert.equal(f.until, iso(t + 7 * H));
  // an answer with no open request is ignored
  f = B.foldDocsExt([{ step: 'DOCS_EXT_APPROVE', until: iso(t), at: iso(t) }]);
  assert.equal(f.count, 0); assert.equal(f.until, null);
});

// Offer pre-approved at T0 (12 h documents clock, 72 h deposit clock).
const T0 = Date.now() - 13 * H; // 13 h ago: the documents clock has run out
function pipeline(events, d) {
  const row = Object.assign({ offer_id: 'o1', listing_id: 'l1', tour_id: null, created_at: iso(T0 - H), docs_uploaded_at: null, invalidated_at: null }, d || {});
  return B.pipelineOf(row, { offerPrice: 22000000, downPayment: 500000, monthlyPayment: 180000, status: 'SUBMITTED' }, events);
}
const preapprove = { step: 'PREAPPROVE', at: iso(T0) };
const voidDocs = { step: 'VOID', reason: 'DOCS', prevStatus: 'SUBMITTED', at: iso(T0 + 12 * H + 60e3) };

test('a voided (documents) offer can ask for more time; pre-approval and deposit clock stay', () => {
  const p = pipeline([preapprove, voidDocs], { invalidated_at: voidDocs.at });
  assert.equal(p.invalidatedAt, voidDocs.at);
  assert.equal(p.voidReason, 'DOCS');
  assert.equal(p.decision, 'PRE_APPROVED');
  assert.equal(p.docsExtEligible, true);
  assert.equal(p.docsExt, null);
});

test('requests are not allowed for deposit voids, declined/denied/archived offers, uploaded docs, or past the deposit clock', () => {
  const dep = pipeline([preapprove, { step: 'VOID', reason: 'DEPOSIT', at: iso(T0 + 72 * H) }], { invalidated_at: iso(T0 + 72 * H) });
  assert.equal(dep.docsExtEligible, false);
  assert.equal(pipeline([{ step: 'DENY', at: iso(T0) }]).docsExtEligible, false);
  assert.equal(pipeline([preapprove, { step: 'ARCHIVE', at: iso(T0 + 13 * H) }]).docsExtEligible, false);
  assert.equal(pipeline([]).docsExtEligible, false); // not pre-approved yet
  const old = Date.now() - 80 * H; // deposit clock (72 h) is over too
  const late = B.pipelineOf({ offer_id: 'o2', listing_id: 'l1', created_at: iso(old - H), docs_uploaded_at: null, invalidated_at: iso(old + 12 * H) }, null,
    [{ step: 'PREAPPROVE', at: iso(old) }, { step: 'VOID', reason: 'DOCS', at: iso(old + 12 * H) }]);
  assert.equal(late.docsExtEligible, false);
});

test('an open request blocks a second one; a declined request leaves everything as it was', () => {
  const req = { step: 'DOCS_EXT_REQUEST', hours: 6, role: 'AGENT', at: iso(Date.now() - 60e3) };
  const open = pipeline([preapprove, voidDocs, req], { invalidated_at: voidDocs.at });
  assert.equal(open.docsExt.status, 'OPEN'); assert.equal(open.docsExt.hours, 6);
  assert.equal(open.docsExtEligible, false);
  const rej = pipeline([preapprove, voidDocs, req, { step: 'DOCS_EXT_REJECT', note: 'No', at: iso(Date.now()) }], { invalidated_at: voidDocs.at });
  assert.equal(rej.docsExt.status, 'REJECTED');
  assert.equal(rej.invalidatedAt, voidDocs.at); // still voided
  assert.equal(rej.docsDueAt, iso(T0 + 12 * H)); // deadline unchanged
  assert.equal(rej.decision, 'PRE_APPROVED');
  assert.equal(rej.docsExtEligible, true); // may ask again (max 3 per round)
});

test('only 3 requests per round', () => {
  const evs = [preapprove, voidDocs];
  for (let i = 0; i < 3; i++) { evs.push({ step: 'DOCS_EXT_REQUEST', hours: 2, role: 'AGENT', at: iso(Date.now() - (10 - 2 * i) * 60e3) }, { step: 'DOCS_EXT_REJECT', at: iso(Date.now() - (9 - 2 * i) * 60e3) }); }
  const p = pipeline(evs, { invalidated_at: voidDocs.at });
  assert.equal(p.docsExtCount, 3);
  assert.equal(p.docsExtEligible, false);
});

test('an approved extension moves the documents deadline and keeps the original pre-approval', () => {
  const now = Date.now();
  const until = iso(now + 6 * H);
  const evs = [preapprove, voidDocs,
    { step: 'DOCS_EXT_REQUEST', hours: 6, role: 'AGENT', at: iso(now - 60e3) },
    { step: 'DOCS_EXT_APPROVE', hours: 6, until, revived: true, at: iso(now) }];
  // the answer handler clears invalidated_at on the deadline row
  const p = pipeline(evs, { invalidated_at: null });
  assert.equal(p.decision, 'PRE_APPROVED');
  assert.equal(p.decisionAt, preapprove.at);
  assert.equal(p.docsDueAt, until);
  assert.equal(p.invalidatedAt, null);
  assert.equal(p.voidDue, null); // not voided again while the new deadline runs
  assert.equal(p.depositDueAt, iso(T0 + 72 * H)); // deposit clock untouched
  assert.equal(p.checklist[0].status, 'PENDING');
  assert.equal(p.docsExt.status, 'APPROVED');
});

test('after the extended deadline passes without documents the cron voids the offer again', () => {
  const past = iso(Date.now() - 60e3);
  const p = pipeline([preapprove, voidDocs, { step: 'DOCS_EXT_REQUEST', hours: 1, role: 'CLIENT', at: iso(T0 + 13 * H) }, { step: 'DOCS_EXT_APPROVE', hours: 1, until: past, revived: true, at: iso(T0 + 13 * H) }], { invalidated_at: null });
  assert.equal(p.voidDue, 'DOCS');
});

test('an approved extension on a live offer that is about to expire just adds time', () => {
  const now = Date.now(), t0 = now - 11 * H; // 1 h left
  const until = B.docsExtNewDue(iso(t0 + 12 * H), now, 6);
  const live = B.pipelineOf({ offer_id: 'o3', listing_id: 'l1', created_at: iso(t0 - H), docs_uploaded_at: null, invalidated_at: null }, null,
    [{ step: 'PREAPPROVE', at: iso(t0) }, { step: 'DOCS_EXT_REQUEST', hours: 6, role: 'AGENT', at: iso(now - 1000) }, { step: 'DOCS_EXT_APPROVE', hours: 6, until, at: iso(now) }]);
  assert.equal(live.docsDueAt, iso(t0 + 18 * H)); // 1 h remaining + 6 h
  assert.equal(live.voidDue, null);
});

test('a request keeps a voided offer visible 48 h from the request (otherwise it hides 48 h after the void)', () => {
  const longAgo = Date.now() - 60 * H;
  const v = { step: 'VOID', reason: 'DOCS', at: iso(longAgo) };
  const dead = B.pipelineOf({ offer_id: 'o4', listing_id: 'l1', created_at: iso(longAgo - 20 * H), docs_uploaded_at: null, invalidated_at: v.at }, null, [{ step: 'PREAPPROVE', at: iso(longAgo - 12 * H) }, v]);
  assert.equal(dead.dead, 'VOIDED');
  const kept = B.pipelineOf({ offer_id: 'o4', listing_id: 'l1', created_at: iso(longAgo - 20 * H), docs_uploaded_at: null, invalidated_at: v.at }, null,
    [{ step: 'PREAPPROVE', at: iso(longAgo - 12 * H) }, v, { step: 'DOCS_EXT_REQUEST', hours: 6, role: 'AGENT', at: iso(Date.now() - 60e3) }]);
  assert.equal(kept.dead, null);
});

test('API wiring: new actions, no schema change, in-app notices only (no email)', () => {
  assert.match(TS, /a === "tour_offer_docs_ext_request"\) return offerDocsExtRequest/);
  assert.match(TS, /a === "tour_offer_docs_ext_answer"\) return offerDocsExtAnswer/);
  const fn = between('async function offerDocsExtRequest', 'async function offerArchive');
  assert.ok(!/sendMail/.test(fn), 'no email in the extension flow');
  assert.match(fn, /tellSellers\(/); assert.match(fn, /tellBuyerSide\(/);
  assert.match(fn, /role !== "SELLER" && role !== "ADMIN"/); // only the owner side answers
  assert.match(fn, /role !== "AGENT" && role !== "CLIENT"/); // only the buyer side asks
  assert.equal(fs.readdirSync(path.join(__dirname, 'supabase/migrations')).filter((f) => /ext/i.test(f)).length, 0);
});

/* ---------------- front end (tours.js in a fake DOM) ---------------- */
function loadTours(opts) {
  const listeners = { click: [], submit: [] }, appended = [];
  const mk = () => {
    const el = {
      dataset: {}, _html: '', children: [], listeners: {},
      set innerHTML(v) { this._html = v; }, get innerHTML() { return this._html; },
      addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
      querySelector() { return mk(); }, querySelectorAll() { return []; }, remove() { el.removed = true; }, closest() { return null; },
      appendChild(c) { appended.push(c); return c; }, setAttribute() {}, classList: { add() {}, remove() {}, contains() { return false; } }, style: {},
    };
    return el;
  };
  const doc = { addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); }, createElement: mk, querySelector() { return null; }, querySelectorAll() { return []; }, body: { appendChild(c) { appended.push(c); return c; } }, documentElement: mk(), getElementById() { return null; } };
  const store = {};
  const alerts = [];
  const S = Object.assign({
    lang: 'es', user: { id: 'u-agent', role: 'AGENT', email: 'fer.okc94+legacytest-agent@gmail.com' }, data: { listings: [], users: [], buyerProfiles: [], agentProfiles: [] },
    isAdmin: () => false, isAgent: () => true, isInvestor: () => false, isPendingApproval: () => false, listing: () => null,
    api: async (action, body) => { S.calls.push([action, body]); if (action === 'tour_list') return opts.list; if (opts.api) return opts.api(action, body); return { ok: true }; },
    calls: [],
  }, opts.S || {});
  const sb = {
    console, Date, Math, JSON, Intl, Promise, Set, Map, Array, Object, String, Number, RegExp, Error, URLSearchParams, encodeURIComponent, decodeURIComponent, parseInt, parseFloat, isNaN,
    document: doc, location: { hash: '', search: '', pathname: '/' }, history: { replaceState() {} },
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    setTimeout: () => 0, setInterval: () => 0, clearTimeout() {}, clearInterval() {}, addEventListener() {}, removeEventListener() {},
    alert: (m) => alerts.push(m), confirm: () => { throw new Error('native confirm must not be used'); }, prompt: () => { throw new Error('native prompt must not be used'); },
    navigator: { userAgent: 'x' }, requestAnimationFrame: (f) => f(), IntersectionObserver: function () {}, matchMedia: () => ({ matches: false }),
  };
  sb.window = sb; sb.globalThis = sb; sb.AppState = S; sb.LegacyUI = { render() {}, go() {}, tab: () => 'other' };
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'tours.js'), 'utf8'), sb, { filename: 'tours.js' });
  const click = async (attrs, extra) => {
    const el = mk(); el.dataset = attrs;
    const keys = Object.keys(attrs).map((k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()));
    const ev = { target: { closest: (sel) => (keys.some((k) => String(sel).includes('[data-' + k + ']')) ? el : null) }, preventDefault() {}, stopPropagation() {} };
    for (const f of listeners.click) await f(ev);
    await new Promise((r) => setImmediate(r));
    await new Promise((r) => setImmediate(r));
    return el;
  };
  return { sb, S, click, appended, alerts, T: sb.LegacyTours };
}

const looseOffer = (over) => ({
  offerId: 'off-loose', listingId: 'l-1', dueAt: iso(Date.now()), docsUploadedAt: null, invalidatedAt: iso(Date.now() - H),
  home: { id: 'l-1', address: '100 Legacy Test Ln', city: 'Oklahoma City' },
  pipeline: Object.assign({ offerId: 'off-loose', listingId: 'l-1', decision: 'PRE_APPROVED', decisionAt: iso(Date.now() - 13 * H), invalidatedAt: iso(Date.now() - H), voidReason: 'DOCS', amount: { price: 22000000, down: 500000, monthly: 180000 }, notes: '', inspectionsChosen: false,
    docsDueAt: iso(Date.now() - H), depositDueAt: iso(Date.now() + 59 * H), voidHideAt: iso(Date.now() + 47 * H), docsExt: null, docsExtCount: 0, docsExtEligible: true, checklist: [], docsMissing: ['ID', 'INCOME'] }, over || {}),
});

const last = (h) => h.appended[h.appended.length - 1];

test('Reanudar oferta now opens for an offer without a showing (it only looked in the showings list before)', async () => {
  const h = loadTours({ list: { ok: true, tours: [], looseOffers: [looseOffer()], open: [] } });
  await h.T.refresh();
  await h.click({ tresume: 'off-loose', tlid: 'l-1' });
  assert.ok(h.appended.length >= 1, 'a dialog opened');
  assert.match(last(h).innerHTML, /tourResF/);
  assert.match(last(h).innerHTML, /Reanudar oferta/);
  assert.match(last(h).innerHTML, /value="220000"/); // price prefilled from the offer
});

test('Reanudar oferta on an unknown offer shows a message instead of doing nothing', async () => {
  const h = loadTours({ list: { ok: true, tours: [], looseOffers: [], open: [] } });
  await h.T.refresh();
  await h.click({ tresume: 'nope' });
  assert.ok(h.appended.length >= 1);
  assert.match(last(h).innerHTML, /No pudimos abrir esta oferta/);
  assert.equal(h.alerts.length, 0);
});

test('API errors show in an in-app dialog (no native alert), and delete uses an in-app confirm', async () => {
  const h = loadTours({ list: { ok: true, tours: [], looseOffers: [looseOffer()], open: [] }, api: async (a) => { throw new Error('Solo el agente puede reanudar la oferta.'); } });
  await h.T.refresh();
  await h.click({ tdxreq: 'off-loose', tdxh: '6' });
  assert.match(last(h).innerHTML, /Solo el agente puede reanudar la oferta\./);
  assert.equal(h.alerts.length, 0);
  const n = h.appended.length;
  await h.click({ tarch: 'off-loose' });
  assert.ok(h.appended.length > n);
  assert.match(last(h).innerHTML, /Eliminar oferta/); assert.match(last(h).innerHTML, /data-cyes/);
});

test('+6 horas sends a 6-hour request for that offer', async () => {
  const h = loadTours({ list: { ok: true, tours: [], looseOffers: [looseOffer()], open: [] } });
  await h.T.refresh();
  await h.click({ tdxreq: 'off-loose', tdxh: '6' });
  const c = h.S.calls.find((x) => x[0] === 'tour_offer_docs_ext_request');
  assert.deepEqual(JSON.parse(JSON.stringify(c[1])), { offerId: 'off-loose', hours: 6 });
  assert.match(last(h).innerHTML, /Solicitud enviada/);
});

test('"Otra cantidad" opens an in-app form limited to 1-72 hours', async () => {
  const h = loadTours({ list: { ok: true, tours: [], looseOffers: [looseOffer()], open: [] } });
  await h.T.refresh();
  await h.click({ tdxcustom: 'off-loose' });
  assert.match(last(h).innerHTML, /tourExtF/);
  assert.match(last(h).innerHTML, /min="1"/); assert.match(last(h).innerHTML, /max="72"/);
});

test('"Ofertas sin cita" voided card shows +6 horas, Otra cantidad, Reanudar and Eliminar; the client side has no Reanudar', async () => {
  const h = loadTours({ list: { ok: true, tours: [], looseOffers: [looseOffer()], open: [] } });
  await h.T.refresh();
  const page = h.T.view();
  assert.match(page, /Ofertas sin cita/);
  assert.match(page, /data-tdxreq="off-loose" data-tdxh="6"/);
  assert.match(page, /data-tdxcustom="off-loose"/);
  assert.match(page, /data-tresume="off-loose"/);
  assert.match(page, /data-tarch="off-loose"/);
  const c = loadTours({ S: { user: { id: 'u-client', role: 'BUYER' }, isAgent: () => false }, list: { ok: true, tours: [], followedOffers: [{ offerId: 'off-loose', listingId: 'l-1', home: { id: 'l-1', address: '100 Legacy Test Ln' }, agent: { id: 'a', name: 'Agente' }, pipeline: looseOffer().pipeline }], open: [] } });
  await c.T.refresh();
  const cp = c.T.view();
  assert.match(cp, /data-tdxreq="off-loose"/);
  assert.ok(!/data-tresume/.test(cp));
});

test('pending request: agent sees the waiting state, owner sees Aprobar / Rechazar', async () => {
  const pend = { status: 'OPEN', hours: 6, requestedAt: iso(Date.now() - 60e3), requestedRole: 'AGENT', note: '' };
  const h = loadTours({ list: { ok: true, tours: [], looseOffers: [looseOffer({ docsExt: pend, docsExtEligible: false })], open: [] } });
  await h.T.refresh();
  const box = h.T.dealBox('off-loose');
  assert.match(box, /esperando la respuesta del dueño/);
  assert.ok(!/data-tdxreq/.test(box));
  assert.ok(!/data-tdxans/.test(box));
  // the owner's dashboard lists the request under "Acción requerida", even though the offer is voided
  const sp = Object.assign({}, looseOffer({ docsExt: pend, docsExtEligible: false }).pipeline, { home: { id: 'l-1', address: '100 Legacy Test Ln', city: 'Oklahoma City' }, agent: { name: 'Agente' }, offerAt: iso(Date.now() - 20 * H) });
  const hs = loadTours({ S: { isAdmin: () => false, isAgent: () => false, user: { id: 'u-seller', role: 'INVESTOR' } }, list: { ok: true, tours: [], looseOffers: [], open: [] },
    api: async (a) => (a === 'tour_seller_panel' ? { ok: true, companies: [{ id: 'c1', name: 'Test Co' }], companyId: 'c1', offers: [sp], otherOffers: [], homes: [], showings: [], feed: [], soldYtd: 0 } : { ok: true }) });
  await hs.T.sellerReload();
  const panel = hs.T.sellerPanel();
  assert.match(panel, /data-tdxans="off-loose" data-tdxd="approve"/);
  assert.match(panel, /data-tdxans="off-loose" data-tdxd="reject"/);
  assert.match(panel, /Piden 6 horas más para los documentos/);
});

test('owner approves: sends the answer and refreshes; rejecting opens an in-app form', async () => {
  const pend = { status: 'OPEN', hours: 6, requestedAt: iso(Date.now() - 60e3), requestedRole: 'AGENT', note: '' };
  const h = loadTours({ list: { ok: true, tours: [], looseOffers: [looseOffer({ docsExt: pend, docsExtEligible: false })], open: [] } });
  await h.T.refresh();
  await h.click({ tdxans: 'off-loose', tdxd: 'approve' });
  const c = h.S.calls.find((x) => x[0] === 'tour_offer_docs_ext_answer');
  assert.deepEqual(JSON.parse(JSON.stringify(c[1])), { offerId: 'off-loose', decision: 'approve' });
  await h.click({ tdxans: 'off-loose', tdxd: 'reject' });
  assert.match(last(h).innerHTML, /tourExtR/);
});

test('English strings exist for the new flow', async () => {
  const h = loadTours({ S: { lang: 'en' }, list: { ok: true, tours: [], looseOffers: [looseOffer()], open: [] } });
  await h.T.refresh();
  const box = h.T.dealBox('off-loose');
  assert.match(box, /Need more time for the documents\?/);
  assert.match(box, /\+6 hours/); assert.match(box, /Other amount/);
});
