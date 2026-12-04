/* v61 native push + notification rules. Run: node --test native-push.test.js
   The pure helpers between PUSH-RULES-BEGIN/END and NATIVE-PUSH-BEGIN/END are cut out of supabase/functions/api/index.ts
   (types stripped) and run in a vm; native.js runs in a vm with a fake Capacitor. No network, no database. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const nodeCrypto = require('node:crypto');
const { stripTypeScriptTypes } = require('node:module');

const TS = fs.readFileSync(path.join(__dirname, 'supabase/functions/api/index.ts'), 'utf8');
function between(a, b) { const i = TS.indexOf(a), j = TS.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, 'markers ' + a); return TS.slice(i, j); }
function loadBackend() {
  const code = [
    'const enc = new TextEncoder();',
    TS.match(/const b64u = [^\n]*/)[0],
    TS.match(/const b64uStr = [^\n]*/)[0],
    between('// PUSH-RULES-BEGIN', '// PUSH-RULES-END'),
    between('// NATIVE-PUSH-BEGIN', '// NATIVE-PUSH-END'),
  ].join('\n');
  const sb = { Date, Math, Number, String, Array, Object, Set, Map, Intl, JSON, console, TextEncoder, Uint8Array, atob, btoa, crypto: globalThis.crypto };
  vm.createContext(sb);
  vm.runInContext(stripTypeScriptTypes(code) + '\nthis.api={pushRule,pushCategory,pushSafeText,pushPrefsOf,chicagoParts,inQuietHours,quietEndAfter,deadlineWarnAt,dailyPushDue,dailyEventsOf,dailyCounts,dailyPushText,signJwt,apnsOutcome,fcmOutcome,nativeTokenOk,apnsBody,fcmMessage,PUSH_TAG_RULES};', sb);
  return sb.api;
}
const B = loadBackend();
const Z = (s) => Date.parse(s);
const H = 3600e3;

test('every push tag used in the api has a rule (nothing falls to the generic default by accident)', () => {
  const tags = new Set();
  for (const m of TS.matchAll(/tag: "([a-z][a-z0-9-]*)"/g)) tags.add(m[1]);
  for (const m of TS.matchAll(/(?:tellSellers|tellBuyerSide|tellAll)\([^;]*?"([a-z][a-z0-9-]+)"(?:, \{[^}]*\})?\);/g)) tags.add(m[1] + '-');
  for (const m of TS.matchAll(/(?:tellSellers|tellBuyerSide|tellAll)\([^;]*?"([a-z][a-z0-9-]+)" \+ which/g)) tags.add(m[1]);
  const prefixes = B.PUSH_TAG_RULES.map((r) => r[0]);
  assert.ok(tags.size >= 40, 'found ' + tags.size + ' tags');
  const missing = [...tags].filter((t) => !prefixes.some((p) => (t + 'x').startsWith(p) || t === p));
  assert.deepEqual(missing, []);
});

test('per-change status pushes, the old daily digest and low-value pings never reach a phone', () => {
  for (const t of ['status-123', 'digest-2026-12-04', 'tour-fb-r1', 'tour-fbp-t1', 'tour-fbpa-t1', 'exp-o1-u1', 'thanks-o1', 'offer-slot-o1']) assert.equal(B.pushCategory(t), null, t);
});

test('actionable deal and showing events are instant, in the right category', () => {
  const cases = { 'offer-docs-ext-o1': 'deals', 'offer-docs-ext-yes-o1': 'deals', 'offer-void-o1': 'deals', 'offer-docs-warn-o1': 'deals', 'offer-pre-o1': 'deals', 'offer-deny-o1': 'deals', 'trr-sub-s-o1': 'deals', 'close-ok-o1': 'deals', 'tour-abc': 'showings', 'tour-rem-abc': 'showings', 'family-invite-1': 'account', 'daily-2026-12-04': 'daily', 'something-new-1': 'deals' };
  for (const [t, c] of Object.entries(cases)) assert.equal(B.pushCategory(t), c, t);
  assert.match(B.pushSafeText('offer-docs-ext-o1', 'es', 'SW 37th St, Oklahoma City').title, /necesita tu aprobación/);
  assert.match(B.pushSafeText('offer-docs-ext-yes-o1', 'en', '').title, /More time approved/);
  assert.match(B.pushSafeText('tour-x1', 'es', '').title, /Nueva solicitud de cita/);
  assert.match(B.pushSafeText('tour-rem-x1', 'es', '').title, /30 minutos/);
});

