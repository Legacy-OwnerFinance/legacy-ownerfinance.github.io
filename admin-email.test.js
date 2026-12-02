/* Who is allowed to be the main admin. Run: node --test admin-email.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('path');
const vm = require('node:vm');

function loadState(){
  const store = {};
  const sandbox = {
    console,
    localStorage: { getItem(k){ return Object.prototype.hasOwnProperty.call(store,k)?store[k]:null; }, setItem(k,v){ store[k]=String(v); }, removeItem(k){ delete store[k]; } },
    sessionStorage: { getItem(){ return null; }, setItem(){}, removeItem(){} },
    navigator: { languages:['en-US'], language:'en-US' },
    document: { documentElement: { lang:'' } },
    Intl, Date, setTimeout, clearTimeout, fetch: async()=>{ throw new Error('no network'); },
    URLSearchParams, encodeURIComponent, decodeURIComponent
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'i18n.js'),'utf8'), sandbox, {filename:'i18n.js'});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'app-state.js'),'utf8'), sandbox, {filename:'app-state.js'});
  return sandbox.AppState;
}

const S = loadState();

function asUser(email, role){
  S.user = { id:'u-'+role, email, role };
  S._me = S.user;
}

test('admin@legacyownerfinance.net is the only email that grants admin', ()=>{
  assert.equal(S.mainAdminEmail, 'admin@legacyownerfinance.net');
  asUser('admin@legacyownerfinance.net', 'BUYER');
  assert.equal(S.isAdmin(), true);
  assert.equal(S.isAgent(), false);
  assert.equal(S.isMainAdminEmail('  Admin@LegacyOwnerFinance.net '), true);
  asUser('admin@legacy.app', 'BUYER');
  assert.equal(S.isAdmin(), false);
  assert.equal(S.isAgent(), false);
  asUser('fer.okc94@gmail.com', 'AGENT');
  assert.equal(S.isAdmin(), false);
  assert.equal(S.isAgent(), true);
  asUser('admin@therivaslegacygroup.com', 'AGENT');
  assert.equal(S.isAdmin(), false);
  assert.equal(S.isAgent(), true);
  asUser('fernando@legacy.app', 'BUYER');
  assert.equal(S.isAdmin(), false);
  S.data = { users: [{ id: 'cmvrdnmld00009d7q1jfpbfke', email: 'admin@legacyownerfinance.net', role: 'ADMIN' }] };
  const aliased = S.byEmail('Admin@Legacy.app');
  assert.equal(aliased && aliased.id, 'cmvrdnmld00009d7q1jfpbfke');
  assert.equal(aliased.email, 'admin@legacyownerfinance.net');
  asUser(aliased.email, 'ADMIN');
  assert.equal(S.isAdmin(), true);
  asUser('someone@example.com', 'ADMIN');
  assert.equal(S.isAdmin(), true);
  assert.equal(S.isAgent(), false);
  asUser('buyer@example.com', 'BUYER');
  assert.equal(S.isAdmin(), false);
  assert.equal(S.isInvestor(), false);
});

test('the old admin email list is gone from the client and the api source', ()=>{
  const state = fs.readFileSync(path.join(__dirname,'app-state.js'),'utf8');
  const ui = fs.readFileSync(path.join(__dirname,'app-ui.js'),'utf8');
  const api = fs.readFileSync(path.join(__dirname,'supabase/functions/api/index.ts'),'utf8');
  assert.equal(state.includes('admin@therivaslegacygroup.com'), false);
  assert.equal(ui.includes('admin@therivaslegacygroup.com'), false);
  assert.equal(api.includes('admin@therivaslegacygroup.com'), false);
  assert.match(state, /mainAdminEmail='admin@legacyownerfinance\.net'/);
  assert.match(state, /norm==='admin@legacy\.app'\)\?'admin@legacyownerfinance\.net'/);
  assert.match(api, /const MAIN_ADMIN_EMAIL = "admin@legacyownerfinance\.net"/);
  assert.match(api, /n === "admin@legacy\.app"\) return "admin@legacyownerfinance\.net"/);
  assert.match(api, /const ADMIN_EMAILS = \[MAIN_ADMIN_EMAIL\]/);
  assert.match(api, /const PROTECTED_ADMIN_EMAILS = new Set\(\[MAIN_ADMIN_EMAIL\]\)/);
  assert.match(api, /const OWNER_NOTIFY_DEFAULT = MAIN_ADMIN_EMAIL/);
  assert.doesNotMatch(api, /MAIN_ADMIN_EMAIL = "admin@legacy\.app"/);
  const adminLine = state.split('\n').find(line=>line.includes('S.isAdmin='));
  assert.ok(adminLine);
  assert.equal(adminLine.includes('admin@legacy.app'), false);
  assert.equal(adminLine.includes('fer.okc94@gmail.com'), false);
  assert.match(api, /const isAgentRow = \(r: any\) => !!r && r\.role === "AGENT"/);
  // fer.okc94@gmail.com remains only as the login alias target, not as an admin grant.
  assert.match(state, /fernando@legacy\.app/);
  assert.doesNotMatch(state, /isAdmin=\(\)=>Boolean\(S\.user&&\(S\.user\.role==='ADMIN'\|\|\['/);
});

test('service worker cache moved past v10 and the site verification tag is still in index.html', ()=>{
  const sw = fs.readFileSync(path.join(__dirname,'sw.js'),'utf8');
  assert.match(sw, /legacy-of-shell-v11/);
  assert.doesNotMatch(sw, /legacy-of-shell-v7/);
  const html = fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
  assert.match(html, /<meta name="google-site-verification" content="ZHP8aF3jL3UkIMWCwoZrANiWRnN1iiuUSsKXLqO1iLM"\s*\/>/);
});
