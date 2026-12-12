/* "Trato cerrado" / Deal closed.
   A Pending deal can be closed with the real closing date, including a date that already passed,
   without waiting for the client + agent + seller to confirm that date.
   Run: node --test deal-closed.test.js
   No network, no database. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { stripTypeScriptTypes } = require('node:module');
const Stages = require('./deal-stages.js');

const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const TS = read('supabase/functions/api/index.ts');
const UI = read('tours.js');
function between(src, a, b) {
  const i = src.indexOf(a), j = src.indexOf(b, i + a.length);
  assert.ok(i >= 0 && j > i, 'markers found: ' + a);
  return src.slice(i, j);
}

function chicagoDay(d) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

function loadCloseDate() {
  const code = [
    'class HttpErr extends Error { constructor(status, code, msg) { super(msg || code); this.status = status; this.code = code; } }',
    'const es = (lang, a, b) => (lang === "es" ? a : b);',
    'function chicagoDayOf(d) { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(d); }',
    between(TS, '// deal-close:begin', '// deal-close:end'),
  ].join('\n');
  const sb = { Intl, Date, String, Object, Set };
  vm.createContext(sb);
  vm.runInContext(stripTypeScriptTypes(code) + '\nthis.api={closingDateForClose,canCloseDealRole,HttpErr};', sb);
  return sb.api;
}
const C = loadCloseDate();

function loadScheduler() {
  const code = [
    'class HttpErr extends Error { constructor(status, code, msg) { super(msg || code); this.status = status; this.code = code; } }',
    'const es = (lang, a, b) => (lang === "es" ? a : b);',
    between(TS, 'function tzWallMillis(', 'function preferredInstant('),
    between(TS, 'function tourStartFrom(', 'function perRequestMsg('),
  ].join('\n');
  const sb = { Intl, Date, String, Number, Object };
  vm.createContext(sb);
  vm.runInContext(stripTypeScriptTypes(code) + '\nthis.api={tourStartFrom,HttpErr};', sb);
  return sb.api;
}
const Sched = loadScheduler();

function throwsCode(fn, code) {
  try { fn(); } catch (e) { assert.equal(e.code, code); return; }
  assert.fail('expected ' + code);
}
test('the closing-date step only accepts a future time, so a closing that already happened cannot be entered there', () => {
  const past = new Date(Date.now() - 2 * 864e5);
  const ymd = chicagoDay(past);
  throwsCode(() => Sched.tourStartFrom(ymd + 'T10:00', 'en'), 'past_time');
  throwsCode(() => Sched.tourStartFrom('2026-12-11T10:00', 'es'), 'past_time');
  const propose = between(TS, 'op === "closing_propose"', 'op === "closing_approve"');
  assert.match(propose, /futureAt\(/);
  assert.match(propose, /client_first/);
  assert.match(propose, /The closing already happened/);
  assert.match(UI, /min="\$\{chicagoDay\(new Date\(\)\)\}"/);
  assert.match(TS, /p\.closing\.agreed = !!\(a\.CLIENT && a\.AGENT && a\.SELLER\)/);
});

test('Deal closed accepts the real date, including a past day, and defaults an empty date to today in Chicago', () => {
  assert.equal(C.closingDateForClose('2026-12-11'), '2026-12-11');
  assert.equal(C.closingDateForClose('2026-12-11T16:00'), '2026-12-11');
  const noon = new Date('2026-12-12T18:00:00Z');
  assert.equal(C.closingDateForClose('', noon), '2026-12-12');
  assert.equal(C.closingDateForClose(null, noon), '2026-12-12');
  assert.equal(C.closingDateForClose('   ', noon), '2026-12-12');
  assert.throws(() => C.closingDateForClose('2026-02-31'), e => e.code === 'bad_date');
  assert.throws(() => C.closingDateForClose('tomorrow'), e => e.code === 'bad_date');
  assert.throws(() => C.closingDateForClose('2024-12-11'), e => e.code === 'bad_date');
});

test('admin, the offer agent and the seller may close; a client may not', () => {
  assert.equal(C.canCloseDealRole('ADMIN'), true);
  assert.equal(C.canCloseDealRole('AGENT'), true);
  assert.equal(C.canCloseDealRole('SELLER'), true);
  assert.equal(C.canCloseDealRole('CLIENT'), false);
  assert.equal(C.canCloseDealRole('BUYER'), false);
  assert.equal(C.canCloseDealRole(''), false);
  const fn = between(TS, 'async function closeOffer(', 'async function fellThroughOffer(');
  assert.match(fn, /canCloseDealRole/);
  assert.match(fn, /closingDateForClose/);
  assert.match(fn, /closingDate: date/);
  assert.doesNotMatch(fn, /futureAt\(/);
  assert.doesNotMatch(fn, /need_closing_date/);
  assert.match(fn, /if \(role === "SELLER"\) await tourTestOrThrow/);
  assert.match(fn, /El cliente no puede marcarlo como cerrado/);
});

function loadPipeline() {
  const code = [
    'const TOUR_OFFER_DOC_HOURS = 12;',
    TS.match(/const OFFER_DEPOSIT_HOURS = 72[^\n]*/)[0],
    TS.match(/const VOID_GRACE_HOURS = 48;[^\n]*/)[0],
    TS.match(/const DEAD_TABLE_STATUS = [^\n]*/)[0],
    between(TS, 'function deadReasonOf(', '// A showing is dead when'),
    between(TS, '// DOCS-EXT-BEGIN', '// DOCS-EXT-END'),
    'const DOC_SLOT_OF = {};',
    between(TS, '// doc-slots:begin', '// doc-slots:end'),
    between(TS, 'function pipelineOf(', 'async function sellersFor('),
  ].join('\n');
  const sb = { Date, Math, Number, String, Array, Object, Set, Map, Intl, JSON, console };
  vm.createContext(sb);
  vm.runInContext(stripTypeScriptTypes(code) + '\nthis.api={pipelineOf};', sb);
  return sb.api;
}
const Pipe = loadPipeline();
const T0 = Date.parse('2026-12-01T15:00:00Z');
const iso = ms => new Date(ms).toISOString();
const E = (step, hours, extra) => Object.assign({ step, at: iso(T0 + hours * 3600e3), by: 'seller-1' }, extra || {});
const base = [
  E('PREAPPROVE', 1, { by: 'seller-1' }),
  E('DOCS_APPROVED', 2),
  E('DEPOSIT_APPROVED', 3),
  E('CLOSING_PROPOSE', 4, { when: '2026-12-11T16:00:00.000Z', role: 'CLIENT' }),
];
const row = { offer_id: 'o-49', listing_id: 'l-49', tour_id: null, created_at: iso(T0), docs_uploaded_at: iso(T0), invalidated_at: null };
const offer = { offerPrice: 18000000, downPayment: 500000, monthlyPayment: 120000, status: 'SUBMITTED', inspections: false };

