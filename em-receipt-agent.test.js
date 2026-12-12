/* Agent (or Admin) uploads the $1,000 EM deposit receipt for the client. Run: node --test em-receipt-agent.test.js
   Backend pieces are cut out of supabase/functions/api/index.ts (types stripped) and run in a vm; tours.js runs in a vm with a tiny fake DOM.
   No network, no database. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { stripTypeScriptTypes } = require('node:module');

const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const TS = read('supabase/functions/api/index.ts');
function between(a, b) {
  const i = TS.indexOf(a), j = TS.indexOf(b, i + 1);
  assert.ok(i >= 0 && j > i, 'markers found: ' + a);
  return TS.slice(i, j);
}

/* ---------------- permission (server) ---------------- */
const FLOW = { offer_id: 'o1', listing_id: 'l1', agent_user_id: 'agent-1', client_user_id: 'client-1', followers: ['co-buyer'] };
function loadGate() {
  const code = [
    'class HttpErr extends Error { constructor(status, code, msg) { super(msg || code); this.status = status; this.code = code; } }',
    'const es = (lang, a, b) => (lang === "es" ? a : b);',
    'const isAdminRow = u => u.role === "ADMIN";',
    'const isInvestorRow = u => u.role === "INVESTOR";',
    'const flowRowOf = async id => (id === FLOW.offer_id ? FLOW : null);',
    'const isOfferClient = async (d, id) => !!d && (d.client_user_id === id || (d.followers || []).includes(id));',
    'const requireApprovedInvestor = async () => {}; const investorDocAllowed = async () => false;',
    'const loadOfferForClosing = async () => ({}); const closingRoleOf = async () => "NONE";',
    between('// em-upload:begin', '// em-upload:end'),
    between('async function docUploadAllowed(', '// v60: a buyer keeps at most'),
  ].join('\n');
  const sb = { String, Object, Array, Promise, Error, FLOW };
  vm.createContext(sb);
  vm.runInContext(stripTypeScriptTypes(code) + '\nthis.api={depositProofRole,docUploadAllowed,HttpErr};', sb);
  return sb.api;
}
const G = loadGate();
const up = (me, b) => G.docUploadAllowed(me, Object.assign({ docType: 'DEPOSIT_PROOF', offerId: 'o1', listingId: 'l1' }, b || {}), 'en');
const refused = async (p) => { await assert.rejects(p, e => e.status === 403 && e.code === 'forbidden'); };

test('role of the uploader: assigned agent, offer client, Admin; nobody else', () => {
  assert.equal(G.depositProofRole('agent-1', false, FLOW, false), 'AGENT');
  assert.equal(G.depositProofRole('client-1', false, FLOW, true), 'CLIENT');
  assert.equal(G.depositProofRole('admin-1', true, FLOW, false), 'ADMIN');
  assert.equal(G.depositProofRole('agent-2', false, FLOW, false), '');   // another agent
  assert.equal(G.depositProofRole('seller-1', false, FLOW, false), '');  // the seller never uploads the buyer's receipt
  assert.equal(G.depositProofRole('agent-1', true, FLOW, false), 'AGENT'); // Admin who is also the offer's agent is logged as the agent
  assert.equal(G.depositProofRole('x', false, null, false), '');
  assert.equal(G.depositProofRole('', true, FLOW, false), '');
});

test('the assigned agent, the client, a co-buyer and Admin may upload the deposit receipt', async () => {
  await up({ id: 'agent-1', role: 'AGENT' });
  await up({ id: 'client-1', role: 'BUYER' });
  await up({ id: 'co-buyer', role: 'BUYER' });
  await up({ id: 'admin-1', role: 'ADMIN' });
});

test('any other agent is refused (403), even with the right offer id', async () => {
  await refused(up({ id: 'agent-2', role: 'AGENT' }));
  await refused(up({ id: 'agent-2', role: 'AGENT' }, { listingId: 'l1', forUserId: 'client-1' }));
});

test('sellers, investors and strangers are refused', async () => {
  await refused(up({ id: 'inv-1', role: 'INVESTOR' }));
  await refused(up({ id: 'rando', role: 'BUYER' }));
});