test('lock screen: street + city and a generic title; no names, no money', () => {
  const t = B.pushSafeText('offer-new-o1', 'es', 'SW 37th St, Oklahoma City');
  assert.equal(t.title, '💰 Nueva oferta para revisar');
  assert.equal(t.body, 'SW 37th St, Oklahoma City · Abre la app para ver los detalles.');
  const g = B.pushSafeText('unknown-tag', 'es', null);
  assert.equal(g.title, 'Nueva actualización de tu oferta');
  assert.equal(g.body, 'Abre la app para ver los detalles.');
  for (const r of B.PUSH_TAG_RULES) for (const lang of ['es', 'en']) {
    const x = B.pushSafeText(r[0] + 'id', lang, 'NW 26th St, Oklahoma City');
    assert.ok(!/\$|\d{3,}/.test(x.title + ' ' + x.body.replace('NW 26th St', '')), r[0] + ' ' + lang + ': ' + x.title);
  }
});

test('quiet hours are 9 PM-7 AM Chicago (winter and summer time)', () => {
  assert.equal(B.inQuietHours(Z('2026-12-04T02:59:00Z')), false); // 8:59 PM CST
  assert.equal(B.inQuietHours(Z('2026-12-04T03:00:00Z')), true); // 9:00 PM
  assert.equal(B.inQuietHours(Z('2026-12-04T12:59:00Z')), true); // 6:59 AM
  assert.equal(B.inQuietHours(Z('2026-12-04T13:00:00Z')), false); // 7:00 AM
  assert.equal(B.inQuietHours(Z('2026-07-10T01:30:00Z')), false); // 8:30 PM CDT
  assert.equal(B.inQuietHours(Z('2026-07-10T02:00:00Z')), true); // 9:00 PM CDT
  assert.equal(B.quietEndAfter(Z('2026-12-04T05:17:00Z')), Z('2026-12-04T13:00:00Z'));
  assert.equal(B.quietEndAfter(Z('2026-12-04T15:00:00Z')), Z('2026-12-04T15:00:00Z'));
});

test('deadline warnings land before quiet hours, or at 7 AM, never after the deadline', () => {
  // pre-approved 2 PM, docs due 2 AM: the 11 PM warning moves to 8:44 PM
  assert.equal(B.deadlineWarnAt(Z('2026-12-05T08:00:00Z'), Z('2026-12-04T20:00:00Z'), 3 * H), Z('2026-12-05T02:44:00Z'));
  // pre-approved 9:30 PM, due 9:30 AM: the 6:30 AM warning moves to 7:00 AM
  assert.equal(B.deadlineWarnAt(Z('2026-12-05T15:30:00Z'), Z('2026-12-05T03:30:00Z'), 3 * H), Z('2026-12-05T13:00:00Z'));
  // pre-approved 11 AM, due 11 PM: 8 PM is fine
  assert.equal(B.deadlineWarnAt(Z('2026-12-05T05:00:00Z'), Z('2026-12-04T17:00:00Z'), 3 * H), Z('2026-12-05T02:00:00Z'));
  // started at 10 PM, due 7:10 AM: no quiet-free slot before it -> warn right away (urgent push)
  const s = Z('2026-12-05T04:00:00Z'), d = Z('2026-12-05T13:10:00Z');
  const w = B.deadlineWarnAt(d, s, 12 * H);
  assert.ok(w >= s && w < d);
  // every result in a sweep is before the deadline and not before the clock started
  for (let h = 0; h < 24; h++) {
    const start = Z('2026-12-04T06:00:00Z') + h * H, due = start + 12 * H;
    const at = B.deadlineWarnAt(due, start, 3 * H);
    assert.ok(at >= start && at < due, 'start hour ' + h);
  }
});