test('a deal stuck on an unconfirmed closing date stays Pending, and Deal closed moves it to Closed with that date', () => {
  const stuck = Pipe.pipelineOf(row, offer, base);
  assert.equal(stuck.approvalsDone, true);
  assert.equal(!!stuck.closingAt, false);
  assert.equal(stuck.closing.agreed, false);
  assert.equal(stuck.checklist.find(c => c.key === 'CLOSING').status, 'PROPOSED');
  assert.equal(Stages.flowStage(stuck), 'PENDING');
  const closed = Pipe.pipelineOf(row, offer, base.concat([E('DEAL_CLOSED', 20, { closingDate: '2026-12-11', by: 'admin-1' })]));
  assert.ok(closed.dealClosedAt);
  assert.equal(closed.dealClosingDate, '2026-12-11');
  assert.equal(closed.checklist.find(c => c.key === 'CLOSING').status, 'DONE');
  assert.equal(Stages.flowStage(closed), 'CLOSED');
  const noDate = Pipe.pipelineOf(row, offer, base.concat([E('DEAL_CLOSED', 20)]));
  assert.equal(noDate.dealClosingDate, null);
  assert.equal(Stages.flowStage(noDate), 'CLOSED');
});

function loadTours(lang) {
  const S = {
    lang: lang || 'en', user: { id: 'u-agent', role: 'AGENT' }, data: { listings: [], users: [], buyerProfiles: [] },
    isAdmin: () => false, isAgent: () => true, isInvestor: () => false, isPendingApproval: () => false, listing: () => null,
  };
  const doc = { addEventListener() {}, querySelectorAll() { return []; }, querySelector() { return null; }, getElementById() { return null; }, documentElement: { lang: '' }, readyState: 'loading', createElement() { return { addEventListener() {}, querySelector() { return null; } }; }, body: { appendChild() {} } };
  const sandbox = {
    console, document: doc, location: { hash: '', search: '', href: '' },
    localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    Intl, Date, Math, JSON, Promise, Set, Map, Array, Object, String, Number, RegExp, Error, URLSearchParams,
    encodeURIComponent, decodeURIComponent, parseInt, parseFloat, isNaN, FormData,
    setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {}, navigator: { userAgent: '' },
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.AppState = S; sandbox.LegacyDocSlots = require('./doc-slots.js');
  sandbox.LegacyStages = Stages;
  vm.createContext(sandbox);
  vm.runInContext(UI, sandbox, { filename: 'tours.js' });
  return sandbox.LegacyTours;
}

const stuckView = () => ({
  offerId: 'o-49', listingId: 'l-49', decision: 'PRE_APPROVED', approvalsDone: true, closingUnlocked: true,
  dead: false, invalidatedAt: null, dealClosedAt: null, tableStatus: '',
  closing: { at: '2026-12-11T16:00:00.000Z', approvals: { CLIENT: '2026-12-10T15:00:00Z' } },
  closingAt: null, inspectionWaived: true, inspectionDone: false, depositApprovedAt: 'x', depositDocs: [], contractDocs: [],
  checklist: [
    { key: 'DOCS', n: 1, status: 'APPROVED' },
    { key: 'DEPOSIT', n: 2, status: 'APPROVED' },
    { key: 'INSPECTIONS', n: 3, status: 'NA' },
    { key: 'TRR', n: 4, status: 'NA' },
    { key: 'CLOSING', n: 5, status: 'PROPOSED', at: '2026-12-11T16:00:00.000Z' },
    { key: 'OPTION_FEE', n: 6, status: 'LOCKED' },
    { key: 'PAID', n: 7, status: 'LOCKED' },
  ],
});

test('admin, the agent and the seller see Trato cerrado on a pending deal stuck at the date step; the client does not', () => {
  const T = loadTours('es');
  for (const role of ['ADMIN', 'AGENT', 'SELLER']) {
    const html = T.closingFlowBox(stuckView(), role);
    assert.match(html, /data-dealclosed="o-49"/, role);
    assert.match(html, /Trato cerrado/, role);
    const btn = html.match(/data-dealclosed="o-49"[^>]*/);
    assert.ok(btn, role);
    assert.doesNotMatch(btn[0], /disabled/, role + ' button is enabled without a confirmed date');
    const step = T.checklist(stuckView(), role);
    const cur = step.match(/<li class="tour-check-i[^"]*is-current[\s\S]*?<\/li>/);
    assert.ok(cur, role);
    assert.match(cur[0], /data-dealclosed="o-49"/, role + ' button is on the closing step');
  }
  const client = loadTours('en');
  assert.doesNotMatch(client.closingFlowBox(stuckView(), 'CLIENT'), /data-dealclosed/);
  assert.doesNotMatch(client.checklist(stuckView(), 'CLIENT'), /data-dealclosed/);
  assert.match(client.checklist(stuckView(), 'CLIENT'), /Date proposed — waiting for approvals/);
  const done = stuckView(); done.dealClosedAt = '2026-12-11T18:00:00Z'; done.dealClosingDate = '2026-12-11'; done.tableStatus = 'CLOSED';
  assert.doesNotMatch(T.closingFlowBox(done, 'ADMIN'), /data-dealclosed/);
  const early = stuckView(); early.approvalsDone = false;
  assert.match(T.closingFlowBox(early, 'ADMIN'), /data-dealclosed="o-49"[^>]*disabled/);
});