test('a missing offer, an unknown offer or a listing that does not match is refused', async () => {
  await refused(up({ id: 'agent-1', role: 'AGENT' }, { offerId: '' }));
  await refused(up({ id: 'agent-1', role: 'AGENT' }, { offerId: 'nope' }));
  await refused(up({ id: 'agent-1', role: 'AGENT' }, { listingId: 'other-home' }));
});

test('the listing id is always taken from the offer, not from the request', async () => {
  const b = { docType: 'DEPOSIT_PROOF', offerId: 'o1' };
  await G.docUploadAllowed({ id: 'agent-1', role: 'AGENT' }, b, 'en');
  assert.equal(b.listingId, 'l1');
});

test('the check runs on both upload steps (init and done) before a file is stored or saved', () => {
  const init = between('async function documentUploadInit(', 'async function documentUploadDone(');
  const done = between('async function documentUploadDone(', '// ---- v21: an EM receipt upload');
  assert.ok(init.indexOf('docUploadAllowed') > -1 && init.indexOf('docUploadAllowed') < init.indexOf('createSignedUploadUrl'));
  assert.ok(done.indexOf('docUploadAllowed') > -1 && done.indexOf('docUploadAllowed') < done.indexOf('.insert('));
});

/* ---------------- same slot, same approval flow ---------------- */
function loadPipeline() {
  const code = [
    'const TOUR_OFFER_DOC_HOURS = 12;',
    TS.match(/const OFFER_DEPOSIT_HOURS = 72[^\n]*/)[0],
    TS.match(/const VOID_GRACE_HOURS = 48;[^\n]*/)[0],
    TS.match(/const DEAD_TABLE_STATUS = [^\n]*/)[0],
    between('function deadReasonOf(', '// A showing is dead when'),
    between('// DOCS-EXT-BEGIN', '// DOCS-EXT-END'),
    'const DOC_SLOT_OF = {};',
    between('// doc-slots:begin', '// doc-slots:end'),
    between('function pipelineOf(', 'async function sellersFor('),
  ].join('\n');
  const sb = { Date, Math, Number, String, Array, Object, Set, Map, Intl, JSON, console };
  vm.createContext(sb);
  vm.runInContext(stripTypeScriptTypes(code) + '\nthis.api={pipelineOf};', sb);
  return sb.api;
}
const B = loadPipeline();
const H = 3600e3, T0 = Date.now() - 20 * H, iso = ms => new Date(ms).toISOString();
const pipe = evs => B.pipelineOf({ offer_id: 'o1', listing_id: 'l1', tour_id: null, created_at: iso(T0), docs_uploaded_at: null, invalidated_at: null }, { offerPrice: 22000000, downPayment: 500000, monthlyPayment: 180000, status: 'SUBMITTED' }, evs);
const E = (step, ms, o) => Object.assign({ step, at: iso(T0 + ms * H), by: 'agent-1' }, o || {});

test('an agent upload fills the same deposit slot and records who uploaded it', () => {
  const p = pipe([E('PREAPPROVE', 1, { by: 'seller' }), E('DEPOSIT_PROOF', 2, { docId: 'd1', role: 'AGENT', name: 'em.pdf' })]);
  assert.ok(p.depositProofAt);
  assert.equal(p.depositDocId, 'd1');
  assert.equal(p.depositDocs.length, 1);
  assert.equal(p.depositDocs[0].by, 'AGENT');
  assert.equal(p.depositDocs[0].upBy, 'agent-1');
  const c = pipe([E('PREAPPROVE', 1, { by: 'seller' }), E('DEPOSIT_PROOF', 2, { docId: 'd2', role: 'CLIENT', by: 'client-1' })]);
  assert.equal(c.depositDocs[0].by, 'CLIENT');
  assert.equal(c.depositDocs[0].upBy, 'client-1');
  // old events (no role) keep working
  assert.equal(pipe([E('DEPOSIT_PROOF', 2, { docId: 'd3' })]).depositDocs[0].by, '');
});