test('daily push is due once a day from 9 AM Chicago, never in quiet hours', () => {
  assert.equal(B.dailyPushDue(Z('2026-12-04T14:59:00Z'), '2026-12-03'), false); // 8:59 AM
  assert.equal(B.dailyPushDue(Z('2026-12-04T15:00:00Z'), '2026-12-03'), true); // 9:00 AM
  assert.equal(B.dailyPushDue(Z('2026-12-04T15:00:00Z'), '2026-12-04'), false); // already sent today
  assert.equal(B.dailyPushDue(Z('2026-12-05T03:30:00Z'), '2026-12-03'), false); // 9:30 PM
});

test('daily events: one kind per home, net of the whole window; price drops only when not already listed', () => {
  const hist = [
    { id: 1, listing_id: 'a', old_status: null, new_status: 'AVAILABLE' },
    { id: 2, listing_id: 'b', old_status: 'AVAILABLE', new_status: 'PENDING' },
    { id: 3, listing_id: 'c', old_status: 'PENDING', new_status: 'SOLD' },
    { id: 4, listing_id: 'd', old_status: 'AVAILABLE', new_status: 'PENDING' },
    { id: 5, listing_id: 'd', old_status: 'PENDING', new_status: 'AVAILABLE' },
    { id: 6, listing_id: 'e', old_status: 'PENDING', new_status: 'AVAILABLE' },
    { id: 7, listing_id: 'f', old_status: 'COMING_SOON', new_status: 'AVAILABLE' },
    { id: 8, listing_id: 'g', old_status: 'AVAILABLE', new_status: 'PENDING_EM' },
  ];
  const prices = [
    { listing_id: 'h', old_price: 200000, new_price: 190000 },
    { listing_id: 'i', old_price: 150000, new_price: 150000, old_monthly: 1375, new_monthly: 1325 },
    { listing_id: 'j', old_price: 150000, new_price: 160000 },
    { listing_id: 'b', old_price: 200000, new_price: 100000 },
  ];
  const ev = B.dailyEventsOf(hist, prices);
  assert.deepEqual(Object.fromEntries(ev), { a: 'NEW', b: 'PENDING', c: 'SOLD', e: 'BACK', f: 'NEW', g: 'PENDING', h: 'PRICE', i: 'PRICE' });
  assert.deepEqual({ ...B.dailyCounts([...ev.values()]) }, { NEW: 2, PENDING: 2, SOLD: 1, BACK: 1, PRICE: 2 });
});

test('daily push text: counts only, ES/EN, street only when there is one home', () => {
  const t = B.dailyPushText('es', { NEW: 3, PENDING: 2, SOLD: 1 }, 'all');
  assert.equal(t.title, '🏠 Resumen de casas de hoy');
  assert.equal(t.body, '3 nuevas, 2 pendientes, 1 vendida. Abre la app para verlas.');
  const f = B.dailyPushText('en', { PRICE: 1 }, 'favorites', 'NW 41st St, Oklahoma City');
  assert.equal(f.title, '❤️ Your favorite homes changed');
  assert.equal(f.body, 'NW 41st St, Oklahoma City: 1 price drop. Open the app to see them.');
  assert.equal(B.dailyPushText('es', { SOLD: 2 }, 'mine').title, '🏠 Novedades de tus casas');
});

test('settings: everything on by default; investors get their own homes unless they pick all', () => {
  assert.deepEqual({ ...B.pushPrefsOf(null, 'AGENT') }, { deals: true, showings: true, daily: true, weekly: true, account: true, dailyScope: 'all' });
  assert.equal(B.pushPrefsOf({ daily: false }, 'BUYER').daily, false);
  assert.equal(B.pushPrefsOf({}, 'BUYER').dailyScope, 'favorites');
  assert.equal(B.pushPrefsOf(null, 'INVESTOR').dailyScope, 'mine');
  assert.equal(B.pushPrefsOf({}, 'INVESTOR').dailyScope, 'mine');
  assert.equal(B.pushPrefsOf({ dailyScope: 'all' }, 'INVESTOR').dailyScope, 'all');
  assert.equal(B.pushPrefsOf({ dailyScope: 'mine' }, 'AGENT').dailyScope, 'all');
});

