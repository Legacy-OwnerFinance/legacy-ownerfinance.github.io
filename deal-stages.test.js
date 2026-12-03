/* Deal pipeline grouping: Showing -> Offer -> Pending -> Closed. Run: node --test deal-stages.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const S = require('./deal-stages.js');

const NOW = Date.parse('2026-12-02T20:00:00-06:00');
const H = 36e5;
const flow = (over) => Object.assign({
  offerId: 'o1', decision: null, docsApprovedAt: null, depositApprovedAt: null,
  checklist: [{key:'DOCS',n:1,status:'PENDING'},{key:'DEPOSIT',n:2,status:'PENDING'},{key:'INSPECTIONS',n:3,status:'NA'},{key:'TRR',n:4,status:'NA'},{key:'CLOSING',n:5,status:'LOCKED'},{key:'OPTION_FEE',n:6,status:'LOCKED'},{key:'PAID',n:7,status:'LOCKED'}]
}, over);

test('the 3 conditions are: offer pre-approved, documents approved, $1,000 deposit approved', () => {
  assert.deepEqual(S.conditions(flow()), {offer:false,docs:false,deposit:false,passed:0,all:false});
  assert.equal(S.conditions(flow({decision:'PRE_APPROVED'})).passed, 1);
  assert.equal(S.conditions(flow({decision:'PRE_APPROVED',docsApprovedAt:'2026-12-01T10:00:00Z'})).passed, 2);
  const all = S.conditions(flow({decision:'PRE_APPROVED',docsApprovedAt:'x',depositApprovedAt:'y'}));
  assert.equal(all.passed, 3);
  assert.equal(all.all, true);
  assert.equal(S.conditions(null).all, false);
});

test('a new or partly approved offer stays in Offer', () => {
  assert.equal(S.flowStage(flow()), 'OFFER');
  assert.equal(S.flowStage(flow({decision:'PRE_APPROVED'})), 'OFFER');
  // the old "under contract" flag (1 condition approved) no longer moves it out of Offer
  assert.equal(S.flowStage(flow({decision:'PRE_APPROVED',docsApprovedAt:'x',underContract:true})), 'OFFER');
  assert.equal(S.flowStage(flow({decision:'PRE_APPROVED',depositApprovedAt:'y',underContract:true})), 'OFFER');
  // a counter waiting for the agent is still an Offer
  assert.equal(S.flowStage(flow({counter:{status:'OPEN'}})), 'OFFER');
});

test('an offer that passed the 3 conditions moves to Pending', () => {
  assert.equal(S.flowStage(flow({decision:'PRE_APPROVED',docsApprovedAt:'x',depositApprovedAt:'y'})), 'PENDING');
  assert.equal(S.flowStage(flow({approvalsDone:true})), 'PENDING');
  // approving documents without the deposit is not enough, and the offer must be pre-approved
  assert.equal(S.flowStage(flow({docsApprovedAt:'x',depositApprovedAt:'y'})), 'OFFER');
});

test('a closed or fully completed deal moves to Closed', () => {
  const all = {decision:'PRE_APPROVED',docsApprovedAt:'x',depositApprovedAt:'y',approvalsDone:true};
  assert.equal(S.flowStage(flow(Object.assign({dealClosedAt:'2026-12-01T00:00:00Z'},all))), 'CLOSED');
  assert.equal(S.flowStage(flow(Object.assign({tableStatus:'CLOSED'},all))), 'CLOSED');
  const done = ['DOCS','DEPOSIT','INSPECTIONS','TRR','CLOSING','OPTION_FEE','PAID'].map((k,i)=>({key:k,n:i+1,status:'DONE'}));
  assert.equal(S.flowStage(flow(Object.assign({checklist:done},all))), 'CLOSED');
  // "Complete" in the admin screenshot: every step finished, TRR waived/accepted
  const complete = done.map(c => c.key==='TRR' ? Object.assign({},c,{status:'WAIVED'}) : c);
  assert.equal(S.flowStage(flow(Object.assign({checklist:complete},all))), 'CLOSED');
  // one step still open: not closed
  const open = done.map(c => c.key==='PAID' ? Object.assign({},c,{status:'PENDING'}) : c);
  assert.equal(S.flowStage(flow(Object.assign({checklist:open},all))), 'PENDING');
});

test('dead offers are not placed in any stage, but a voided offer in its grace period stays visible', () => {
  assert.equal(S.flowStage(flow({decision:'DENIED'})), 'DEAD');
  assert.equal(S.flowStage(flow({archivedAt:'x'})), 'DEAD');
  assert.equal(S.flowStage(flow({dead:'VOIDED'})), 'DEAD');
  assert.equal(S.flowStage(flow({invalidatedAt:'2026-12-02T10:00:00Z'})), 'OFFER');
  assert.equal(S.flowStage(null), null);
});

test('stored offer rows: submitted/countered -> Offer, accepted -> Pending, closed -> Closed', () => {
  assert.equal(S.offerStage({status:'SUBMITTED'}), 'OFFER');
  assert.equal(S.offerStage({status:'COUNTERED'}), 'OFFER');
  assert.equal(S.offerStage({status:'ACCEPTED'}), 'PENDING');
  assert.equal(S.offerStage({status:'CLOSED'}), 'CLOSED');
  assert.equal(S.offerStage({status:'REJECTED'}), 'DEAD');
  assert.equal(S.offerStage({status:'FELL_THROUGH'}), 'DEAD');
  assert.equal(S.offerStage({status:'ACCEPTED'}, null, {outcome:'CLOSED'}), 'CLOSED');
});

test('a showing-flow offer follows its pipeline, not the stored row status', () => {
  const p = flow({decision:'PRE_APPROVED'});
  assert.equal(S.offerStage({status:'ACCEPTED'}, p), 'OFFER');
  assert.equal(S.offerStage({status:'SUBMITTED'}, flow({approvalsDone:true})), 'PENDING');
  // the offer row itself marked CLOSED wins (the "No address / Closed" row in the admin screenshot)
  assert.equal(S.offerStage({status:'CLOSED'}, p), 'CLOSED');
});

test('each offer lands in exactly one section', () => {
  const rows = [
    {id:'a', o:{status:'SUBMITTED'}, p:null},
    {id:'b', o:{status:'SUBMITTED'}, p:flow({decision:'PRE_APPROVED'})},
    {id:'c', o:{status:'SUBMITTED'}, p:flow({approvalsDone:true})},
    {id:'d', o:{status:'CLOSED'}, p:null},
    {id:'e', o:{status:'REJECTED'}, p:null},
    {id:'f', o:{status:'ACCEPTED'}, p:null}
  ];
  const g = S.group(rows, r => S.offerStage(r.o, r.p));
  assert.deepEqual(g.OFFER.map(r=>r.id), ['a','b']);
  assert.deepEqual(g.PENDING.map(r=>r.id), ['c','f']);
  assert.deepEqual(g.CLOSED.map(r=>r.id), ['d']);
  assert.deepEqual(g.SHOWING, []);
  const placed = [].concat(g.OFFER, g.PENDING, g.CLOSED, g.SHOWING).length;
  assert.equal(placed, 5); // the dead one is dropped, nothing is listed twice
});

test('showings: upcoming stay in Showing; past ones leave it', () => {
  const at = ms => new Date(NOW + ms).toISOString();
  assert.equal(S.showingStage({status:'REQUESTED',preferredAt:at(5*H)}, {now:NOW}), 'SHOWING');
  assert.equal(S.showingStage({status:'APPROVED',preferredAt:at(-2*H)}, {now:NOW}), 'SHOWING');
  assert.equal(S.showingStage({status:'APPROVED',preferredAt:at(-13*H)}, {now:NOW}), 'PAST');
  // an unanswered request that is still ahead stays actionable even if the same buyer already has an offer on another visit
  assert.equal(S.showingStage({status:'REQUESTED',preferredAt:at(5*H),userId:'u',listingId:'l'}, {now:NOW}), 'SHOWING');
  assert.equal(S.showingStage({status:'DENIED',preferredAt:at(5*H)}, {now:NOW}), 'DEAD');
  assert.equal(S.showingStage({status:'CANCELLED',preferredAt:at(5*H)}, {now:NOW}), 'DEAD');
  assert.equal(S.showingStage({status:'REQUESTED',startsAt:at(1*H)}, {now:NOW}), 'SHOWING');
});

test('labels are bilingual and use the app wording', () => {
  assert.equal(S.label('SHOWING','en'), 'Showings');
  assert.equal(S.label('OFFER','en'), 'Offers');
  assert.equal(S.label('PENDING','en'), 'Pending');
  assert.equal(S.label('CLOSED','en'), 'Closed');
  assert.equal(S.label('SHOWING','es'), 'Citas');
  assert.equal(S.label('OFFER','es'), 'Ofertas');
  assert.equal(S.label('PENDING','es'), 'Pendientes');
  assert.equal(S.label('CLOSED','es'), 'Cerradas');
  assert.equal(S.label('OFFER','es',true), 'Oferta');
  assert.ok(S.hint('OFFER','es').includes('3 primeras condiciones'));
  assert.ok(S.hint('OFFER','en').includes('first 3 conditions'));
  assert.deepEqual(S.STAGES, ['SHOWING','OFFER','PENDING','CLOSED']);
});

test('the pages load deal-stages.js before tours.js and app-ui.js', () => {
  for (const f of ['app.html','index.html','404.html']) {
    const h = fs.readFileSync(path.join(__dirname, f), 'utf8');
    const a = h.indexOf('deal-stages.js'), b = h.indexOf('tours.js'), c = h.indexOf('app-ui.js');
    assert.ok(a > 0 && a < b && b < c, f);
  }
});

test('the module also works as a browser global', () => {
  const sandbox = {}; sandbox.window = sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'deal-stages.js'), 'utf8'), sandbox);
  assert.equal(typeof sandbox.LegacyStages.flowStage, 'function');
});