test('Pending rules do not change: an agent upload alone approves nothing', () => {
  const base = [E('PREAPPROVE', 1, { by: 'seller' }), E('DEPOSIT_PROOF', 2, { docId: 'd1', role: 'AGENT' })];
  const p = pipe(base);
  assert.equal(!!p.depositApprovedAt, false);
  assert.equal(p.approvalsDone, false);
  const docsOnly = pipe(base.concat([E('DOCS_APPROVED', 3, { by: 'seller' })]));
  assert.equal(docsOnly.approvalsDone, false);            // owner pre-approval + docs approved, deposit still not approved
  const all = pipe(base.concat([E('DOCS_APPROVED', 3, { by: 'seller' }), E('DEPOSIT_APPROVED', 4, { by: 'seller' })]));
  assert.equal(all.approvalsDone, true);                  // only the seller / Admin approval of the deposit completes it
});

test('recordDepositProof logs the role, files it for the client and tells the client in-app only', () => {
  const fn = between('async function recordDepositProof(', '// When a tour offer is created');
  assert.match(fn, /depositProofRole\(/);
  assert.match(fn, /step: "DEPOSIT_PROOF", docId, name: [^}]*role/);
  assert.match(fn, /on_behalf_of: d\.client_user_id/);
  assert.match(fn, /noticeTo\(/);
  assert.doesNotMatch(fn, /pushToUser\(/);
  assert.match(TS, /recordDepositProof\(me, b\.offerId \? String\(b\.offerId\) : "", id, String\(b\.name \|\| base\)\)/);
});

/* ---------------- front end ---------------- */
function loadTours(lang, role) {
  const S = {
    lang: lang || 'en', user: { id: 'u-agent', role: role || 'AGENT', email: 'fer.okc94+legacytest-agent@gmail.com' }, data: { listings: [], users: [] },
    isAdmin: () => role === 'ADMIN', isAgent: () => role !== 'ADMIN', isInvestor: () => false, isPendingApproval: () => false, listing: () => null,
    api: async () => ({ ok: true }), money: v => '$' + v, calls: [],
  };
  const doc = { addEventListener() {}, querySelectorAll() { return []; }, querySelector() { return null; }, getElementById() { return null; }, documentElement: { lang: '' }, readyState: 'loading', createElement() { return {}; } };
  const sandbox = { console, document: doc, location: { hash: '', search: '', href: '' }, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    Intl, Date, Math, JSON, Promise, Set, Map, Array, Object, String, Number, RegExp, Error, URLSearchParams, encodeURIComponent, decodeURIComponent, parseInt, parseFloat, isNaN,
    setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {}, navigator: { userAgent: '' }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
  sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.AppState = S; sandbox.LegacyDocSlots = require('./doc-slots.js');
  vm.createContext(sandbox);
  vm.runInContext(read('tours.js'), sandbox, { filename: 'tours.js' });
  return { T: sandbox.LegacyTours, S };
}
const P = o => Object.assign({ offerId: 'o1', listingId: 'l1', decision: 'PRE_APPROVED', depositProofAt: null, depositDocs: [] }, o);

test('the agent gets the upload option for the client in Spanish and English, wired to the deposit slot', () => {
  const en = loadTours('en').T.depositUploadBtn(P(), 'AGENT', 'l1');
  assert.match(en, /Upload the client’s deposit receipt \(\$1,000\)/);
  assert.match(en, /data-tdep="l1"/);
  assert.match(en, /data-toffer="o1"/);
  assert.match(en, /accept="image\/\*,application\/pdf"/);
  const es = loadTours('es').T.depositUploadBtn(P(), 'AGENT', 'l1');
  assert.match(es, /Subir el comprobante del depósito del cliente \(\$1,000\)/);
});

test('the client keeps the same button and wording as before', () => {
  assert.match(loadTours('en').T.depositUploadBtn(P(), 'CLIENT', 'l1'), /Upload deposit proof \(\$1,000\)/);
  assert.match(loadTours('es').T.depositUploadBtn(P(), 'CLIENT', 'l1'), /Subir comprobante del depósito \(\$1,000\)/);
});

test('no button once the receipt is in, when the offer is dead or denied, or for sellers', () => {
  const { T } = loadTours('en');
  assert.equal(T.depositUploadBtn(P({ depositProofAt: '2026-12-05T10:00:00Z' }), 'AGENT', 'l1'), '');
  assert.equal(T.depositUploadBtn(P({ invalidatedAt: '2026-12-05T10:00:00Z' }), 'AGENT', 'l1'), '');
  assert.equal(T.depositUploadBtn(P({ decision: 'DENIED' }), 'AGENT', 'l1'), '');
  assert.equal(T.depositUploadBtn(P(), 'SELLER', 'l1'), '');
  assert.equal(T.depositUploadBtn(P(), 'FOLLOWER', 'l1'), '');
  assert.equal(T.depositUploadBtn(null, 'AGENT', 'l1'), '');
});

test('the receipt files show who uploaded them (agent / Admin), nothing extra for the client', () => {
  const { T } = loadTours('en');
  const f = by => P({ depositProofAt: 'x', depositDocs: [{ docId: 'd1', name: 'em.pdf', at: 'x', by }] });
  assert.match(T.depositFiles(f('AGENT')), /Uploaded by the agent/);
  assert.match(T.depositFiles(f('ADMIN')), /Uploaded by Admin/);
  assert.doesNotMatch(T.depositFiles(f('CLIENT')), /Uploaded by/);
  assert.doesNotMatch(T.depositFiles(f('')), /Uploaded by/);
  assert.match(loadTours('es').T.depositFiles(f('AGENT')), /Subido por el agente/);
});

test('the upload button is wired once, inside the deposit step, and the dashboard to-do still has a shortcut', () => {
  const src = read('tours.js');
  assert.match(src, /if\(c\.key==='DEPOSIT'\)\{const up=depositUploadBtn\(p,role,p\.listingId\)/);
  assert.match(src, /cd:p\.depositDueAt,btns:go\+depositUploadBtn\(p,'AGENT'/);
  assert.match(src, /S\.uploadDocument\(t\.files\[0\],\{docType:'DEPOSIT_PROOF',listingId:t\.dataset\.tdep,offerId:t\.dataset\.toffer\}\)/);
  // not repeated after the whole checklist (that placed it below locked steps 3–7, off the phone screen)
  assert.doesNotMatch(src, /checklist\(p,role\)\}\$\{depositUploadBtn/);
  assert.doesNotMatch(src, /checklist\(p,t\.role\)\}\$\{ups\}\$\{depositUploadBtn/);
});

const pendingDeposit = () => P({
  checklist: [
    { key: 'DOCS', n: 1, status: 'DONE' },
    { key: 'DEPOSIT', n: 2, status: 'PENDING', dueAt: '2026-12-06T22:27:00-06:00' },
    { key: 'INSPECTIONS', n: 3, status: 'LOCKED' },
  ],
});

test('in Cuenta → Mis Ofertas, the agent and Admin see the upload button inside the open step 2, not after the locked steps', () => {
  for (const role of ['AGENT', 'ADMIN']) {
    const { T } = loadTours('es');
    const html = T.checklist(pendingDeposit(), role);
    assert.equal((html.match(/data-tdep="l1"/g) || []).length, 1, role);
    const cur = html.match(/<li class="tour-check-i[^"]*is-current[\s\S]*?<\/li>/);
    assert.ok(cur, role + ' has a current step');
    assert.match(cur[0], /data-tdep="l1"/, role + ' button is inside the current step');
    assert.match(cur[0], /Subir el comprobante del depósito del cliente/);
    // later locked steps stay after the button and do not contain it
    const later = html.slice(html.indexOf(cur[0]) + cur[0].length);
    assert.doesNotMatch(later, /data-tdep=/);
  }
});

test('the client still sees their upload button inside step 2', () => {
  const html = loadTours('es').T.checklist(pendingDeposit(), 'CLIENT');
  assert.match(html, /is-current[\s\S]*data-tdep="l1"/);
  assert.match(html, /Subir comprobante del depósito \(\$1,000\)/);
  assert.doesNotMatch(html, /del cliente/);
});

test('the seller does not get an upload button in step 2', () => {
  const html = loadTours('en').T.checklist(pendingDeposit(), 'SELLER');
  assert.doesNotMatch(html, /data-tdep=/);
});

test('the agent step text now says they can upload the receipt too', () => {
  const p = pendingDeposit();
  const es = loadTours('es').T.stepBlurb(p, 'AGENT');
  const en = loadTours('en').T.stepBlurb(p, 'AGENT');
  assert.match(es, /sube el comprobante del depósito de \$1,000 \(también lo puede subir el comprador\)/);
  assert.match(en, /upload the \$1,000 deposit proof \(the buyer can upload it too\)/);
  assert.doesNotMatch(es, /el comprador debe subir el comprobante del depósito de \$1,000\. Fecha/);
});

test('cache-bust: tours.js has a new version on every page', () => {
  for (const f of ['index.html', 'app.html', '404.html']) {
    const h = read(f);
    assert.match(h, /tours\.js\?v=20261212closed/, f);
    assert.doesNotMatch(h, /tours\.js\?v=20261205emstep/, f);
    assert.doesNotMatch(h, /tours\.js\?v=20261205emagent(?!2)/, f);
    assert.doesNotMatch(h, /tours\.js\?v=20261205stg/, f);
  }
});

/* ---------------- the real offer's state (step log copied from the live offer, no personal data) ---------------- */
test('state of the live "Enviada" offer: pre-approved, a voided-then-extended documents clock, docs approved, deposit pending -> agent and Admin get the button in step 2', () => {
  const t = s => s; const at = (d, h) => `2026-12-0${d}T${h}Z`;
  const evs = [
    { step: 'PREAPPROVE', at: at(4, '04:27:56'), by: 'seller' },
    { step: 'DOC_SLOT', slot: 'ID', docId: 'a', role: 'CLIENT', at: at(4, '15:14:26'), by: 'client-1', for: 'client-1' },
    { step: 'VOID', reason: 'DOCS', at: at(4, '16:30:39') },
    { step: 'DOCS_EXT_REQUEST', hours: 6, role: 'AGENT', at: at(4, '19:02:59'), by: 'agent-1' },
    { step: 'DOCS_EXT_APPROVE', hours: 6, until: at(5, '01:03:50'), revived: true, at: at(4, '19:03:50'), by: 'seller' },
    { step: 'DOC_SLOT', slot: 'ID', docId: 'b', role: 'AGENT', at: at(4, '19:06:44'), by: 'agent-1', for: 'client-1' },
    { step: 'DOC_SLOT', slot: 'INCOME', docId: 'c', role: 'AGENT', at: at(4, '19:07:18'), by: 'agent-1', for: 'client-1' },
    { step: 'DOCS_APPROVED', at: at(5, '18:14:27'), by: 'seller' },
  ];
  const p = B.pipelineOf({ offer_id: 'o1', listing_id: 'l1', tour_id: null, created_at: '2026-12-03T20:47:44Z', docs_uploaded_at: at(4, '19:11:17'), invalidated_at: null }, { offerPrice: 22000000, downPayment: 500000, monthlyPayment: 180000, status: 'SUBMITTED' }, evs);
  assert.equal(p.decision, 'PRE_APPROVED');
  assert.ok(p.docsApprovedAt, 'documents approved');
  assert.equal(!!p.depositProofAt, false, 'deposit pending');
  assert.equal(!!p.invalidatedAt, false, 'not voided any more');
  for (const role of ['AGENT', 'ADMIN']) {
    const { T } = loadTours('es', role);
    const html = T.checklist(p, role);
    const cur = html.match(/<li class="tour-check-i[^"]*is-current[\s\S]*?<\/li>/);
    assert.ok(cur, role + ': a current step exists');
    assert.match(cur[0], /Depósito de garantía|Depósito/i, role + ': the current step is the deposit');
    assert.match(cur[0], /data-tdep="l1"/, role + ': button inside step 2');
  }
  assert.match(loadTours('es').T.stepBlurb(p, 'AGENT'), /Paso 2 de 7: sube el comprobante del depósito de \$1,000 \(también lo puede subir el comprador\)/);
});