test('APNs / FCM answers: dead tokens are dropped, credential problems are not blamed on the token', () => {
  assert.equal(B.apnsOutcome(200, ''), 'ok');
  assert.equal(B.apnsOutcome(410, 'Unregistered'), 'gone');
  assert.equal(B.apnsOutcome(400, 'BadDeviceToken'), 'retry_env');
  assert.equal(B.apnsOutcome(403, 'ExpiredProviderToken'), 'auth');
  assert.equal(B.apnsOutcome(500, 'InternalServerError'), 'fail');
  assert.equal(B.fcmOutcome(200, {}), 'ok');
  assert.equal(B.fcmOutcome(404, { error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } }), 'gone');
  assert.equal(B.fcmOutcome(400, { error: { status: 'INVALID_ARGUMENT', message: 'The registration token is not a valid FCM registration token' } }), 'gone');
  assert.equal(B.fcmOutcome(400, { error: { status: 'INVALID_ARGUMENT', message: 'Invalid JSON payload' } }), 'fail');
  assert.equal(B.fcmOutcome(401, { error: { status: 'UNAUTHENTICATED' } }), 'auth');
  assert.equal(B.fcmOutcome(429, { error: { status: 'RESOURCE_EXHAUSTED' } }), 'fail');
});

test('device tokens are validated per platform', () => {
  assert.equal(B.nativeTokenOk('ios', 'a'.repeat(64)), true);
  assert.equal(B.nativeTokenOk('ios', 'zz'.repeat(32)), false);
  assert.equal(B.nativeTokenOk('android', 'fA1b:' + 'x'.repeat(150)), true);
  assert.equal(B.nativeTokenOk('android', 'short'), false);
  assert.equal(B.nativeTokenOk('web', 'a'.repeat(64)), false);
});

test('message bodies carry the safe text, the link and the Android channel', () => {
  const msg = { title: 'T', body: 'B', url: '/#tours&offer=o1', tag: 'offer-void-o1', cat: 'deals' };
  assert.deepEqual(JSON.parse(JSON.stringify(B.apnsBody(msg))), { aps: { alert: { title: 'T', body: 'B' }, sound: 'default', 'thread-id': 'deals' }, url: '/#tours&offer=o1', tag: 'offer-void-o1' });
  const f = JSON.parse(JSON.stringify(B.fcmMessage('tok', msg)));
  assert.equal(f.message.token, 'tok');
  assert.equal(f.message.data.url, '/#tours&offer=o1');
  assert.equal(f.message.android.notification.channel_id, 'legacy_default');
});