test('the confirmation asks for a closing date, defaults to today in Chicago, and allows a past date', () => {
  const es = loadTours('es').dealClosedSheetHtml();
  const en = loadTours('en').dealClosedSheetHtml();
  assert.match(es, /Trato cerrado/);
  assert.match(es, /un día que ya pasó/);
  assert.match(en, /Deal closed/);
  assert.match(en, /a day that already passed/);
  assert.match(en, /type="date"/);
  assert.doesNotMatch(en, /\bmin=/);
  assert.doesNotMatch(es, /\bmin=/);
  assert.match(en, new RegExp('value="' + chicagoDay(new Date()) + '"'));
  assert.match(UI, /openDealClosed\(d\.cfclose\)/);
  assert.doesNotMatch(between(UI, 'function openDealClosed(', 'function stepBody('), /confirm\(/);
});

test('pending lists for admin show the button, and the phone layout gives it a full-width tap target', () => {
  const ui = read('app-ui.js');
  assert.match(ui, /st==='PENDING'&&!done\?`<button type="button" class="adm-b ok deal-closed-btn" data-dealclosed=/);
  assert.match(ui, /Trato cerrado/);
  assert.match(ui, /Deal closed/);
  const css = read('styles.css');
  assert.match(css, /\.deal-closed-btn\{[^}]*min-height:44px/);
  assert.match(css, /@media \(max-width:640px\)\{[\s\S]*\.deal-closed-btn\{width:100%\}/);
});