test('JWTs: ES256 (APNs .p8) and RS256 (Firebase service account) verify with the public key', async () => {
  const ec = nodeCrypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const pemEc = ec.privateKey.export({ type: 'pkcs8', format: 'pem' });
  const jwt = await B.signJwt('ES256', pemEc, { kid: 'KID1' }, { iss: 'TEAM1', iat: 1 });
  const [h, p, s] = jwt.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(h, 'base64url')), { alg: 'ES256', typ: 'JWT', kid: 'KID1' });
  assert.ok(nodeCrypto.verify('sha256', Buffer.from(h + '.' + p), { key: ec.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
  const rsa = nodeCrypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pemRsa = rsa.privateKey.export({ type: 'pkcs8', format: 'pem' }).replace(/\n/g, '\\n'); // service-account JSON style
  const j2 = await B.signJwt('RS256', pemRsa, {}, { iss: 'svc@x', aud: 'https://oauth2.googleapis.com/token' });
  const [h2, p2, s2] = j2.split('.');
  assert.ok(nodeCrypto.verify('sha256', Buffer.from(h2 + '.' + p2), rsa.publicKey, Buffer.from(s2, 'base64url')));
});

test('server wiring: new actions, purge, quiet-hours outbox and daily push are hooked in', () => {
  for (const a of ['push_register_native', 'push_unregister_native', 'notif_prefs_get', 'notif_prefs_set']) assert.ok(TS.includes(`a === "${a}"`), a);
  for (const t of ['native_push_tokens', 'notification_prefs', 'push_outbox', 'push_daily_summaries']) assert.equal((TS.match(new RegExp(`delWhere\\("${t}"`, 'g')) || []).length, 2, t);
  assert.ok(/const outbox = await drainOutbox\(\)/.test(TS) && /const daily = await drainDailyPush\(\)/.test(TS));
  assert.ok(/daily_push_mode \|\| "test_only"/.test(TS));
  assert.ok(/const warnings = await warnDeadlines\(liveOffers/.test(TS));
  // the only pushSendTo callers are the shared delivery path and the old status sender
  const callers = [...TS.matchAll(/await pushSendTo\(/g)].length;
  assert.equal(callers, 3);
});

/* ---------------- native.js (store app) ---------------- */
function loadNative({ enabled, perm = 'prompt', after = 'granted' }) {
  let src = fs.readFileSync(path.join(__dirname, 'native.js'), 'utf8');
  if (enabled) src = src.replace('var NATIVE_PUSH_ENABLED=false;', 'var NATIVE_PUSH_ENABLED=true;');
  const calls = [], listeners = {}, store = {};
  const Push = {
    checkPermissions: async () => ({ receive: perm }),
    requestPermissions: async () => { calls.push('request'); perm = after; return { receive: after }; },
    register: async () => { calls.push('register'); setTimeout(() => listeners.registration({ value: 'b'.repeat(64) }), 0); },
    unregister: async () => { calls.push('unregister'); },
    addListener: (n, f) => { listeners[n] = f; return { remove() {} }; },
  };
  const api = async (a, b) => { calls.push([a, b]); return { ok: true }; };
  const doc = { documentElement: { lang: 'es', setAttribute() {} }, addEventListener() {}, createElement: () => ({ style: {}, setAttribute() {}, children: [] }), body: { appendChild() {} }, getElementById: () => null, querySelectorAll: () => [] };
  const win = {
    Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { PushNotifications: Push, App: { getInfo: async () => ({ version: '1.0', build: '5' }), addListener() {} } } },
    AppState: { api, lang: 'es' }, addEventListener() {}, open() { return null; }, location: { href: '/', origin: 'capacitor://localhost' },
  };
  const sb = { window: win, document: doc, navigator: { onLine: true, userAgent: 'iPhone' }, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, location: win.location, setTimeout, clearTimeout, console, Promise };
  sb.window.document = doc;
  vm.createContext(sb);
  vm.runInContext(src.replace("var W=window,D=document,C=W.Capacitor;", "var W=window,D=document,C=W.Capacitor;"), sb);
  return { LN: win.LegacyNative, calls, store, listeners, loc: win.location };
}

test('native push stays off while NATIVE_PUSH_ENABLED is false', async () => {
  const { LN, calls } = loadNative({ enabled: false });
  assert.equal(LN.pushEnabled, false);
  assert.deepEqual({ ...(await LN.registerPush({ ask: true })) }, { ok: false, reason: 'native_push_not_enabled' });
  assert.equal(await LN.pushPermission(), 'unsupported');
  assert.deepEqual(calls, []);
});

test('native push: never asks without ask=true; asks once when the person turns it on; sends the token to the api', async () => {
  const quiet = loadNative({ enabled: true, perm: 'prompt' });
  const r0 = await quiet.LN.registerPush({ ask: false });
  assert.equal(r0.ok, false);
  assert.ok(!quiet.calls.includes('request'));

  const n = loadNative({ enabled: true, perm: 'prompt', after: 'granted' });
  const r = await n.LN.registerPush({ ask: true });
  assert.equal(r.ok, true);
  assert.ok(n.calls.includes('request'));
  const reg = n.calls.find((c) => Array.isArray(c) && c[0] === 'push_register_native');
  assert.equal(reg[1].platform, 'ios');
  assert.equal(reg[1].token, 'b'.repeat(64));
  assert.equal(reg[1].appVersion, '1.0(5)');
  assert.equal(n.LN.pushToken(), 'b'.repeat(64));

  await n.LN.unregisterPush();
  assert.ok(n.calls.some((c) => Array.isArray(c) && c[0] === 'push_unregister_native' && c[1].token === 'b'.repeat(64)));
  assert.equal(n.LN.pushToken(), '');
});

test('tapping a notification opens only in-app links', async () => {
  const n = loadNative({ enabled: true, perm: 'granted' });
  await n.LN.registerPush({ ask: false });
  const tap = n.listeners.pushNotificationActionPerformed;
  tap({ notification: { data: { url: '//evil.example/x' } } });
  tap({ notification: { data: { url: 'https://evil.example' } } });
  assert.equal(n.loc.href, '/');
  tap({ notification: { data: { url: '/#tours&offer=o1' } } });
  assert.equal(n.loc.href, '/#tours&offer=o1');
});
