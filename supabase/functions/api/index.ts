// Deal closed ("Trato cerrado"): on a Pending deal, Admin, that offer's agent, or the seller can close it in one step with the real closing date. Past dates are allowed (default today, America/Chicago). It does not wait for the client, agent and seller to confirm the date, and it does not use the future-only scheduler. The deal moves to Closed and the home to Sold (the existing 3-day Sold display still starts from sold_at). Clients cannot close a deal. No migration.
// EM receipt by the agent: the $1,000 deposit receipt (DEPOSIT_PROOF) is checked on the server before any file is stored: only the offer's own agent, its buyer-side client(s) or Admin may upload it (everyone else gets 403). The upload is stored in the same slot as the client's own (pipeline.depositDocs), the step log keeps who uploaded it (role AGENT / CLIENT / ADMIN, plus the uploader id as upBy), and an agent / Admin upload is also filed for the client (documents.on_behalf_of) and the client gets an in-app notice. Seller / Admin approval of the deposit and the Pending rule (owner pre-approval + documents approved + deposit approved) are unchanged. No migration.
// v61: native push (APNs for iPhone, FCM for Android; push_register_native / push_unregister_native, native_push_tokens) and fewer notifications: instant push only for actionable deal / showing events, one daily property push (~9 AM Chicago, default daily_push_mode=test_only; investors default to their own homes), the 7 AM digest became a Monday weekly report (in-app + email, no push), lock-screen text never shows names or money, quiet hours 9 PM-7 AM queue pushes until 7 AM (deadline warnings are sent early), per-person settings (notif_prefs_get / notif_prefs_set). Clients (favorites + own purchase) and sellers can now subscribe. Everything else from v60 is unchanged.
// v60: buyer documents. Each buyer can keep up to 3 ID files and 3 proof-of-income files per offer (DOC_SLOT events now carry multi / desc; docSlots.IDS and docPeople[].IDS list every ID, ID stays the newest for older apps; the 4th file is refused with 409 max_docs; Replace always works), and every document can carry an optional description (documents.description, migration 20261204120000, plus the kv document and the step log so it works before the migration). Everything from v59 is unchanged.
// v59: one main admin. admin@legacyownerfinance.net is the only email that grants admin besides role ADMIN. The existing admin row keeps its id and password; its email changes from admin@legacy.app (another company's domain) to this address. Signing in with admin@legacy.app is an alias only and does not grant admin. fer.okc94@gmail.com is no longer an admin bypass or a protected admin. Owner mail goes to admin@legacyownerfinance.net. The licensed default agent stays profile cmvrdnn1400059d7qvhmjlsxm (D2D-385TSN) on the agent account, not on the admin account. Clients with no agent yet are still offered to licensed agents; they are not assigned to the admin login. Admin can also open investor home, investor transactions, and company-member checks because myCompanyIds / requireApprovedInvestor treat an admin as approved for every company. Everything else from v58 is unchanged.
// v58: self-service account deletion is immediate. account_delete_request (signed in, password) now deletes the caller's account and personal data right away with the same purge Admin uses (purgeUserAccount, split out of adminDeleteUser; companies, homes and closed deals stay with the company). Admin accounts and the default agent still cannot self-delete. An audit row (kind SELF, status DONE, email + role only) is written; the owner gets an FYI email (never for fer.okc94+legacytest-* accounts). Response adds deleted: true. Everything from v57 is unchanged.
// v57: owner of record (listings.owner_of_record from the county assessor) is returned on the private offer owner object as ownerOfRecord, used as the seller name on the offer card. Guest / public listing rows and any view that already hides seller fields stay unchanged (the new columns are stripped there). tourListings selects owner_of_record; client listing upserts cannot overwrite these columns. Everything from v56 is unchanged.
// v55: seller/investor set-password invites. An admin_invites row with kind = 'INVESTOR' points at an existing INVESTOR account (created by Admin); its single-use link only sets that account's password (no new account, no role change). Plain admin invites (kind ADMIN, the default) are unchanged. Everything else unchanged.
// v54: offer documents are per buyer. Admin and the offer's own agent can upload for any buyer on the offer (forUserId) and soft-delete / restore a buyer's file (tour_offer_doc_remove / tour_offer_doc_restore; file and row kept; documents.uploaded_by / on_behalf_of / deleted_at / deleted_by + step log).
// v54 (base): Each buyer's ID + income slots are kept apart (DOC_SLOT events are keyed by the uploader, or by the buyer an offer's agent uploads for via forUserId); a buyer's Replace only replaces their own files. pipeline.docPeople lists every buyer with their own slots; pipeline.docSlots stays as the combined view for older app versions. Step 1 completion rule unchanged (an ID + proof of income on the offer). Everything from v53 is unchanged.
// v53: messages_peers (photos for the Mensajes conversation list: only people you have a conversation with; admins = Legacy logo). Everything from v52 is unchanged.
// v52: accepted offer invites connect the client to the inviting agent (+ admin backfill); Familia (families, family_members, family_invites; shared favorites/views/requests; family members become buyers on each other's open offers; agent inheritance). Everything from v51 is unchanged.
// v51: chat receipts (delivered_at when the recipient's app receives a message, seen_at when they open the conversation), messages_receipts action (sender's own messages + both avatars). Everything from v50 is unchanged.
// v50: Pending/NoEM retired. Not a selectable status any more; a write of PENDING_NO_EM (old cached app) leaves the home's status unchanged (admin) or is refused (seller). A home goes Pending automatically at 3/3 seller approvals (offer, documents, $1,000 EM). Everything from v49 is unchanged.
// v49: co-buyers share buyer files; agents (and Admin) can invite any email to their offer (offer_client_invites: email + in-app Accept/Decline for existing clients, sign-up auto-join for new emails; 14-day opaque token, cancellable). Everything from v48 is unchanged.
// v48: added clients are full buyer-side participants on any offer (same as the showing client: documents, $1,000 deposit, closing approval, funds, notices). Agents add only their own connected clients (email search is Admin-only). Offers made outside a showing get the showing-offer flow when a client is added (offer_doc_deadlines row with tour_id null), so Admin decisions there notify the agent + clients. Everything from v47 is unchanged.
// v47: clients can follow an offer read-only (offer_clients). The agent who made the offer or any Admin adds/removes them (offer_clients_list/add/remove); followers get the buyer-side in-app/push notices and see the offer in tour_list.followedOffers. legacytest and real accounts never mix. Everything from v46 is unchanged.
// v46: real investor account deletion for ADMIN only. The owner-admin (app_users.is_owner) deletes immediately after confirmation. Other admins create a pending request the owner must approve or reject. Audit every request, delete, approval and rejection in account_deletion_requests. Notify only the owner (in-app + push). Non-admins are refused. Safe-delete from v43 is unchanged (companies, homes, closed deals and documents are kept).
// v44: single-use, 7-day admin invite links (hashed token; no access until password is set).
// v43: admin Investors list safe delete (admin_investor_delete; flag defaults to test_only: only fer.okc94+legacytest-* accounts). Keeps companies, homes, closed deals and documents.
// v42: optional agent code at sign-up (no auto-assign); unassigned showing requests broadcast to agents in good standing (first accept wins and becomes the client agent); client can remove agent with a written reason; tour_link_agent. Test isolation unchanged.
// v39: showing cart + agent-claimed tours (first agent to accept wins), route by distance, 30-min reminders, feedback to Admin + owning company, 12-hour offer documents clock, client accounts cannot make offers, max 5 homes per showing for clients without a connected agent (connected clients send requests only to their agent, who approves/declines), agent bio. Gate: showing_tours_mode (default test_only). Preview: api-preview-showings.
// v37: company-based investor access (companies + company_members): every approved member of the owning company sees its homes, closed deals and full documents file; notices fan out to every approved member; Admin-only linking (preview / api-preview-company).
// v36: investor close/document notices + preferred_lang at register/session (preview / api-preview). Emails to real investors stay off until investor_close_notice_email=on; default is test_only (fer.okc94+legacytest-* only).
// v35: investors keep permanent access to their closed deals and documents after the 3-day Sold purge (investor_closed_deals snapshot).
// Legacy - Owner Finance server API v14: auth, sessions, email verification, gated data access,
// under-contract alerts, showing feedback, entry/exit visits, investor accounts,
// owner account notices, new-message email notices, unread message tracking (v15),
// and closing tools on accepted offers: closing date, inspection waiver, commission (cents), close / fell through (v16),
// and in-app account deletion requests that only mark the account and email the owner (v17).
// Client documents live in a PRIVATE bucket and are opened only through short-lived signed URLs after a permission check (v19).
// Investor screens stay off until investor_profiles and the listing owner columns exist.
// v22: every listing status change notifies approved agents (in-app + email + Web Push) from the database trigger; PENDING_EM is retired into PENDING; EM receipt upload promotes to PENDING.
// v23: real-time in-app alert + push (agents and Admin, outside 9 PM-7 AM Chicago), no per-change emails; one morning digest (7 AM Chicago): email+push+in-app for agents, push+in-app for Admin.
// v34: investor document access requires owning the home AND the home being under contract or closed (open, list, upload).
// v26: Admin can delete offers and accounts (server-enforced, both the shared state and the tables, with tombstones so stale screens cannot bring them back); anyone can delete their own notifications once read.
// Day-counter columns are never written. Prices are integer cents.
// Lockbox codes, commissions, and seller contact stay admin-only.
import { createClient } from "npm:@supabase/supabase-js@2";
import bcrypt from "npm:bcryptjs@2.4.3";
import nodemailer from "npm:nodemailer@6.9.14";
import webpush from "npm:web-push@3.6.7";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-session", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
class HttpErr extends Error { constructor(public status: number, public code: string, msg?: string) { super(msg || code); } }
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const KV_KEY = "legacy_of_state_v1";
const MAIN_ADMIN_EMAIL = "admin@legacyownerfinance.net";
const ADMIN_EMAILS = [MAIN_ADMIN_EMAIL];
const ADMIN_FALLBACK_PWS: string[] = []; // removed Nov 4 2026; use Forgot password
const CLIENT_FALLBACK_PWS: Record<string, string[]> = {}; // removed Nov 4 2026; use reset-by-email
const SECRET_USER_FIELDS = ["passwordHash", "password_hash", "resetCode", "resetExpires", "password"];
const enc = new TextEncoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64uStr = (s: string) => b64u(enc.encode(s));
const unb64u = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)));
const sha = async (t: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(t)))).map(b => b.toString(16).padStart(2, "0")).join("");
const normEmail = (e: unknown) => { const n = String(e || "").trim().toLowerCase(); if (n === "fernando@legacy.app") return "fer.okc94@gmail.com"; if (n === "admin@legacy.app") return "admin@legacyownerfinance.net"; return n; }; // login aliases only; they do not grant admin
const now = () => new Date().toISOString();
const uid = () => "u" + crypto.randomUUID().replace(/-/g, "").slice(0, 24);
const es = (lang: string, a: string, b: string) => (lang === "es" ? a : b);

let cfgCache: Record<string, string> | null = null, cfgAt = 0;
async function cfg(): Promise<Record<string, string>> {
  if (cfgCache && Date.now() - cfgAt < 30e3) return cfgCache;
  cfgAt = Date.now();
  const { data } = await db.from("app_private_config").select("key,value");
  cfgCache = Object.fromEntries((data || []).map((r: any) => [r.key, r.value]));
  return cfgCache!;
}
async function hmacKey() { const c = await cfg(); return crypto.subtle.importKey("raw", enc.encode(c.session_secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); }
async function signToken(u: any) {
  const p = b64uStr(JSON.stringify({ uid: u.id, exp: Date.now() + 30 * 864e5 }));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(), enc.encode(p)));
  return p + "." + b64u(sig);
}
async function readToken(t: string | null) {
  if (!t || !t.includes(".")) return null;
  const [p, s] = t.split(".");
  const sig = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - s.length % 4) % 4)), c => c.charCodeAt(0));
  if (!(await crypto.subtle.verify("HMAC", await hmacKey(), sig, enc.encode(p)))) return null;
  const pl = JSON.parse(unb64u(p + "==".slice(0, (4 - p.length % 4) % 4)));
  if (!pl.exp || pl.exp < Date.now()) return null;
  const { data } = await db.from("app_users").select("*").eq("id", pl.uid).maybeSingle();
  return data || null;
}
const isAdminRow = (r: any) => !!r && (r.role === "ADMIN" || ADMIN_EMAILS.includes(String(r.email || "").toLowerCase()));
const isAgentRow = (r: any) => !!r && r.role === "AGENT";
const isInvestorRow = (r: any) => !!r && r.role === "INVESTOR" && !isAdminRow(r);

// ---- SMTP ----
async function smtp() {
  const c = await cfg();
  const user = Deno.env.get("SMTP_USER") || c.smtp_user, pass = Deno.env.get("SMTP_PASS") || c.smtp_pass;
  if (!user || !pass) return null;
  return { user, t: nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } }) };
}
async function emailOn() { const c = await cfg(); return !!(await smtp()) && c.smtp_ok === "1"; }
async function sendMail(to: string, subject: string, html: string, text?: string) {
  const s = await smtp(); if (!s || !(await emailOn())) throw new HttpErr(503, "email_off");
  await s.t.sendMail({ from: `"Legacy - Owner Finance" <${s.user}>`, to, subject, html, ...(text ? { text } : {}) });
}
const mailHtml = (lang: string, title: string, code: string) => `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;border:2px solid #c9a227;padding:24px"><h2 style="color:#0b1f3a">Legacy - Owner Finance</h2><p>${title}</p><p style="font-size:32px;letter-spacing:6px;font-weight:bold;color:#0b1f3a">${code}</p><p style="color:#555">${es(lang, "Vence en 30 minutos. Si no lo pediste, ignora este correo.", "It expires in 30 minutes. If you didn't request it, ignore this email.")}</p></div>`;
async function issueCode(email: string, purpose: string, lang: string) {
  const key = purpose + ":" + email;
  const { data: prev } = await db.from("email_verifications").select("last_sent_at,sends").eq("email", key).maybeSingle();
  if (prev && Date.now() - new Date(prev.last_sent_at).getTime() < 45e3) throw new HttpErr(429, "wait");
  if (prev && prev.sends >= 8 && Date.now() - new Date(prev.last_sent_at).getTime() < 6 * 3600e3) throw new HttpErr(429, "too_many");
  const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  const title = purpose === "verify" ? es(lang, "Tu código para verificar tu correo es:", "Your email verification code is:") : es(lang, "Tu código para restablecer tu contraseña es:", "Your password reset code is:");
  const subj = purpose === "verify" ? es(lang, `Tu código de verificación: ${code}`, `Your verification code: ${code}`) : es(lang, `Código para restablecer contraseña: ${code}`, `Password reset code: ${code}`);
  await sendMail(email, subj, mailHtml(lang, title, code));
  const resetCount = prev && Date.now() - new Date(prev.last_sent_at).getTime() >= 6 * 3600e3;
  await db.from("email_verifications").upsert({ email: key, code_hash: await sha(key + ":" + code), expires_at: new Date(Date.now() + 30 * 60e3).toISOString(), attempts: 0, sends: resetCount ? 1 : (prev?.sends || 0) + 1, last_sent_at: now() });
}
async function checkCode(email: string, purpose: string, code: string) {
  const key = purpose + ":" + email;
  const { data: v } = await db.from("email_verifications").select("*").eq("email", key).maybeSingle();
  if (!v || new Date(v.expires_at).getTime() < Date.now()) throw new HttpErr(400, "expired");
  if (v.attempts >= 6) throw new HttpErr(429, "too_many");
  if (v.code_hash !== await sha(key + ":" + String(code || "").trim())) { await db.from("email_verifications").update({ attempts: v.attempts + 1 }).eq("email", key); throw new HttpErr(400, "bad_code"); }
  await db.from("email_verifications").delete().eq("email", key);
}


// Submission receipts use existing messages as a durable, cross-save/write dedupe key.
// Never include private listing fields or trust a submitted recipient email/address.
const CONFIRMATION_TYPES = ["OFFER_CONFIRMATION", "SHOWING_CONFIRMATION"];
const htmlEscape = (v: string) => v.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
function receiptLanguage(requested: unknown, saved: any): string {
  const valid = (v: unknown) => v === "es" || v === "en";
  return valid(requested) ? String(requested) : valid(saved?.lang) ? saved.lang : valid(saved?.language) ? saved.language : "es";
}
function submissionMail(kind: string, lang: string, listing: any) {
  // Strip the house number even when an approximate street label is present.
  const street = String(listing.approx_location?.streetOnly || listing.address || "").replace(/^\s*\d+[A-Za-z\-]*\s+/, "").trim();
  const home = [street, String(listing.city || "").trim()].filter(Boolean).join(", ") || es(lang, "la propiedad seleccionada", "the selected home");
  const offer = kind === "offers";
  const title = offer ? es(lang, "Recibimos tu oferta", "We received your offer") : es(lang, "Recibimos tu solicitud de cita", "We received your showing request");
  const thanks = offer ? es(lang, `Gracias por enviar tu oferta para ${home}.`, `Thank you for submitting your offer for ${home}.`) : es(lang, `Gracias por solicitar una cita para ${home}.`, `Thank you for requesting a showing for ${home}.`);
  const reply = es(lang, "Te daremos respuesta lo antes posible.", "We will get back to you as soon as possible.");
  const docsTitle = es(lang, "Documentos que necesitarás:", "Documents you will need:");
  const docs = lang === "es" ? [
    "Comprobantes de ingreso (estados de cuenta del banco, talones de cheque, carta del empleador si el ingreso es en efectivo, etc.), de 1 a 3 meses; entre más, mejor.",
    "Cualquier tipo de ID vigente (ID del estado, licencia de conducir, matrícula consular, pasaporte, etc.). Consulta a tu agente para cualquier pregunta."
  ] : [
    "Proof of income (bank statements, pay stubs, an employer letter if income is cash, etc.), 1–3 months; more is better.",
    "Any valid ID (state ID, driver's license, matrícula consular, passport, etc.). Ask your agent if you have any questions."
  ];
  const body = `${thanks}\n${reply}${offer ? `\n\n${docsTitle}\n${docs.map(d => "- " + d).join("\n")}` : ""}`;
  const text = `Legacy - Owner Finance\nBrokerage By: KLC Real Estate, LLC\n\n${title}\n\n${body}`;
  const html = `<div lang="${lang}" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokerage By: KLC Real Estate, LLC</p><h3>${htmlEscape(title)}</h3><p>${htmlEscape(thanks)}</p><p>${htmlEscape(reply)}</p>${offer ? `<h4>${htmlEscape(docsTitle)}</h4><ul>${docs.map(d => `<li style="margin-bottom:12px">${htmlEscape(d)}</li>`).join("")}</ul>` : ""}</div>`;
  return { subject: `${title} | Legacy - Owner Finance`, text, html, body: `Legacy - Owner Finance\n${body}` };
}
async function confirmSubmission(me: any, kind: string, item: any, requestedLang: unknown) {
  try {
    const listingId = item.listing_id || item.listingId;
    if (!item.id || !listingId || (item.user_id || item.userId) !== me.id) return;
    const [{ data: listing, error: listingError }, { value: kv }] = await Promise.all([
      db.from("listings").select("address,city,approx_location").eq("id", listingId).maybeSingle(), getKv()
    ]);
    if (listingError || !listing) return;
    const saved = (kv.users || []).find((u: any) => u.id === me.id) || me;
    const lang = receiptLanguage(requestedLang, saved);
    const mail = submissionMail(kind, lang, listing);
    const id = `submission-confirmation:${kind}:${item.id}`;
    // INSERT, not upsert: only the successful insert sends mail, even if both paths race.
    const { error } = await db.from("messages").insert({ id, sender_id: "legacy-system", receiver_id: me.id, listing_id: listingId, action_type: kind === "offers" ? "OFFER_CONFIRMATION" : "SHOWING_CONFIRMATION", body: mail.body, created_at: now() });
    if (error) { if (error.code !== "23505") console.error("submission confirmation message failed", error.code); return; }
    try { await sendMail(me.email, mail.subject, mail.html, mail.text); }
    catch (_) { console.error("submission confirmation email failed", kind, item.id); }
  } catch (_) { console.error("submission confirmation failed", kind, item.id); }
}
function scheduleConfirmations(me: any, entries: any[], requestedLang: unknown) {
  if (!entries.length) return;
  const task = Promise.all(entries.map(({ kind, item }) => confirmSubmission(me, kind, item, requestedLang))).catch(() => { console.error("submission confirmations failed"); });
  // Supported by the Supabase Edge Runtime; completion does not delay the saved response.
  const runtime = (globalThis as any).EdgeRuntime;
  if (runtime?.waitUntil) runtime.waitUntil(task);
}
async function newKvSubmissions(me: any, previous: any, next: any) {
  return ["offers", "showings"].flatMap(kind => {
    const known = new Set((previous[kind] || []).map((x: any) => x.id));
    return (next[kind] || []).filter((x: any) => x?.id && x.userId === me.id && !known.has(x.id)).map((item: any) => ({ kind, item }));
  });
}

// ---- KV state ----
async function getKv() { const { data } = await db.from("app_kv_store").select("value,updated_at").eq("key", KV_KEY).maybeSingle(); return { value: (data?.value || {}) as any, updated_at: data?.updated_at || null }; }
async function putKv(v: any) { const ts = now(); applyTombstones(v); v.users = (v.users || []).map(stripUser); const { error } = await db.from("app_kv_store").upsert({ key: KV_KEY, value: v, updated_at: ts }); if (error) throw new HttpErr(500, "db", error.message); return ts; }
function stripUser(u: any) { const c = { ...u }; SECRET_USER_FIELDS.forEach(k => delete c[k]); return c; }
function rowPublic(r: any) { const c = { ...r }; delete c.password_hash; return c; }
function rowToUser(r: any, kvU: any = {}) {
  return stripUser({ ...kvU, id: r.id, isOwner: !!r.is_owner, email: r.email, name: r.name, phone: r.phone, role: r.role, avatarUrl: r.avatar_url, brokerage: r.brokerage, folderSlug: r.folder_slug, driveFolderUrl: r.drive_folder_url, agentProfile: r.agent_profile, buyerProfile: r.buyer_profile, emailVerified: r.email_verified, createdAt: kvU.createdAt || r.created_at, updatedAt: r.updated_at, preferredLang: r.preferred_lang === "en" || r.preferred_lang === "es" ? r.preferred_lang : null });
}

const chicagoYmd = (d: Date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
/** Preferred datetime from datetime-local is Chicago wall time without zone; ISO-Z converts through Chicago. */
function preferredYmd(preferredAt: string): string {
  const s = String(preferredAt || "").trim();
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(s) && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (isNaN(d.getTime())) return s.slice(0, 10);
  return chicagoYmd(d);
}
async function loadApprovedShowings() {
  const { data } = await db.from("showings").select("id,listing_id,preferred_at,status").eq("status", "APPROVED");
  return data || [];
}
function todayApprovedPayload(rows: any[]) {
  const today = chicagoYmd();
  return rows
    .filter((r: any) => preferredYmd(r.preferred_at) === today)
    .map((r: any) => ({ listingId: r.listing_id, preferredAt: r.preferred_at }))
    .sort((a: any, b: any) => String(a.preferredAt).localeCompare(String(b.preferredAt)));
}
async function calendarApprovedPayload(rows: any[]) {
  const ids = [...new Set(rows.map((r: any) => r.listing_id).filter(Boolean))];
  let listingMap = new Map<string, any>();
  if (ids.length) {
    const { data: ls } = await db.from("listings").select("id,address,city,state,zip,status,public_title").in("id", ids);
    listingMap = new Map((ls || []).map((l: any) => [l.id, l]));
  }
  return rows
    .map((r: any) => {
      const l = listingMap.get(r.listing_id) || {};
      return {
        id: r.id,
        listingId: r.listing_id,
        preferredAt: r.preferred_at,
        address: l.address || "",
        city: l.city || "",
        state: l.state || "OK",
        zip: l.zip || "",
        listingStatus: l.status || null,
        publicTitle: l.public_title || null,
      };
    })
    .sort((a: any, b: any) => String(a.preferredAt).localeCompare(String(b.preferredAt)));
}

const OWN_KEYS = ["userId", "fromUserId", "toUserId", "buyerId", "clientId"];
const OWNED_ARRAYS = ["offers", "messages", "favorites", "propertyViews", "showings", "documents", "propertyRequests"];

function visibleUserIds(me: any, kv: any, rows: any[]) {
  if (isAdminRow(me)) return null; // all
  const ids = new Set<string>([me.id]);
  rows.forEach(r => { if (isAdminRow(r) || isAgentRow(r)) ids.add(r.id); });
  if (isAgentRow(me)) {
    const myAp = new Set((kv.agentProfiles || []).filter((a: any) => a.userId === me.id).map((a: any) => a.id));
    (kv.buyerProfiles || []).forEach((b: any) => { if (myAp.has(b.agentId)) ids.add(b.userId); });
  }
  return ids;
}
const ownedBy = (item: any, ids: Set<string>) => OWN_KEYS.some(k => item && item[k] && ids.has(item[k]));

function sanitizeListingRow(r: any) {
  const street = (r.approx_location && r.approx_location.streetOnly) || String(r.address || "").replace(/^\s*\d+[A-Za-z\-]*\s+/, "").trim();
  return { id: r.id, slug: null, address: street, city: r.city, state: r.state, zip: r.zip, status: r.status, beds: r.beds, baths: r.baths, sqft: r.sqft, garage: r.garage, year_built: r.year_built,
    public_title: r.public_title, public_summary: r.public_summary, photo_url: r.photo_url, photo_urls: r.photo_urls, photos_url: r.photos_url, video_url: null, listing_url: null,
    latitude: null, longitude: null, approx_location: r.approx_location, areas: r.areas, sold_at: r.sold_at, created_at: r.created_at, updated_at: r.updated_at, listed_at: r.first_active_date ?? r.created_at ?? null,
    asking_price: null, down_payment: null, monthly_payment: null, term_years: null, description: "" };
}

const DC_KEYS = ["listed_at", "first_active_date", "active_since", "active_days_accum", "pending_since", "pending_days_accum", "days_active", "days_pending", "daycount_backfill_source"];
const ctDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const ctDayDiff = (since: string | null) => { if (!since) return 0; const a = Date.parse(ctDate(new Date(since)) + "T00:00:00Z"), b = Date.parse(ctDate(new Date()) + "T00:00:00Z"); return Math.max(0, Math.round((b - a) / 86400000)); };
function withDayCounters(r: any) {
  const { daycount_backfill_source, ...rest } = r;
  const aa = Number(r.active_days_accum || 0), pa = Number(r.pending_days_accum || 0);
  return { ...rest, listed_at: r.first_active_date ?? r.created_at ?? null, first_active_date: r.first_active_date ?? null, active_since: r.active_since ?? null, active_days_accum: aa, pending_since: r.pending_since ?? null, pending_days_accum: pa,
    days_active: aa + (r.status === "AVAILABLE" ? ctDayDiff(r.active_since) : 0), days_pending: pa + (r.status === "PENDING" ? ctDayDiff(r.pending_since) : 0) };
}

// v38 (prod parity): test homes (id or slug starting with "legacytest") never appear in listings responses.
const isTestListing = (l: any) => !!l && (/^legacytest/i.test(String(l.id || "")) || /^legacytest/i.test(String(l.slug || "")));
const noTestListings = (rows: any) => (rows || []).filter((l: any) => !isTestListing(l));

async function buildState(me: any) {
  const [{ value: kv0, updated_at }, { data: lrows0 }] = await Promise.all([getKv(), db.from("listings").select("*")]);
  const lrows = me && (isAdminRow(me) || isLegacyTestEmail(me.email)) ? (lrows0 || []) : noTestListings(lrows0); // v39: fake legacytest homes only for Admin + legacytest accounts
  const kv = Array.isArray(kv0?.listings) && kv0.listings.some(isTestListing) ? { ...kv0, listings: noTestListings(kv0.listings) } : kv0;
  const approvedRows = await loadApprovedShowings();
  const todayApprovedShowings = todayApprovedPayload(approvedRows);
  if (!me) {
    return { me: null, updatedAt: updated_at, listRows: (lrows || []).map(sanitizeListingRow), userRows: [],
      todayApprovedShowings,
      approvedShowingsCalendar: [],
      kv: { appTitle: kv.appTitle, appSubtitle: kv.appSubtitle, removedSoldIds: kv.removedSoldIds || [], soldRuleCutoffIso: kv.soldRuleCutoffIso,
        listings: (kv.listings || []).map((l: any) => ({ id: l.id, status: l.status, soldAt: l.soldAt, updatedAt: l.updatedAt })).filter(() => false) } };
  }
  const { data: urows } = await db.from("app_users").select("*");
  const rows = urows || [];
  const vis = visibleUserIds(me, kv, rows);
  const out: any = { ...kv };
  const { data: confirmations } = await db.from("messages").select("id,sender_id,receiver_id,listing_id,action_type,body,created_at").eq("receiver_id", me.id).in("action_type", CONFIRMATION_TYPES);
  const messageMap = new Map((kv.messages || []).map((m: any) => [m.id, m]));
  (confirmations || []).forEach((m: any) => messageMap.set(m.id, { id: m.id, fromUserId: m.sender_id, toUserId: m.receiver_id, listingId: null, kind: "MESSAGE", body: m.body, createdAt: m.created_at }));
  out.messages = [...messageMap.values()].sort((a: any, b: any) => String(a.createdAt).localeCompare(String(b.createdAt)));
  out.users = (kv.users || []).filter((u: any) => !vis || vis.has(u.id)).map(stripUser);
  if (vis) {
    const own = new Set<string>([me.id]);
    if (isAgentRow(me)) { const myAp = new Set((kv.agentProfiles || []).filter((a: any) => a.userId === me.id).map((a: any) => a.id)); (kv.buyerProfiles || []).forEach((b: any) => { if (myAp.has(b.agentId)) own.add(b.userId); }); }
    OWNED_ARRAYS.forEach(k => { out[k] = (out[k] || []).filter((x: any) => ownedBy(x, own)); });
    out.buyerProfiles = (kv.buyerProfiles || []).filter((b: any) => own.has(b.userId));
    out.agentProfiles = (kv.agentProfiles || []).map((a: any) => a.userId === me.id ? a : { id: a.id, userId: a.userId, brokerage: a.brokerage, licenseNumber: a.licenseNumber, licenseState: a.licenseState, licenseStatus: a.licenseStatus, accessStatus: a.accessStatus, licenseHolderName: a.licenseHolderName });
    delete out.closedArchive; delete out.masterDriveFolderUrl;
    if (out.defaultAgent) out.defaultAgent = { ...out.defaultAgent, inviteCode: undefined };
  }
  out.documents = (out.documents || []).map(docOut);
  if (vis && Array.isArray(out.listings)) out.listings = out.listings.map((l: any) => stripListingSecrets(l));
  const kvUsers = new Map((kv.users || []).map((u: any) => [u.id, u]));
  const profiles = await investorProfilesFor(me);
  const meOut = rowToUser(me, kvUsers.get(me.id) || {});
  if (isInvestorRow(me)) {
    const p = profiles.get(me.id);
    if (p) {
      meOut.investorProfile = investorPublic(p);
      meOut.approvalStatus = p.approval_status;
    } else if (!meOut.approvalStatus) meOut.approvalStatus = "PENDING";
  }
  const pendingInvestor = isInvestorRow(me) && meOut.approvalStatus !== "APPROVED";
  // v37: the companies this person belongs to (id + name only). Pending investors get none.
  const myCos = isInvestorRow(me) && !pendingInvestor ? await myCompanyIds(me) : new Set<string>();
  if (isInvestorRow(me)) meOut.companies = pendingInvestor ? [] : await companiesByIds([...myCos]);
  meOut.isOwner = isOwnerAdmin(me);
  const canCal = isAdminRow(me) || isAgentRow(me);
  const investorDeletes = isAdminRow(me) ? await listInvestorDeleteRequests(me) : [];
  const userRows = rows.filter(r => !vis || vis.has(r.id)).map((r: any) => {
    const pub = rowPublic(r);
    if (isAdminRow(me)) {
      const p = profiles.get(r.id);
      if (p) pub.investor_profile = investorPublic(p);
    }
    return pub;
  });
  return {
    me: meOut,
    updatedAt: (confirmations || []).reduce((latest: string | null, m: any) => !latest || m.created_at > latest ? m.created_at : latest, updated_at),
    kv: out,
    listRows: pendingInvestor ? (lrows || []).map(sanitizeListingRow) : (lrows || []).map((r: any) => presentListing(r, me, myCos)),
    userRows,
    todayApprovedShowings,
    approvedShowingsCalendar: canCal ? await calendarApprovedPayload(approvedRows) : [],
    investorDeletes,
  };
}

async function saveState(me: any, incoming: any, requestedLang?: unknown) {
  const { value: kv } = await getKv();
  if (isAdminRow(me)) {
    const next = { ...kv, ...incoming };
    next.deletedIds = kv.deletedIds; // v26: tombstones are server-owned
    next.offers = keepTerminalOffers(kv.offers, next.offers);
    if (Array.isArray(next.listings) && Array.isArray(kv.listings)) {
      const prev = new Map<string, any>((kv.listings || []).filter((l: any) => l?.id).map((l: any) => [l.id, l]));
      const moving = next.listings.filter((l: any) => l?.id && prev.has(l.id) && GUARDED_STATUS.has(String(l.status || "").toUpperCase()) && String(prev.get(l.id).status || "").toUpperCase() !== String(l.status || "").toUpperCase());
      if (moving.length) {
        const locked = await testLockedListings(moving.map((l: any) => l.id), next.offers);
        if (locked.size) next.listings = next.listings.map((l: any) => { if (!l?.id || !locked.has(l.id) || !moving.includes(l)) return l; const p = prev.get(l.id); background(logTestStatusBlocked(l.id, p.status, l.status, "kv_save", me)); return { ...l, status: p.status, soldAt: p.soldAt ?? null }; });
      }
    }
    // v19: a document that has a stored file keeps the server's copy (no URL), even if a stale admin screen sends an old one back.
    if (Array.isArray(next.documents)) { const srv = new Map((kv.documents || []).filter((d: any) => d?.hasFile).map((d: any) => [d.id, d])); next.documents = next.documents.map((d: any) => (d && srv.has(d.id) ? srv.get(d.id) : d)); }
    // users: keep server list, merge non-secret fields from admin's copy
    const inc = new Map((incoming.users || []).map((u: any) => [u.id, u]));
    const merged = new Map((kv.users || []).map((u: any) => [u.id, { ...u, ...(inc.get(u.id) || {}) }]));
    (incoming.users || []).forEach((u: any) => { if (!merged.has(u.id)) merged.set(u.id, u); });
    next.users = [...merged.values()];
    const created = await newKvSubmissions(me, kv, next);
    const knownUserIds = new Set((kv.users || []).map((u: any) => u.id));
    const newAccounts = (next.users || []).filter((u: any) => u?.id && !knownUserIds.has(u.id) && NOTICE_ROLES.has(String(u.role || "").toUpperCase()));
    const newMsgs = newKvMessages(me, kv, next);
    const ts = await putKv(next);
    scheduleConfirmations(me, created, requestedLang);
    newAccounts.forEach((u: any) => background(notifyAccountCreated({ id: u.id, role: u.role, name: u.name, email: u.email, business: u.investorProfile?.businessName || u.brokerage })));
    if (newMsgs.length) background(notifyNewMessages(newMsgs));
    try { await syncInvestorApprovals(kv.users || [], next.users || []); }
    catch (e) { console.error("investor approval sync failed", (e as Error).message); }
    return ts;
  }
  const vis = new Set([me.id]);
  if (isAgentRow(me)) { const myAp = new Set((kv.agentProfiles || []).filter((a: any) => a.userId === me.id).map((a: any) => a.id)); (kv.buyerProfiles || []).forEach((b: any) => { if (myAp.has(b.agentId)) vis.add(b.userId); }); }
  const next = { ...kv };
  // v18: an investor's kv documents are limited to FINAL_CONTRACT on their own eligible homes.
  const invDocOk = new Map<string, boolean>();
  if (isInvestorRow(me) && Array.isArray(incoming.documents)) {
    for (const d of incoming.documents) {
      if (!d || !d.id || d.userId !== me.id) continue;
      const known = (kv.documents || []).some((x: any) => x.id === d.id && x.userId === me.id);
      invDocOk.set(d.id, known || await investorDocAllowed(me, d.listingId, d.docType));
    }
  }
  OWNED_ARRAYS.forEach(k => {
    if (!Array.isArray(incoming[k])) return;
    const incMine = incoming[k].filter((x: any) => x && x.id && (x.userId === me.id || x.fromUserId === me.id || (isAgentRow(me) && ownedBy(x, vis))) && !(k === "documents" && isInvestorRow(me) && invDocOk.get(x.id) !== true) && !(k === "documents" && typeof x.dataUrl === "string" && x.dataUrl.startsWith("data:")));
    if (k === "documents") incMine.forEach((x: any) => { delete x.storagePath; });
    const incIds = new Set(incMine.map((x: any) => x.id));
    const keepOthers = (kv[k] || []).filter((x: any) => !(x.userId === me.id || x.fromUserId === me.id) || incIds.has(x.id));
    const m = new Map(keepOthers.map((x: any) => [x.id, x]));
    incMine.forEach((x: any) => { const prev: any = m.get(x.id); if (prev && k === "offers") { m.set(x.id, { ...x, status: prev.status, adminNotes: prev.adminNotes, counterPrice: prev.counterPrice, counterDown: prev.counterDown, counterMonthly: prev.counterMonthly, respondedAt: prev.respondedAt, docsUnlocked: prev.docsUnlocked }); } else if (prev && k === "showings") { m.set(x.id, { ...x, status: prev.status }); } else if (!prev) m.set(x.id, k === "offers" ? { ...x, status: "SUBMITTED", adminNotes: undefined, counterPrice: undefined, counterDown: undefined, counterMonthly: undefined, respondedAt: undefined, docsUnlocked: undefined } : k === "showings" ? { ...x, status: "REQUESTED" } : x); else m.set(x.id, x); });
    next[k] = [...m.values()];
  });
  ["buyerProfiles", "agentProfiles"].forEach(k => {
    if (!Array.isArray(incoming[k])) return;
    const mine = incoming[k].find((x: any) => x && x.userId === me.id);
    if (!mine) return;
    const arr = [...(kv[k] || [])]; const i = arr.findIndex((x: any) => x.userId === me.id);
    const safe = k === "buyerProfiles" ? { ...(i >= 0 ? arr[i] : {}), ...mine, agentId: i >= 0 ? arr[i].agentId : mine.agentId, accountStatus: i >= 0 ? arr[i].accountStatus : "ACTIVE" } : { ...(i >= 0 ? arr[i] : {}), brokerage: mine.brokerage, licenseNumber: mine.licenseNumber, ...(typeof mine.bio === "string" ? { bio: mine.bio.trim().slice(0, 600) } : {}), id: i >= 0 ? arr[i].id : mine.id, userId: me.id };
    if (i >= 0) arr[i] = safe; else arr.push(safe); next[k] = arr;
  });
  const myInc = (incoming.users || []).find((u: any) => u && u.id === me.id);
  if (myInc) { next.users = (kv.users || []).map((u: any) => u.id === me.id ? { ...u, name: myInc.name ?? u.name, phone: myInc.phone ?? u.phone, avatarUrl: myInc.avatarUrl ?? u.avatarUrl, brokerage: myInc.brokerage ?? u.brokerage, updatedAt: now() } : u); }
  let created = await newKvSubmissions(me, kv, next);
  // v39: drop (never throw, so one stale item cannot block every later save) offers made from client accounts.
  if (me.role === "BUYER" && !isAdminRow(me) && created.length) {
    const drop = new Set<string>();
    created.filter((c: any) => c.kind === "offers").forEach((c: any) => drop.add(c.item.id));
    if (drop.size) { next.offers = (next.offers || []).filter((x: any) => !drop.has(x?.id)); next.showings = (next.showings || []).filter((x: any) => !drop.has(x?.id)); created = created.filter((c: any) => !drop.has(c.item.id)); console.warn("v39 dropped client items", drop.size); }
  }
  const newMsgs = newKvMessages(me, kv, next);
  const ts = await putKv(next);
  scheduleConfirmations(me, created, requestedLang);
  if (newMsgs.length) background(notifyNewMessages(newMsgs));
  if (!isAdminRow(me) && created.some((c: any) => c.kind === "offers")) background(linkTourOffers(me, created.filter((c: any) => c.kind === "offers")));
  return ts;
}

const PROFILE_COLS = ["name", "phone", "avatar_url", "brokerage", "folder_slug", "drive_folder_url", "agent_profile", "buyer_profile"]; // is_owner, email, password_hash and approval are never accepted from this write path
async function userRowUpsert(me: any, row: any) {
  if (!row || !row.id) throw new HttpErr(400, "bad_row");
  if (row.id !== me.id && !isAdminRow(me)) throw new HttpErr(403, "forbidden");
  const patch: any = { updated_at: now() };
  PROFILE_COLS.forEach(c => { if (c in row) patch[c] = row[c]; });
  if (isAdminRow(me) && row.role && row.id !== me.id) patch.role = row.role;
  const { data: before } = patch.role ? await db.from("app_users").select("role,name,email,brokerage").eq("id", row.id).maybeSingle() : { data: null as any };
  const { error } = await db.from("app_users").update(patch).eq("id", row.id);
  if (error) throw new HttpErr(500, "db", error.message);
  if (before && patch.role && before.role !== patch.role) background(notifyAccountCreated({ id: row.id, role: patch.role, name: before.name, email: before.email, business: before.brokerage }, "ROLE_CHANGED"));
}
const TABLE_OWNER: Record<string, string> = { favorites: "user_id", property_views: "user_id", messages: "sender_id", offers: "user_id", showings: "user_id", documents: "user_id" };
// v18: investors may only ever add the FINAL_CONTRACT document, and only to their own homes that are under contract or sold.
// v34: the same rule gates opening/downloading: an investor reaches client documents only on homes they own
// (listings.investor_id) and only while that home is under contract (Pending) or closed (Sold/Closed).
const INVESTOR_DOC_STATUSES = new Set(["PENDING", "PENDING_NO_EM", "PENDING_EM", "UNDER_CONTRACT", "SOLD", "CLOSED"]);
async function investorListingEligible(me: any, listingId: unknown) {
  if (!me || !listingId) return false;
  // v37: the gate is membership in the company that owns the home (listings.company_id), not listings.investor_id.
  const cos = await myCompanyIds(me);
  if (!cos.size) return false;
  const { data } = await db.from("listings").select("id,company_id,status").eq("id", String(listingId)).maybeSingle();
  if (data) return ownsCompanyRow(cos, data) && INVESTOR_DOC_STATUSES.has(String(data.status || "").toUpperCase().trim());
  // v35: the home was removed from listings (3-day Sold purge / Admin delete). Members keep access to it
  // through the company's private closed-deal snapshot.
  const { data: snap } = await db.from("investor_closed_deals").select("listing_id,company_id").eq("listing_id", String(listingId)).maybeSingle();
  return ownsCompanyRow(cos, snap);
}
// v35: closed deals whose listing row was purged. Private to the owning investor; never public, never commission.
async function purgedClosedDeals(cos: Set<string>, liveIds: string[]) {
  if (!cos.size) return [] as any[];
  const { data, error } = await db.from("investor_closed_deals").select("listing_id,company_id,address,city,state,zip,status,asking_price,sold_price,sold_at,closing_date,closed_at").in("company_id", [...cos]);
  if (error) { console.warn("investor_closed_deals", error.message); return [] as any[]; }
  const live = new Set(liveIds);
  return (data || []).filter((r: any) => !live.has(r.listing_id)).map((r: any) => ({ id: r.listing_id, companyId: r.company_id || null, address: r.address || "", city: r.city || "", state: r.state || "OK", zip: r.zip || "", status: r.status || "SOLD", inspectionAt: null, soldAt: r.sold_at || r.closed_at || null, closingDate: r.closing_date || null, askingPrice: r.asking_price ?? null, soldPrice: r.sold_price ?? null, archived: true }));
}
async function closingInfoFor(ids: string[]) {
  const m = new Map<string, any>();
  if (!ids.length) return m;
  const { data } = await db.from("offer_closings").select("listing_id,offer_id,closing_date,closed_at,outcome").in("listing_id", ids);
  const closed = (data || []).filter((c: any) => String(c.outcome || "").toUpperCase() === "CLOSED");
  const offerIds = closed.map((c: any) => c.offer_id).filter(Boolean);
  const { data: offs } = offerIds.length ? await db.from("offers").select("id,offered_price").in("id", offerIds) : { data: [] as any[] };
  const price = new Map((offs || []).map((o: any) => [o.id, o.offered_price]));
  closed.forEach((c: any) => m.set(c.listing_id, { closingDate: c.closing_date || null, closedAt: c.closed_at || null, soldPrice: price.get(c.offer_id) ?? null }));
  return m;
}
async function investorDocAllowed(me: any, listingId: unknown, category: unknown) {
  if (String(category || "").toUpperCase() !== "FINAL_CONTRACT" || !listingId) return false;
  return investorListingEligible(me, listingId);
}

// v39 (Nov 24, 5:07 PM): test isolation. An offer from a fer.okc94+legacytest-* account (buyer, client or agent) can never
// move a real home to Pending / Sold, through any path (Admin accept, kv save, EM, seller approvals, close). The change is
// only simulated on the offer. A home is "test-locked" when it has a live test offer and no live offer from a real account.
const GUARDED_STATUS = new Set(["PENDING", "PENDING_NO_EM", "PENDING_EM", "UNDER_CONTRACT", "SOLD", "CLOSED"]);
const DEAD_OFFER = new Set(["REJECTED", "DECLINED", "WITHDRAWN", "CANCELLED", "CANCELED", "INVALIDATED", "FELL_THROUGH", "DELETED"]);
// v39 (10:02 PM): fake legacytest homes are never test-locked — they really go Pending / Sold so the full flow can be tested.
const isTestHomeId = (id: unknown) => /^legacytest/i.test(String(id || ""));
async function testLockedListings(listingIds: string[], kvOffers?: any[]): Promise<Set<string>> {
  const ids = [...new Set(listingIds.filter(Boolean).map(String))].filter(id => !isTestHomeId(id));
  const out = new Set<string>();
  if (!ids.length) return out;
  try {
    const kvo = kvOffers || ((await getKv()).value.offers || []);
    const per = new Map<string, { users: Set<string>; emails: Set<string> }[]>();
    const add = (lid: string, users: any[], emails: any[]) => { if (!ids.includes(lid)) return; const a = per.get(lid) || []; a.push({ users: new Set(users.filter(Boolean).map(String)), emails: new Set(emails.filter(Boolean).map(String)) }); per.set(lid, a); };
    for (const o of kvo) if (o?.listingId && !DEAD_OFFER.has(String(o.status || "").toUpperCase())) add(String(o.listingId), [o.userId, o.agentId, o.clientUserId], [o.buyerEmail, o.email]);
    const [{ data: orows }, { data: drows }, { data: crows }] = await Promise.all([
      db.from("offers").select("id,listing_id,user_id,buyer_email,status").in("listing_id", ids),
      db.from("offer_doc_deadlines").select("offer_id,listing_id,agent_user_id,client_user_id,invalidated_at").in("listing_id", ids),
      db.from("offer_closings").select("offer_id,listing_id,agent_user_id,buyer_user_id,outcome").in("listing_id", ids),
    ]);
    (orows || []).forEach((r: any) => { if (!DEAD_OFFER.has(String(r.status || "").toUpperCase())) add(r.listing_id, [r.user_id], [r.buyer_email]); });
    (drows || []).forEach((r: any) => { if (!r.invalidated_at) add(r.listing_id, [r.agent_user_id, r.client_user_id], []); });
    (crows || []).forEach((r: any) => { if (!r.outcome || r.outcome === "PENDING") add(r.listing_id, [r.agent_user_id, r.buyer_user_id], []); });
    const allUsers = new Set<string>(); per.forEach(a => a.forEach(x => x.users.forEach(u => allUsers.add(u))));
    const emailOf = new Map<string, string>();
    if (allUsers.size) { const { data: us } = await db.from("app_users").select("id,email").in("id", [...allUsers]); (us || []).forEach((u: any) => emailOf.set(u.id, String(u.email || ""))); }
    per.forEach((arr, lid) => {
      const isTest = (x: { users: Set<string>; emails: Set<string> }) => [...x.emails].some(isLegacyTestEmail) || [...x.users].some(u => isLegacyTestEmail(emailOf.get(u)));
      const test = arr.filter(isTest), real = arr.filter(x => !isTest(x) && ([...x.users].some(u => emailOf.has(u)) || x.emails.size));
      if (test.length && !real.length) out.add(lid);
    });
  } catch (e) { console.error("test lock check failed", (e as Error).message); listingIds.forEach(id => out.add(String(id))); }
  return out;
}
async function logTestStatusBlocked(listingId: string, from: string, to: string, via: string, me: any) {
  try { await logEvent("TEST_STATUS_SIMULATED", listingId, me?.id || "legacy-system", { from, to, via }); } catch (_) { /* best effort */ }
  console.log("test status simulated", listingId, from, "->", to, via);
}
async function tableWrite(me: any, table: string, rows: any, del?: string, requestedLang?: unknown) {
  if (table === "app_users") { for (const r of [].concat(rows || [])) await userRowUpsert(me, r); return; }
  if (table === "app_kv_store") throw new HttpErr(400, "use_save");
  if (table === "listings") {
    if (isAdminRow(me)) {
      if (del) { const id = /^id=eq\.(.+)$/.exec(del)?.[1]; if (!id) throw new HttpErr(400, "bad_filter"); await db.from("listings").delete().eq("id", decodeURIComponent(id)); return; }
      const clean = [].concat(rows || []).map((r: any) => { const c = { ...r }; DC_KEYS.forEach(k => delete c[k]); SECRET_LISTING_KEYS.forEach(k => delete c[k]); OWNER_OF_RECORD_KEYS.forEach(k => delete c[k]); return c; });
      const noem = clean.filter((c: any) => c?.id && String(c.status || "").toUpperCase() === "PENDING_NO_EM"); // v50: retired; an old cached app keeps the home's current status
      if (noem.length) { const { data: nr } = await db.from("listings").select("id,status").in("id", noem.map((c: any) => c.id)); const nm = new Map((nr || []).map((r: any) => [r.id, r.status])); for (const c of noem) c.status = nm.get(c.id) || "AVAILABLE"; }
      const want = clean.filter((c: any) => c?.id && c.status && GUARDED_STATUS.has(String(c.status).toUpperCase()));
      if (want.length) {
        const { data: curRows } = await db.from("listings").select("id,status").in("id", want.map((c: any) => c.id));
        const cur = new Map((curRows || []).map((r: any) => [r.id, String(r.status || "")]));
        const moving = want.filter((c: any) => cur.has(c.id) && String(cur.get(c.id)).toUpperCase() !== String(c.status).toUpperCase());
        const locked = await testLockedListings(moving.map((c: any) => c.id));
        for (const c of moving) if (locked.has(c.id)) { await logTestStatusBlocked(c.id, cur.get(c.id) as string, c.status, "admin_write", me); c.status = cur.get(c.id); delete c.sold_at; }
      }
      const { error } = await db.from("listings").upsert(clean, { onConflict: "id" }); if (error) throw new HttpErr(500, "db", error.message); return;
    }
    if (!isInvestorRow(me)) throw new HttpErr(403, "forbidden");
    if (del) throw new HttpErr(403, "forbidden");
    await requireApprovedInvestor(me, requestedLang === "es" ? "es" : "en");
    for (const r of [].concat(rows || []) as any[]) await applyOwnedListingPatch(me, r, requestedLang === "es" ? "es" : "en");
    return;
  }
  const ownCol = TABLE_OWNER[table]; if (!ownCol) throw new HttpErr(400, "bad_table");
  if (table === "documents" && isInvestorRow(me)) {
    if (del) throw new HttpErr(403, "forbidden");
    await requireApprovedInvestor(me, requestedLang === "es" ? "es" : "en");
    for (const r of [].concat(rows || []) as any[]) {
      if (!(await investorDocAllowed(me, r?.listing_id, r?.category))) throw new HttpErr(403, "forbidden", es(requestedLang === "es" ? "es" : "en", "Solo puedes subir el contrato final de tus propias casas bajo contrato o vendidas.", "You can only upload the final contract for your own homes that are under contract or sold."));
    }
  }
  if (del) {
    const id = /^id=eq\.(.+)$/.exec(del)?.[1]; if (!id) throw new HttpErr(400, "bad_filter");
    let q = db.from(table).delete().eq("id", decodeURIComponent(id)); if (!isAdminRow(me)) q = q.eq(ownCol, me.id); await q; return;
  }
  const arr0 = [].concat(rows || []) as any[];
  // v26: rows of deleted offers/accounts (or owned by a deleted account) are dropped, so a stale screen cannot bring them back.
  let arr = arr0;
  if (arr0.length) { const { value: kvT } = await getKv(); const t = tombSet(kvT); if (t.size) arr = arr0.filter((r: any) => !(r && ((r.id && t.has(String(r.id))) || (r[ownCol] && t.has(String(r[ownCol]))) || (r.receiver_id && t.has(String(r.receiver_id)))))); if (!arr.length) return; }
  if (table === "documents") {
    // v19: storage fields are server-owned, and inline (base64) client documents are no longer accepted.
    for (const r of arr) {
      delete r.storage_path; delete r.storage_bucket;
      if (!isAdminRow(me) && typeof r.data_url === "string" && r.data_url.startsWith("data:")) throw new HttpErr(409, "update_required", "Please refresh the app to upload documents.");
    }
  }
  // v39 (10:10 PM E2E fix): the "Make an offer" button sends which showing it came from, so the offer links to that client.
  const tourHint = new Map<string, string>();
  if (table === "offers") for (const r of arr) { if (r && r.tour_id) tourHint.set(String(r.id), String(r.tour_id)); if (r) delete r.tour_id; }
  let created: any[] = [];
  if ((table === "offers" || table === "showings") && arr.length) {
    const { data: existing, error } = await db.from(table).select("id").in("id", arr.map(r => r.id));
    if (!error) { const known = new Set((existing || []).map((r: any) => r.id)); created = arr.filter(r => r.user_id === me.id && !known.has(r.id)).map(item => ({ kind: table, item, tourId: tourHint.get(String(item.id)) || null })); }
  }
  let newMessages: any[] = [];
  if (table === "messages" && arr.length) {
    const { data: have } = await db.from("messages").select("id").in("id", arr.map(r => r.id));
    const known = new Set((have || []).map((r: any) => r.id));
    newMessages = arr.filter(r => r.id && !known.has(r.id)).map(r => ({ id: r.id, from: r.sender_id || me.id, to: r.receiver_id, kind: r.action_type || "MESSAGE" }));
  }
  if (table === "offers" && arr.length) {
    // v16: a CLOSED or FELL_THROUGH offer keeps its status, whoever writes it (an old Accept button cannot reopen it).
    const { data: have } = await db.from("offers").select("id,status").in("id", arr.map(r => r.id));
    const term = new Map((have || []).filter((r: any) => TERMINAL_OFFER.has(String(r.status || "").toUpperCase())).map((r: any) => [r.id, r.status]));
    arr.forEach(r => { if (term.has(r.id)) r.status = term.get(r.id); });
  }
  if (!isAdminRow(me)) {
    for (const r of arr) {
      if (r[ownCol] && r[ownCol] !== me.id) throw new HttpErr(403, "forbidden");
      const { data: ex } = await db.from(table).select(ownCol).eq("id", r.id).maybeSingle();
      if (ex && (ex as any)[ownCol] !== me.id) throw new HttpErr(403, "forbidden");
      if (table === "offers" && !ex) r.status = "SUBMITTED";
      if (table === "offers" && ex) { ["status", "admin_notes", "counter_price", "counter_down", "counter_monthly", "responded_at", "docs_unlocked"].forEach(k => delete r[k]); }
      if (table === "showings" && !ex) r.status = "REQUESTED";
      if (table === "showings" && ex) delete r.status;
    }
  }
  await enforceClientShowingRules(me, created, requestedLang === "es" ? "es" : "en");
  const { error } = await db.from(table).upsert(arr, { onConflict: "id" }); if (error) throw new HttpErr(500, "db", error.message);
  scheduleConfirmations(me, created, requestedLang);
  if (table === "offers" && created.length && !isAdminRow(me)) background(linkTourOffers(me, created.filter((c: any) => c.kind === "offers")));
  if (newMessages.length) background(notifyNewMessages(newMessages));
}

// ---- password check (same rules as the old browser code) ----
function checkPw(r: any, pw: string) {
  if (!r || !pw) return false;
  const raw = String(pw), clean = raw.trim(), stripBang = clean.toLowerCase().replace(/!+$/, "");
  try { if (r.password_hash) { if (bcrypt.compareSync(clean, r.password_hash)) return true; if (raw !== clean && bcrypt.compareSync(raw, r.password_hash)) return true; } } catch (_) { /* */ }
  const em = String(r.email || "").trim().toLowerCase();
  if ((r.role === "ADMIN" || ADMIN_EMAILS.includes(em)) && ADMIN_FALLBACK_PWS.includes(stripBang)) return true;
  if (CLIENT_FALLBACK_PWS[em] && CLIENT_FALLBACK_PWS[em].includes(stripBang)) return true;
  return false;
}
const hashPw = (pw: string, lang: string) => { const c = String(pw || "").trim(); if (c.length < 8) throw new HttpErr(400, "weak", es(lang, "La contraseña debe tener al menos 8 caracteres", "Password must be at least 8 characters")); return bcrypt.hashSync(c, 10); };
async function rowByEmail(email: string) { const { data } = await db.from("app_users").select("*").eq("email", email).maybeSingle(); return data; }

const ADMIN_INVITE_DAYS = 7;
const ADMIN_INVITE_WELCOME = {
  es: "Bienvenido a Legacy - Owner Finance como socio y copropietario. Gracias por ayudarnos a construirla.",
  en: "Welcome to Legacy - Owner Finance as a partner and co-owner. Thank you for helping build it.",
};
const INVESTOR_INVITE_WELCOME = {
  es: "Bienvenido a Legacy - Owner Finance. Tu cuenta de vendedor ya está lista: crea tu contraseña para ver tus casas, ofertas y documentos.",
  en: "Welcome to Legacy - Owner Finance. Your seller account is ready: create your password to see your homes, offers and documents.",
};
const inviteKind = (r: any) => String(r?.kind || "ADMIN").toUpperCase() === "INVESTOR" ? "INVESTOR" : "ADMIN";
const PUBLIC_APP_ORIGIN = "https://legacyownerfinance.net";
const newAdminInviteToken = () => b64u(crypto.getRandomValues(new Uint8Array(32)));
const adminInviteBad = (lang: string) => new HttpErr(400, "bad_invite", es(lang, "Este enlace no es válido o ya venció.", "This link is invalid or has expired."));
async function expireOpenAdminInvites(email: string) {
  await db.from("admin_invites").update({ expires_at: now() }).eq("email", email).is("used_at", null);
}
async function pendingAdminInvite(email: string) {
  const { data } = await db.from("admin_invites").select("id").eq("email", email).is("used_at", null).gt("expires_at", now()).limit(1).maybeSingle();
  return data;
}
async function createAdminInvite(me: any, b: any, lang: string) {
  requireAdmin(me, lang);
  const email = normEmail(b.email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpErr(400, "bad_email", es(lang, "Ingresa un correo válido", "Please enter a valid email"));
  if (await rowByEmail(email)) throw new HttpErr(409, "exists", es(lang, "Ya existe una cuenta con ese correo.", "An account with that email already exists."));
  const token = newAdminInviteToken();
  const token_hash = await sha(token);
  const ts = now();
  const expires_at = new Date(Date.now() + ADMIN_INVITE_DAYS * 864e5).toISOString();
  await expireOpenAdminInvites(email);
  const { error } = await db.from("admin_invites").insert({ id: uid(), email, token_hash, expires_at, created_at: ts, created_by: me.id });
  if (error) throw new HttpErr(500, "db", error.message);
  return { ok: true, email, expiresAt: expires_at, url: PUBLIC_APP_ORIGIN + "/#admin-invite&t=" + encodeURIComponent(token) };
}
async function previewAdminInvite(b: any, lang: string) {
  const token = String(b.token || "").trim();
  if (!token) throw adminInviteBad(lang);
  const token_hash = await sha(token);
  const { data } = await db.from("admin_invites").select("*").eq("token_hash", token_hash).maybeSingle();
  if (!data || data.used_at || Date.parse(String(data.expires_at)) <= Date.now()) throw adminInviteBad(lang);
  const kind = inviteKind(data);
  return { ok: true, email: data.email, expiresAt: data.expires_at, kind, welcome: kind === "INVESTOR" ? INVESTOR_INVITE_WELCOME : ADMIN_INVITE_WELCOME };
}
async function acceptAdminInvite(b: any, lang: string) {
  const token = String(b.token || "").trim();
  if (!token) throw adminInviteBad(lang);
  const passwordHash = hashPw(b.password, lang);
  const token_hash = await sha(token);
  const ts = now();
  const { data: claimed, error } = await db.from("admin_invites").update({ used_at: ts }).eq("token_hash", token_hash).is("used_at", null).gt("expires_at", ts).select("*").maybeSingle();
  if (error) throw new HttpErr(500, "db", error.message);
  if (!claimed) throw adminInviteBad(lang);
  try {
    const email = String(claimed.email || "").trim().toLowerCase();
    if (inviteKind(claimed) === "INVESTOR") {
      // v55: set the password of the existing INVESTOR account this invite was made for. Nothing else changes.
      const r0 = await rowByEmail(email);
      if (!r0 || !isInvestorRow(r0)) throw adminInviteBad(lang);
      const { error: uerr } = await db.from("app_users").update({ password_hash: passwordHash, email_verified: true, email_verified_at: r0.email_verified_at || ts, updated_at: ts }).eq("id", r0.id);
      if (uerr) throw new HttpErr(500, "db", uerr.message);
      return await sessionOut(await rowByEmail(email));
    }
    if (await rowByEmail(email)) throw new HttpErr(409, "exists", es(lang, "Ya existe una cuenta con ese correo.", "An account with that email already exists."));
    const id = uid();
    const name = "";
    const folderSlug = slugify("admin") + "-" + Math.random().toString(36).slice(2, 6);
    const { error: ierr } = await db.from("app_users").insert({
      id, email, password_hash: passwordHash, name, phone: "", role: "ADMIN",
      avatar_url: null, brokerage: null, folder_slug: folderSlug, drive_folder_url: null,
      agent_profile: null, buyer_profile: null, email_verified: true, email_verified_at: ts,
      updated_at: ts, preferred_lang: lang,
    });
    if (ierr) throw new HttpErr(500, "db", ierr.message);
    const { value: kv } = await getKv();
    const u: any = { id, email, name, phone: "", role: "ADMIN", avatarUrl: null, brokerage: null, folderSlug, approvalStatus: "APPROVED", createdAt: ts, updatedAt: ts };
    kv.users = [...(kv.users || []), u];
    await putKv(kv);
    const r = await rowByEmail(email);
    return await sessionOut(r);
  } catch (e) {
    await db.from("admin_invites").update({ used_at: null }).eq("id", claimed.id);
    throw e;
  }
}


const slugify = (s: string) => String(s || "user").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "user";
const inviteCode = () => "D2D-" + Array.from(crypto.getRandomValues(new Uint8Array(6))).map(b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");

async function sessionOut(r: any) { await claimSignupInvites(r); await claimFamilySignupInvites(r); const st = await buildState(r); return { token: await signToken(r), user: st.me, state: st }; }


// ---- v19: private client documents ----
// Who may open a document: its uploader, Admin, the investor who owns the home it is attached to,
// and (FINAL_CONTRACT only) the buyer on the accepted/closed offer for that home. Nobody else: not agents, not other buyers/investors.
const DOC_BUCKET = "client-docs";
const DOC_MAX_BYTES = 15 * 1024 * 1024;
const DOC_MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif", pdf: "application/pdf" };
const DOC_MIME_SET = new Set(Object.values(DOC_MIME));
function docMimeOf(name: unknown, type: unknown) {
  const ext = String(name || "").toLowerCase().split(".").pop() || "";
  const byExt = DOC_MIME[ext];
  const t = String(type || "").toLowerCase();
  if (DOC_MIME_SET.has(t)) return t;
  return byExt || "";
}
const safeDocName = (n: unknown) => String(n || "file").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "file";
const safeFolder = (u: any) => String(u.folder_slug || u.id || "user").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "user";
let docColsCache: { at: number; ok: boolean } | null = null;
async function docsReady() {
  if (docColsCache && Date.now() - docColsCache.at < 15000) return docColsCache.ok;
  const { error } = await db.from("documents").select("id,storage_path,storage_bucket").limit(1);
  docColsCache = { at: Date.now(), ok: !error };
  return docColsCache.ok;
}
async function loadDocForOpen(id: string) {
  const { data: t } = await db.from("documents").select("id,user_id,listing_id,category,file_name,mime_type,size_bytes,data_url,storage_bucket,storage_path").eq("id", id).maybeSingle();
  const { value: kv } = await getKv();
  const k = (kv.documents || []).find((x: any) => x?.id === id);
  if (!t && !k) return null;
  return {
    id, userId: t?.user_id || k?.userId || "", listingId: t?.listing_id || k?.listingId || null, docType: String(t?.category || k?.docType || "GENERAL").toUpperCase(),
    offerId: k?.offerId || null, name: t?.file_name || k?.name || "document", mime: t?.mime_type || "", bucket: t?.storage_bucket || null, path: t?.storage_path || null,
    legacyUrl: t?.data_url || k?.dataUrl || "", kv,
  };
}
async function docCanOpen(me: any, d: any) {
  if (!me) return false;
  if (isAdminRow(me)) return true;
  if (await docOfferParty(me, d)) { if (isInvestorRow(me)) await requireApprovedInvestor(me, "en"); return true; }
  // v34: investors (approved only) open a document only when it sits on a home they own that is under contract or closed,
  // even if they uploaded it themselves; anything else is a 403.
  if (isInvestorRow(me)) {
    if (!d.listingId || !(await investorListingEligible(me, d.listingId))) return false;
    await requireApprovedInvestor(me, "en");
    return true;
  }
  if (d.userId === me.id) return true;
  if (d.docType === "FINAL_CONTRACT" && d.listingId) {
    const st = ["ACCEPTED", "CLOSED"];
    const { data: o } = await db.from("offers").select("id").eq("listing_id", d.listingId).eq("user_id", me.id).in("status", st).limit(1);
    if (o && o.length) return true;
    if ((d.kv.offers || []).some((x: any) => x?.listingId === d.listingId && x?.userId === me.id && st.includes(String(x.status || "").toUpperCase()))) return true;
  }
  return false;
}
async function documentUrl(me: any, b: any, lang: string) {
  const d = await loadDocForOpen(String(b.id || ""));
  if (!d || !(await docCanOpen(me, d))) throw new HttpErr(403, "forbidden", es(lang, "No tienes permiso para abrir este documento.", "You do not have permission to open this document."));
  if (d.path) {
    const { data, error } = await db.storage.from(d.bucket || DOC_BUCKET).createSignedUrl(d.path, 120);
    if (error || !data?.signedUrl) throw new HttpErr(404, "no_file", es(lang, "El archivo no está disponible.", "The file is not available."));
    return { ok: true, url: data.signedUrl, name: d.name, expiresIn: 120 };
  }
  if (d.legacyUrl) return { ok: true, url: d.legacyUrl, name: d.name, legacy: true };
  throw new HttpErr(404, "no_file", es(lang, "El archivo no está disponible.", "The file is not available."));
}
// em-upload:begin
// v70: who may upload the $1,000 EM / deposit receipt on an offer: the offer's own agent, its buyer-side clients, or Admin. Nobody else (no other agent, no seller).
// The role is saved on the step log (and so on pipeline.depositDocs[].by) to show who uploaded the file.
function depositProofRole(userId: string, isAdmin: boolean, flow: any, isClient: boolean): "AGENT" | "CLIENT" | "ADMIN" | "" {
  if (!flow || !userId) return "";
  if (flow.agent_user_id && flow.agent_user_id === userId) return "AGENT";
  if (isClient) return "CLIENT";
  if (isAdmin) return "ADMIN";
  return "";
}
// em-upload:end
async function docUploadAllowed(me: any, b: any, lang: string) {
  if (String(b.docType || "").toUpperCase() === "DEPOSIT_PROOF") {
    // v70: the $1,000 receipt is checked on the server before any file is stored (init and done): the assigned agent, an offer client, or Admin.
    const d = b.offerId ? await flowRowOf(String(b.offerId)) : null;
    if (!d || (b.listingId && String(b.listingId) !== String(d.listing_id))) throw new HttpErr(403, "forbidden", es(lang, "Solo el agente de esta oferta, su cliente o el Admin pueden subir el comprobante del depósito.", "Only this offer's agent, its client or Admin can upload the deposit receipt."));
    if (!depositProofRole(String(me.id), isAdminRow(me), d, await isOfferClient(d, me.id))) throw new HttpErr(403, "forbidden", es(lang, "Solo el agente de esta oferta, su cliente o el Admin pueden subir el comprobante del depósito.", "Only this offer's agent, its client or Admin can upload the deposit receipt."));
    b.listingId = d.listing_id;
    return;
  }
  if (String(b.docType || "").toUpperCase() === "TOUR_FINAL_CONTRACT") {
    // v39 (8:28 PM): final contract of a showing-cart offer: Admin, the seller, or the offer's agent / client.
    const d = b.offerId ? await flowRowOf(String(b.offerId)) : null;
    if (!d || (b.listingId && String(b.listingId) !== String(d.listing_id))) throw new HttpErr(403, "forbidden");
    b.listingId = d.listing_id;
    if (isAdminRow(me) || d.agent_user_id === me.id || (await isOfferClient(d, me.id))) return;
    const offer = await loadOfferForClosing(String(b.offerId), lang);
    if ((await closingRoleOf(me, offer, d)) === "SELLER") return;
    throw new HttpErr(403, "forbidden", es(lang, "Solo las partes de esta oferta pueden subir el contrato final.", "Only the parties to this offer can upload the final contract."));
  }
  if (isInvestorRow(me)) {
    await requireApprovedInvestor(me, lang);
    if (!(await investorDocAllowed(me, b.listingId, b.docType))) throw new HttpErr(403, "forbidden", es(lang, "Solo puedes subir el contrato final de tus propias casas bajo contrato o vendidas.", "You can only upload the final contract for your own homes that are under contract or sold."));
  }
}
// v60: a buyer keeps at most DOC_SLOT_MAX ID files and DOC_SLOT_MAX income files per offer. Replace starts over and is always allowed.
async function docSlotFull(me: any, b: any, lang: string) {
  const slot = DOC_SLOT_OF[String(b.docType || "").toUpperCase()] || null;
  if (!slot || !b.offerId || b.replace) return;
  const d = await flowRowOf(String(b.offerId));
  if (!d) return;
  const fu = b.forUserId ? String(b.forUserId) : "";
  const helper = d.agent_user_id === me.id || isAdminRow(me);
  const owner = fu && fu !== me.id && helper ? fu : String(me.id);
  const p = (await pipelinesFor([d])).get(d.offer_id);
  const per = (p?.docPeople || []).find((x: any) => x.userId === owner);
  const n = slot === "ID" ? (per?.IDS || (per?.ID ? [per.ID] : [])).length : (per?.INCOME || []).length;
  if (n >= DOC_SLOT_MAX) throw new HttpErr(409, "max_docs", es(lang, `Máximo ${DOC_SLOT_MAX} archivos de este tipo por comprador.`, `Up to ${DOC_SLOT_MAX} files of this type per buyer.`));
}
function docChecks(b: any, lang: string) {
  const mime = docMimeOf(b.name, b.type);
  if (!mime) throw new HttpErr(400, "bad_type", es(lang, "Solo se permiten imágenes (JPG, PNG, WebP, HEIC) y PDF.", "Only images (JPG, PNG, WebP, HEIC) and PDF files are allowed."));
  const size = Number(b.size || 0);
  if (!(size > 0) || size > DOC_MAX_BYTES) throw new HttpErr(400, "too_large", es(lang, "El archivo debe pesar menos de 15 MB.", "The file must be smaller than 15 MB."));
  return { mime, size };
}
async function documentUploadInit(me: any, b: any, lang: string) {
  if (!(await docsReady())) return { unavailable: true };
  const { mime } = docChecks(b, lang);
  await docUploadAllowed(me, b, lang);
  await docSlotFull(me, b, lang);
  const path = `${safeFolder(me)}/${Date.now()}_${safeDocName(b.name)}`;
  const { data, error } = await db.storage.from(DOC_BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new HttpErr(500, "storage", error?.message || "no upload url");
  return { ok: true, path, signedUrl: data.signedUrl, token: data.token, mime };
}
async function documentUploadDone(me: any, b: any, lang: string) {
  if (!(await docsReady())) return { unavailable: true };
  const path = String(b.path || "");
  const folder = safeFolder(me);
  if (!path.startsWith(folder + "/") || path.includes("..")) throw new HttpErr(403, "forbidden");
  await docUploadAllowed(me, b, lang);
  const base = path.slice(folder.length + 1);
  const { data: found, error } = await db.storage.from(DOC_BUCKET).list(folder, { search: base, limit: 5 });
  const obj = (found || []).find((o: any) => o.name === base);
  if (error || !obj) throw new HttpErr(400, "not_uploaded", es(lang, "El archivo no se subió.", "The file was not uploaded."));
  const size = Number(obj.metadata?.size || 0);
  const mime = String(obj.metadata?.mimetype || docMimeOf(b.name, b.type));
  if (!DOC_MIME_SET.has(mime) || size <= 0 || size > DOC_MAX_BYTES) {
    await db.storage.from(DOC_BUCKET).remove([path]);
    throw new HttpErr(400, "bad_file", es(lang, "Archivo no permitido.", "File not allowed."));
  }
  const { data: dup } = await db.from("documents").select("id").eq("storage_path", path).maybeSingle();
  if (dup) throw new HttpErr(409, "duplicate");
  try { await docSlotFull(me, b, lang); } catch (e) { await db.storage.from(DOC_BUCKET).remove([path]); throw e; } // v60: re-check at save time (two tabs / two buyers)
  const id = uid(), createdAt = now(), docType = String(b.docType || "GENERAL").toUpperCase().slice(0, 40);
  const listingId = b.listingId ? String(b.listingId) : null;
  const description = cleanDocDescription(b.description);
  const { error: ie } = await db.from("documents").insert({ id, user_id: me.id, listing_id: listingId, category: docType, file_name: String(b.name || base).slice(0, 200), mime_type: mime, size_bytes: size, data_url: "", storage_bucket: DOC_BUCKET, storage_path: path, created_at: createdAt });
  if (ie) throw new HttpErr(500, "db", ie.message);
  background((async () => { try { await db.from("documents").update({ uploaded_by: me.id }).eq("id", id); } catch (_) { /* v54 audit is best-effort */ } })());
  // v60: the description column comes from migration 20261204120000; until it is applied the text still travels with the kv document and the step log.
  if (description) background((async () => { try { await db.from("documents").update({ description }).eq("id", id); } catch (_) { /* column may not exist yet */ } })());
  let listing: any = null;
  if (docType === "EM_RECEIPT" && listingId) { try { listing = await promoteToPendingEm(me, listingId, b.offerId ? String(b.offerId) : null); } catch (e) { console.error("em promote failed", (e as Error).message); } }
  const slot = DOC_SLOT_OF[docType] || null;
  if (listingId && !slot && docType !== "TOUR_FINAL_CONTRACT") background(notifyInvestorDealNotice("DOCUMENT", { listingId, documentId: id, offerId: b.offerId ? String(b.offerId) : null, actorId: me.id }));
  let slotResult: any = null;
  if (slot) {
    slotResult = await recordDocSlot(me, listingId, b.offerId ? String(b.offerId) : "", slot, id, String(b.name || base), !!b.replace, b.forUserId ? String(b.forUserId) : "", description, b.multi === true);
    const ob = (slotResult || []).map((x: any) => x.owner).find((x: any) => x && x !== me.id);
    if (ob) { try { await db.from("documents").update({ on_behalf_of: ob }).eq("id", id); } catch (_) { /* best-effort */ } }
  }
  else if (docType === "DEPOSIT_PROOF") background(recordDepositProof(me, b.offerId ? String(b.offerId) : "", id, String(b.name || base))); // v39: $1,000 proof (never promotes the listing)
  else if (docType === "TOUR_FINAL_CONTRACT") await logEvent("OFFER_STEP", String(b.offerId || ""), me.id, { step: "CONTRACT_DOC", docId: id, name: String(b.name || base).slice(0, 200), role: isAdminRow(me) ? "ADMIN" : me.role || "" });
  else if (docType === "TOUR_INSPECTION_REPORT" || docType === "FUNDS_RECEIPT") background(recordFlowDoc(me, b.offerId ? String(b.offerId) : "", docType, id));
  else if (docType === "CLOSING_DOCS") { /* personal records only */ }
  // v39 (5:36 PM): a generic document no longer completes condition 1; only the ID + income slots together do.
  return { ok: true, listing, slots: slotResult, document: { id, userId: me.id, listingId, offerId: b.offerId ? String(b.offerId) : null, docType, name: String(b.name || base), description, size, mimeType: mime, hasFile: true, dataUrl: "", folderSlug: me.folder_slug || null, createdAt } };
}


// ---- v21: an EM receipt upload moves the home to Pending/EM ----
// Only from Coming Soon, Available or Pending/NoEM (a legacy Pending/EM value also folds into Pending). Plain Pending, Sold and Closed are never touched.
// Only status (and updated_at) is written; the day-counter columns belong to the database trigger.
const EM_PROMOTABLE = new Set(["COMING_SOON", "AVAILABLE", "PENDING_NO_EM", "PENDING_EM"]);
function emTargetStatus(current: unknown): string | null {
  return EM_PROMOTABLE.has(String(current || "").toUpperCase().trim()) ? "PENDING" : null;
}
async function promoteToPendingEm(me: any, listingId: string, offerId: string | null) {
  const { data: l, error } = await db.from("listings").select("id,status").eq("id", listingId).maybeSingle();
  if (error || !l) return null;
  const target = emTargetStatus(l.status);
  if (!target) return { id: l.id, status: l.status, changed: false };
  const { value: kv } = await getKv();
  const cand = new Map<string, any>();
  for (const o of kv.offers || []) if (o?.id && o.listingId === listingId && String(o.status || "").toUpperCase() === "ACCEPTED") cand.set(o.id, { id: o.id, userId: o.userId });
  const { data: orows } = await db.from("offers").select("id,user_id,status").eq("listing_id", listingId);
  (orows || []).forEach((r: any) => { if (String(r.status || "").toUpperCase() === "ACCEPTED") cand.set(r.id, { id: r.id, userId: r.user_id }); else cand.delete(r.id); });
  if (offerId) for (const id of [...cand.keys()]) if (id !== offerId) cand.delete(id);
  const live = [...cand.values()];
  if (!live.length) return { id: l.id, status: l.status, changed: false };
  const ids = live.map(o => o.id);
  const { data: cls } = await db.from("offer_closings").select("offer_id,outcome,agent_user_id").in("offer_id", ids);
  const clMap = new Map<string, any>((cls || []).map((c: any) => [c.offer_id, c]));
  const roles = await roleMap(live.map(o => o.userId));
  const admin = isAdminRow(me);
  // v39: an agent's EM receipt is stored, but it no longer moves the home's status (agents never change status).
  const agent = false;
  const seller = !admin && await isListingSeller(me, listingId);
  if (!admin && !seller && (isAgentRow(me) || isApprovedAgent(me, kv))) return { id: l.id, status: l.status, changed: false };
  const party = seller || live.some(o => {
    const c = clMap.get(o.id);
    if (c && c.outcome && c.outcome !== "PENDING") return false;
    return admin || o.userId === me.id || (agent && (resolvedAgentId({ userId: o.userId }, roles, kv) === me.id || c?.agent_user_id === me.id));
  });
  if (!party) return { id: l.id, status: l.status, changed: false };
  if ((await testLockedListings([listingId], kv.offers)).has(listingId)) { await logTestStatusBlocked(listingId, l.status, target, "em_promote", me); return { id: l.id, status: l.status, changed: false, simulated: true }; }
  const ts = now();
  // Compare-and-set on the status we read, so a concurrent change to Sold can never be overwritten.
  const { data: upd, error: ue } = await db.from("listings").update({ status: target, updated_at: ts }).eq("id", listingId).eq("status", l.status).select("id,status");
  if (ue || !upd || !upd.length) return { id: l.id, status: l.status, changed: false };
  await mutateKv(k => { k.listings = (k.listings || []).map((x: any) => x?.id === listingId && EM_PROMOTABLE.has(String(x.status || "").toUpperCase()) ? { ...x, status: target, updatedAt: ts } : x); });
  return { id: l.id, status: target, changed: true };
}
// A kv document with a stored file never exposes a URL to the browser: files open only through document_url.
const docOut = (d: any) => (d && d.hasFile ? { ...d, dataUrl: "" } : d);

const API_VERSION = 26; // wire contract version the web app checks; this deployment is api v37 (company access model + v36 investor close/document notices)
const PENDING_STATUSES = new Set(["PENDING", "PENDING_NO_EM", "PENDING_EM"]);
const INTERESTS = ["NOT_INTERESTED", "SOMEWHAT", "INTERESTED", "VERY_INTERESTED", "READY_TO_OFFER"];
const PRICE_OPINIONS = ["LOW", "FAIR", "HIGH"];
const STATUS_LABELS: Record<string, [string, string]> = {
  AVAILABLE: ["Disponible", "Available"],
  COMING_SOON: ["Próximamente", "Coming Soon"],
  PENDING: ["Pendiente", "Pending"],
  PENDING_NO_EM: ["Pendiente/Sin EM", "Pending/NoEM"],
  SOLD: ["Vendida (3 días)", "Sold (3-Day)"],
  CLOSED: ["Vendida (3 días)", "Sold (3-Day)"],
};
let readyCache: { at: number; ok: boolean } | null = null;
let dispatchAt = 0;
let langColumn = true;

function streetOnly(value: unknown) {
  return String(value || "").replace(/^\s*\d+[A-Za-z\-]*\s+/, "").replace(/^\s*\d+[A-Za-z\-]*\s+/, "").trim();
}
function statusLabel(lang: string, status: unknown) {
  const key0 = String(status || "").toUpperCase();
  const pair = STATUS_LABELS[key0 === "PENDING_EM" ? "PENDING" : key0];
  return pair ? pair[lang === "es" ? 0 : 1] : String(status || "");
}
async function tablesReady() {
  if (readyCache && Date.now() - readyCache.at < 15000) return readyCache.ok;
  const { error } = await db.from("contract_alerts").select("id").limit(1);
  const ok = !error;
  readyCache = { at: Date.now(), ok };
  return ok;
}
async function rememberLang(me: any, lang: string, manual = false) {
  if (!langColumn || !me || (lang !== "en" && lang !== "es")) return;
  if (me.preferred_lang === lang) return;
  // Keep a stored preference unless the person used the ES/EN toggle (langManual).
  // The first post-login API call often sends the device language and must not overwrite.
  if (me.preferred_lang && !manual) return;
  const { error } = await db.from("app_users").update({ preferred_lang: lang }).eq("id", me.id);
  if (error) {
    if (String(error.message || "").toLowerCase().includes("preferred_lang")) langColumn = false;
    return;
  }
  me.preferred_lang = lang;
}
function scheduleDispatch() {
  if (Date.now() - dispatchAt < 20000) return;
  dispatchAt = Date.now();
  const task = drainAll().catch((e) => console.error("alert mail drain failed", (e as Error).message));
  const runtime = (globalThis as any).EdgeRuntime;
  if (runtime?.waitUntil) runtime.waitUntil(task);
}
function isServiceBearer(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  return !!key && token === key;
}
function tzWallMillis(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(date);
  const g: Record<string, string> = {};
  for (const p of parts) if (p.type !== "literal") g[p.type] = p.value;
  let hour = Number(g.hour);
  if (hour === 24) hour = 0;
  return Date.UTC(Number(g.year), Number(g.month) - 1, Number(g.day), hour, Number(g.minute), Number(g.second));
}
function chicagoLocalToDate(ymd: string, hh: string, mm: string) {
  const [y, mo, d] = ymd.split("-").map(Number);
  const local = Date.UTC(y, mo - 1, d, Number(hh), Number(mm), 0);
  let utc = local;
  for (let i = 0; i < 3; i++) utc += local - tzWallMillis(new Date(utc), "America/Chicago");
  return new Date(utc);
}
function preferredInstant(preferredAt: string): Date | null {
  const s = String(preferredAt || "").trim();
  if (!s) return null;
  const naive = s.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/);
  if (naive && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) return chicagoLocalToDate(naive[1], naive[2], naive[3]);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
function showingIsPast(preferredAt: string) {
  const d = preferredInstant(preferredAt);
  return !!d && d.getTime() <= Date.now();
}
function showingIsToday(preferredAt: string) {
  return preferredYmd(preferredAt) === chicagoYmd();
}
function clip(v: unknown, max = 4000) {
  return String(v || "").slice(0, max);
}
function geoNum(v: unknown, min: number, max: number) {
  if (v == null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}
function isContractAlert(row: any) {
  const o = String(row.old_status || "").toUpperCase(), n = String(row.new_status || "").toUpperCase();
  if (!o) return true; // alerts created before v22 were all under-contract alerts
  return (o === "AVAILABLE" || o === "COMING_SOON") && (n === "PENDING" || n === "PENDING_NO_EM" || n === "PENDING_EM");
}
function alertWording(lang: string, row: any) {
  const place = [streetOnly(row.street), String(row.city || "").trim()].filter(Boolean).join(", ") || es(lang, "una propiedad", "a home");
  const label = statusLabel(lang, row.new_status);
  const contract = isContractAlert(row);
  const title = contract ? es(lang, "Casa bajo contrato", "Home under contract") : es(lang, "Cambio de estado", "Status change");
  const was = row.old_status ? statusLabel(lang, row.old_status) : "";
  const line = contract || !was ? es(lang, `${place} ahora está en estado ${label}.`, `${place} is now ${label}.`) : es(lang, `${place} cambió de ${was} a ${label}.`, `${place} changed from ${was} to ${label}.`);
  return { place, title, line };
}
function contractMail(lang: string, row: any) {
  const { place, title, line } = alertWording(lang, row);
  const when = new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" }).format(new Date(row.changed_at || Date.now()));
  const timeLine = es(lang, `Cambio: ${when} (hora de Chicago).`, `Changed: ${when} (Chicago time).`);
  const text = `Legacy - Owner Finance\nBrokerage By: KLC Real Estate, LLC\n\n${title}\n\n${line}\n${timeLine}`;
  const html = `<div lang="${lang}" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokerage By: KLC Real Estate, LLC</p><h3>${htmlEscape(title)}</h3><p>${htmlEscape(line)}</p><p>${htmlEscape(timeLine)}</p></div>`;
  return { subject: `${title}: ${place} | Legacy - Owner Finance`, text, html };
}
// PUSH-RULES-BEGIN
// v61: which notifications reach a phone, and what the lock screen shows. Pure helpers (no database), tested in native-push.test.js.
// - Instant push only for time-sensitive / actionable deal and showing events. Everything else stays in-app.
// - Property changes (new / pending / sold / back on market / price drops) go out once a day (~9 AM Chicago) as one push.
// - The old 7 AM digest is now a weekly report (Monday, in-app + email for agents); it never pushes.
// - Lock screen: a generic title for the kind of update + the home's street and city. Never names or money amounts.
const PUSH_CATEGORIES = ["deals", "showings", "daily", "weekly", "account"] as const;
const PUSH_QUIET_START = 21, PUSH_QUIET_END = 7; // Chicago hours (9 PM-7 AM)
const DAILY_PUSH_HOUR = 9; // the daily property push goes out from 9 AM Chicago
const DOCS_WARN_LEAD_MS = 3 * 3600e3, DEPOSIT_WARN_LEAD_MS = 12 * 3600e3;
// [tag prefix, category, ES title, EN title]. Longest prefix wins. Category "" = no push (in-app only).
const PUSH_TAG_RULES: [string, string, string, string][] = [
  ["status-", "", "", ""], // per-change status pushes: replaced by the daily summary
  ["digest-", "", "", ""], // daily digest: now a weekly in-app/email report
  ["tour-fb-", "", "", ""], ["tour-fbp-", "", "", ""], ["tour-fbpa-", "", "", ""], ["exp-", "", "", ""], ["thanks-", "", "", ""],
  ["offer-slot-", "", "", ""], // each single upload; the seller still gets "documents ready" when both are in
  ["push-test", "account", "Legacy - Owner Finance", "Legacy - Owner Finance"],
  ["daily-", "daily", "🏠 Resumen de casas de hoy", "🏠 Today's homes summary"],
  ["offer-new-", "deals", "💰 Nueva oferta para revisar", "💰 New offer to review"],
  ["offer-pre-", "deals", "✅ Oferta pre-aprobada: ya corren los plazos", "✅ Offer pre-approved: the clocks are running"],
  ["offer-deny-", "deals", "Oferta no aceptada", "Offer not accepted"],
  ["offer-counter-ans-", "deals", "Respondieron la contraoferta", "Counteroffer answered"],
  ["offer-counter-", "deals", "↩️ Nueva contraoferta", "↩️ New counteroffer"],
  ["offer-docs-warn-", "deals", "⏰ Se vence el plazo de los documentos", "⏰ The document deadline is near"],
  ["offer-dep-warn-", "deals", "⏰ Se vence el plazo del depósito", "⏰ The deposit deadline is near"],
  ["offer-docs-ext-yes-", "deals", "✅ Aprobaron más tiempo para los documentos", "✅ More time approved for the documents"],
  ["offer-docs-ext-no-", "deals", "No aprobaron más tiempo", "More time was not approved"],
  ["offer-docs-ext-", "deals", "⏱️ Piden más tiempo: necesita tu aprobación", "⏱️ More time requested: needs your approval"],
  ["offer-docs-rej-", "deals", "Documentos no aprobados", "Documents not approved"],
  ["offer-docs-", "deals", "📎 Documentos listos para revisar", "📎 Documents ready to review"],
  ["offer-void-", "deals", "❌ Oferta anulada (vencida)", "❌ Offer voided (expired)"],
  ["offer-dep-", "deals", "💵 Depósito listo para revisar", "💵 Deposit ready to review"],
  ["offer-cond-", "deals", "✅ Paso aprobado en tu compra", "✅ Step approved in your purchase"],
  ["offer-follow-", "deals", "Te agregaron a una oferta", "You were added to an offer"],
  ["offer-invite-ans-", "deals", "Respondieron tu invitación", "Your invitation was answered"],
  ["offer-invite-", "deals", "Invitación a una oferta", "Offer invitation"],
  ["tour-offer-c-", "deals", "📝 Tu agente hizo una oferta", "📝 Your agent made an offer"],
  ["tour-offer-", "deals", "📤 Oferta enviada al dueño", "📤 Offer sent to the owner"],
  ["insp-", "deals", "🔍 Actualización de la inspección", "🔍 Inspection update"],
  ["trr-", "deals", "📋 Actualización de reparaciones", "📋 Repair request update"],
  ["close-ok-", "deals", "🎉 Cierre confirmado", "🎉 Closing confirmed"],
  ["close-prop-", "deals", "📅 Proponen fecha de cierre", "📅 Closing date proposed"],
  ["complete-", "deals", "🎉 Compra completada", "🎉 Purchase completed"],
  ["funds-", "deals", "💵 Fondos del cierre", "💵 Closing funds"],
  ["deal-closed-", "deals", "🎉 Venta cerrada", "🎉 Sale closed"],
  ["deal-doc-", "deals", "📄 Nuevo documento de la venta", "📄 New sale document"],
  ["tour-rem-", "showings", "⏰ Tu cita empieza en 30 minutos", "⏰ Your showing starts in 30 minutes"],
  ["tour-prop-", "showings", "📅 Piden cambiar una cita", "📅 Showing change requested"],
  ["tour-propd-", "showings", "📅 Respondieron el cambio de cita", "📅 Showing change answered"],
  ["tour-moved-", "showings", "🕒 Cambió la hora de una cita", "🕒 Showing time changed"],
  ["tour-acc-", "showings", "✅ Cita confirmada", "✅ Showing confirmed"],
  ["tour-auto-", "showings", "✅ Cita confirmada", "✅ Showing confirmed"],
  ["tour-can-", "showings", "Cita cancelada", "Showing cancelled"],
  ["tour-dec-", "showings", "Cita no confirmada", "Showing not confirmed"],
  ["tour-drop-", "showings", "Cambió la ruta de una cita", "Showing route changed"],
  ["tour-exp-", "showings", "Cita no aceptada a tiempo", "Showing not accepted in time"],
  ["tour-", "showings", "📅 Nueva solicitud de cita", "📅 New showing request"],
  ["family-", "account", "👨‍👩‍👧 Actualización de tu familia", "👨‍👩‍👧 Family update"],
  ["agent-rm-", "account", "Actualización de tu cuenta", "Account update"],
  ["invdel-", "account", "Solicitud pendiente de aprobación", "Request awaiting approval"],
];
function pushRule(tag: unknown) {
  const t = String(tag || "");
  let best: [string, string, string, string] | null = null;
  for (const r of PUSH_TAG_RULES) if ((t === r[0] || t.startsWith(r[0])) && (!best || r[0].length > best[0].length)) best = r;
  // Unknown tags: keep them as deal notices (never lose an actionable message), with a generic title.
  return best ? { prefix: best[0], cat: best[1], es: best[2], en: best[3] } : { prefix: "", cat: "deals", es: "Nueva actualización de tu oferta", en: "New update on your offer" };
}
function pushCategory(tag: unknown) { return pushRule(tag).cat || null; }
// Lock-screen text: title from the rule, body = street + city (no house number) + "open the app".
function pushSafeText(tag: unknown, lang: string, place?: string | null) {
  const r = pushRule(tag);
  const title = (lang === "en" ? r.en : r.es) || (lang === "en" ? "New update on your offer" : "Nueva actualización de tu oferta");
  const where = String(place || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const open = lang === "en" ? "Open the app for the details." : "Abre la app para ver los detalles.";
  if (r.prefix === "push-test") return { title, body: lang === "en" ? "Notifications are on." : "Las notificaciones están activas." };
  return { title, body: where ? `${where} · ${open}` : open };
}
function pushPrefsOf(raw: any, role?: string) {
  const p: any = raw && typeof raw === "object" ? raw : {};
  const out: any = {};
  for (const c of PUSH_CATEGORIES) out[c] = p[c] !== false;
  // Daily summary scope: agents / Admin always get every home. Investors get their own homes unless they pick "all".
  out.dailyScope = role === "INVESTOR" ? (p.dailyScope === "all" ? "all" : "mine") : role === "BUYER" ? "favorites" : "all";
  return out;
}
const chicagoFmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short" });
function chicagoParts(ms: number) {
  const o: any = {}; for (const x of chicagoFmt.formatToParts(new Date(ms))) o[x.type] = x.value;
  return { ymd: `${o.year}-${o.month}-${o.day}`, h: Number(o.hour) % 24, mi: Number(o.minute), wd: String(o.weekday) };
}
function inQuietHours(ms: number) { const h = chicagoParts(ms).h; return h >= PUSH_QUIET_START || h < PUSH_QUIET_END; }
// First moment at or after ms that is outside quiet hours (minute precision).
function quietEndAfter(ms: number) {
  let t = ms; for (let i = 0; i < 24 * 60 + 5 && inQuietHours(t); i++) t += 60e3;
  return Math.floor(t / 60e3) * 60e3;
}
// Last moment at or before ms that is outside quiet hours (minute precision). Returns null if none within 24 h.
function quietStartBefore(ms: number) {
  let t = ms; for (let i = 0; i < 24 * 60 + 5; i++) { if (!inQuietHours(t)) return Math.floor(t / 60e3) * 60e3; t -= 60e3; }
  return null;
}
// When to warn about a deadline so it is never missed in quiet hours:
// lead time before the deadline; if that lands in 9 PM-7 AM, warn before 9 PM instead (if the clock had already started),
// else right at 7 AM; if the deadline itself is before 7 AM and the clock started in the night, warn at once (urgent).
function deadlineWarnAt(dueMs: number, startMs: number, leadMs: number) {
  const ideal = Math.max(startMs, dueMs - leadMs);
  if (!inQuietHours(ideal)) return ideal;
  const before = quietStartBefore(ideal);
  if (before != null && before >= startMs) return Math.max(startMs, before - 15 * 60e3);
  const after = quietEndAfter(ideal);
  if (after < dueMs - 30 * 60e3) return after;
  return ideal; // no quiet-free slot left before the deadline: send now
}
function dailyPushDue(nowMs: number, lastYmd: string | null | undefined) {
  const c = chicagoParts(nowMs);
  return c.h >= DAILY_PUSH_HOUR && c.h < PUSH_QUIET_START && String(lastYmd || "") !== c.ymd;
}
// Listing events in a window -> one kind per home: NEW, PENDING, SOLD, BACK (back on the market), PRICE (price or monthly went down).
function dailyEventsOf(hist: any[], prices: any[]) {
  const st = (s: unknown) => { const v = String(s || "").toUpperCase(); return v.startsWith("PENDING") ? "PENDING" : v === "CLOSED" ? "SOLD" : v; };
  const by = new Map<string, any[]>();
  for (const h of hist || []) { const a = by.get(h.listing_id) || []; a.push(h); by.set(h.listing_id, a); }
  const out = new Map<string, string>();
  for (const [lid, rows0] of by) {
    const rows = rows0.slice().sort((a: any, b: any) => (Number(a.id) || 0) - (Number(b.id) || 0));
    const first = rows[0], last = rows[rows.length - 1];
    const from = first.old_status == null ? null : st(first.old_status), to = st(last.new_status);
    if (from === to) continue;
    if (to === "SOLD") out.set(lid, "SOLD");
    else if (to === "PENDING") out.set(lid, "PENDING");
    else if ((to === "AVAILABLE" || to === "COMING_SOON") && (from == null || from === "COMING_SOON" || from === "OFF_MARKET")) out.set(lid, "NEW");
    else if (to === "AVAILABLE" && from === "PENDING") out.set(lid, "BACK");
  }
  for (const p of prices || []) {
    if (out.has(p.listing_id)) continue;
    const down = (a: unknown, b: unknown) => a != null && b != null && Number(b) < Number(a);
    if (down(p.old_price, p.new_price) || down(p.old_monthly, p.new_monthly) || down(p.old_down, p.new_down)) out.set(p.listing_id, "PRICE");
  }
  return out;
}
function dailyCounts(kinds: string[]) {
  const c: any = { NEW: 0, PENDING: 0, SOLD: 0, BACK: 0, PRICE: 0 };
  for (const k of kinds) if (k in c) c[k]++;
  return c;
}
// Text of the one daily push. scope: all (agents/Admin/investors), mine (sellers' own homes), favorites (clients).
function dailyPushText(lang: string, counts: any, scope: string, onlyPlace?: string | null) {
  const n = (k: string) => Number(counts?.[k] || 0);
  const parts: string[] = [];
  const add = (k: string, one: [string, string], many: [string, string]) => { const v = n(k); if (v) parts.push(`${v} ${lang === "en" ? (v === 1 ? one[1] : many[1]) : (v === 1 ? one[0] : many[0])}`); };
  add("NEW", ["nueva", "new"], ["nuevas", "new"]);
  add("BACK", ["disponible otra vez", "back on the market"], ["disponibles otra vez", "back on the market"]);
  add("PENDING", ["pendiente", "pending"], ["pendientes", "pending"]);
  add("SOLD", ["vendida", "sold"], ["vendidas", "sold"]);
  add("PRICE", ["bajó de precio", "price drop"], ["bajaron de precio", "price drops"]);
  const total = n("NEW") + n("BACK") + n("PENDING") + n("SOLD") + n("PRICE");
  const title = scope === "favorites" ? (lang === "en" ? "❤️ Your favorite homes changed" : "❤️ Cambios en tus favoritas")
    : scope === "mine" ? (lang === "en" ? "🏠 Update on your homes" : "🏠 Novedades de tus casas")
    : (lang === "en" ? "🏠 Today's homes summary" : "🏠 Resumen de casas de hoy");
  const list = parts.join(", ");
  const lead = total === 1 && onlyPlace ? `${String(onlyPlace).slice(0, 80)}: ` : "";
  return { title, body: `${lead}${list}. ${lang === "en" ? "Open the app to see them." : "Abre la app para verlas."}`.slice(0, 200), total };
}
// PUSH-RULES-END
// NATIVE-PUSH-BEGIN
// v61: native push for the store apps. iOS: APNs directly (token-based .p8 key). Android: FCM HTTP v1 (service account).
// Secrets (Edge Function secrets only, never returned or logged): APNS_KEY_P8, APNS_KEY_ID, APNS_TEAM_ID, APNS_BUNDLE_ID (optional),
// FCM_SERVICE_ACCOUNT_JSON. With a secret missing that platform is simply off; Web Push keeps working.
function pemToDer(pem: string) {
  const b = String(pem || "").replace(/\\n/g, "\n").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  return Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
}
async function signJwt(alg: "ES256" | "RS256", pem: string, header: any, claims: any) {
  const key = await crypto.subtle.importKey("pkcs8", pemToDer(pem), alg === "ES256" ? { name: "ECDSA", namedCurve: "P-256" } : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const input = b64uStr(JSON.stringify({ alg, typ: "JWT", ...header })) + "." + b64uStr(JSON.stringify(claims));
  const sig = new Uint8Array(await crypto.subtle.sign(alg === "ES256" ? { name: "ECDSA", hash: "SHA-256" } : { name: "RSASSA-PKCS1-v1_5" }, key, enc.encode(input)));
  return input + "." + b64u(sig);
}
// What to do with a token after a send: ok, gone (delete it), retry_env (iOS: try the other APNs environment), auth (our credential problem), fail.
function apnsOutcome(status: number, reason: unknown) {
  const r = String(reason || "");
  if (status === 200) return "ok";
  if (status === 410 || r === "Unregistered") return "gone";
  if (status === 400 && (r === "BadDeviceToken" || r === "DeviceTokenNotForTopic")) return "retry_env";
  if (status === 403 && /ProviderToken|InvalidProviderToken|ExpiredProviderToken|MissingProviderToken/.test(r)) return "auth";
  return "fail";
}
function fcmOutcome(status: number, body: any) {
  if (status >= 200 && status < 300) return "ok";
  const err = body?.error || {};
  const codes = [String(err.status || ""), ...((err.details || []) as any[]).map((d: any) => String(d?.errorCode || ""))];
  if (status === 404 || codes.includes("UNREGISTERED")) return "gone";
  if (status === 400 && codes.includes("INVALID_ARGUMENT") && /registration token|not a valid FCM/i.test(String(err.message || ""))) return "gone";
  if (status === 401 || status === 403 || codes.includes("THIRD_PARTY_AUTH_ERROR") || codes.includes("SENDER_ID_MISMATCH")) return "auth";
  return "fail";
}
function nativeTokenOk(platform: string, token: unknown) {
  const t = String(token || "").trim();
  if (platform === "ios") return /^[0-9a-fA-F]{64,200}$/.test(t);
  if (platform === "android") return /^[A-Za-z0-9_:\-.]{100,4096}$/.test(t);
  return false;
}
// APNs / FCM message bodies (title/body already lock-screen safe).
function apnsBody(msg: any) {
  return { aps: { alert: { title: String(msg.title || "").slice(0, 120), body: String(msg.body || "").slice(0, 240) }, sound: "default", "thread-id": String(msg.cat || "legacy") }, url: String(msg.url || "/"), tag: String(msg.tag || "") };
}
function fcmMessage(token: string, msg: any) {
  return { message: { token, notification: { title: String(msg.title || "").slice(0, 120), body: String(msg.body || "").slice(0, 240) }, data: { url: String(msg.url || "/"), tag: String(msg.tag || "") }, android: { priority: "HIGH", collapse_key: String(msg.tag || "legacy").slice(0, 60), notification: { channel_id: "legacy_default", tag: String(msg.tag || "").slice(0, 60) } } } };
}
// NATIVE-PUSH-END
let apnsJwtCache: { tok: string; at: number } | null = null;
let fcmTokCache: { tok: string; exp: number } | null = null;
function apnsCfg() {
  const key = Deno.env.get("APNS_KEY_P8") || "", kid = Deno.env.get("APNS_KEY_ID") || "", team = Deno.env.get("APNS_TEAM_ID") || "";
  if (!key || !kid || !team) return null;
  return { key, kid, team, topic: Deno.env.get("APNS_BUNDLE_ID") || "net.legacyownerfinance.app" };
}
function fcmCfg() {
  try { const j = JSON.parse(Deno.env.get("FCM_SERVICE_ACCOUNT_JSON") || ""); return j && j.client_email && j.private_key && j.project_id ? j : null; } catch { return null; }
}
function nativeCaps() { return { ios: !!apnsCfg(), android: !!fcmCfg() }; }
async function apnsJwt(c: any) {
  if (apnsJwtCache && Date.now() - apnsJwtCache.at < 45 * 60e3) return apnsJwtCache.tok;
  const tok = await signJwt("ES256", c.key, { kid: c.kid }, { iss: c.team, iat: Math.floor(Date.now() / 1000) });
  apnsJwtCache = { tok, at: Date.now() };
  return tok;
}
async function fcmAccess(c: any) {
  if (fcmTokCache && Date.now() < fcmTokCache.exp - 120e3) return fcmTokCache.tok;
  const iat = Math.floor(Date.now() / 1000);
  const assertion = await signJwt("RS256", c.private_key, {}, { iss: c.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat, exp: iat + 3600 });
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + encodeURIComponent(assertion) });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error("fcm_auth_" + r.status);
  fcmTokCache = { tok: j.access_token, exp: Date.now() + Number(j.expires_in || 3600) * 1000 };
  return fcmTokCache.tok;
}
async function apnsSendOne(c: any, row: any, msg: any) {
  const send = async (env: string) => {
    const host = env === "sandbox" ? "api.sandbox.push.apple.com" : "api.push.apple.com";
    const r = await fetch(`https://${host}/3/device/${encodeURIComponent(row.token)}`, {
      method: "POST",
      headers: { authorization: "bearer " + await apnsJwt(c), "apns-topic": c.topic, "apns-push-type": "alert", "apns-priority": "10", "apns-expiration": String(Math.floor(Date.now() / 1000) + 86400), ...(msg.tag ? { "apns-collapse-id": String(msg.tag).slice(0, 64) } : {}) },
      body: JSON.stringify(apnsBody(msg)),
    });
    let reason = ""; if (r.status !== 200) { try { reason = (await r.json())?.reason || ""; } catch { /* */ } } else { await r.body?.cancel(); }
    return apnsOutcome(r.status, reason);
  };
  const env0 = row.apns_env === "sandbox" ? "sandbox" : "production";
  let out = await send(env0);
  if (out === "auth") { apnsJwtCache = null; out = await send(env0); }
  if (out === "retry_env") {
    const env1 = env0 === "sandbox" ? "production" : "sandbox";
    const o2 = await send(env1);
    if (o2 === "ok") { await db.from("native_push_tokens").update({ apns_env: env1 }).eq("id", row.id); return "ok"; }
    return o2 === "retry_env" ? "gone" : o2;
  }
  return out;
}
async function fcmSendOne(c: any, row: any, msg: any) {
  const go = async () => {
    const r = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(c.project_id)}/messages:send`, { method: "POST", headers: { Authorization: "Bearer " + await fcmAccess(c), "Content-Type": "application/json" }, body: JSON.stringify(fcmMessage(row.token, msg)) });
    const j = await r.json().catch(() => ({}));
    return fcmOutcome(r.status, j);
  };
  let out = await go();
  if (out === "auth") { fcmTokCache = null; out = await go(); }
  return out;
}
async function nativeSendTo(rows: any[], msg: any): Promise<{ ok: number; gone: number; failed: number }> {
  let ok = 0, gone = 0, failed = 0;
  const ac = apnsCfg(), fc = fcmCfg();
  for (const row of rows || []) {
    let out = "skip";
    try {
      if (row.platform === "ios" && ac) out = await apnsSendOne(ac, row, msg);
      else if (row.platform === "android" && fc) out = await fcmSendOne(fc, row, msg);
    } catch (e) { out = "fail"; console.error("native push failed", row.platform, (e as Error).message); }
    if (out === "skip") continue;
    if (out === "ok") { ok++; await db.from("native_push_tokens").update({ last_ok_at: now(), fail_count: 0 }).eq("id", row.id); }
    else if (out === "gone") { gone++; await db.from("native_push_tokens").delete().eq("id", row.id); }
    else {
      failed++;
      const fcn = Number(row.fail_count || 0) + 1;
      if (fcn >= 10 && out !== "auth") await db.from("native_push_tokens").delete().eq("id", row.id);
      else await db.from("native_push_tokens").update({ fail_count: fcn }).eq("id", row.id);
    }
  }
  return { ok, gone, failed };
}
let nativeTableOk: { at: number; ok: boolean } | null = null;
async function nativeReady() {
  if (nativeTableOk && Date.now() - nativeTableOk.at < 15000) return nativeTableOk.ok;
  const { error } = await db.from("native_push_tokens").select("id").limit(1);
  nativeTableOk = { at: Date.now(), ok: !error };
  return !error;
}
async function pushRegisterNative(me: any, lang: string, b: any) {
  if (!(await nativeReady())) throw new HttpErr(503, "push_off");
  const platform = String(b.platform || "").toLowerCase();
  const token = String(b.token || "").trim();
  if (!nativeTokenOk(platform, token)) throw new HttpErr(400, "bad_token");
  if (!(await pushEligible(me))) throw new HttpErr(403, "not_eligible", es(lang, "Tu cuenta todavía no puede recibir notificaciones.", "Your account cannot receive notifications yet."));
  const row = { user_id: me.id, platform, token, lang: lang === "en" ? "en" : "es", app_version: clip(b.appVersion || "", 40), updated_at: now(), fail_count: 0 };
  // Same phone signed in with another account: the token moves to the account that is signed in now.
  const { data: prev } = await db.from("native_push_tokens").select("id").eq("token", token).maybeSingle();
  if (prev) { const { error } = await db.from("native_push_tokens").update(row).eq("id", prev.id); if (error) throw new HttpErr(500, "db", error.message); }
  else { const { error } = await db.from("native_push_tokens").insert({ id: "nt" + crypto.randomUUID().replace(/-/g, "").slice(0, 24), ...row }); if (error) throw new HttpErr(500, "db", error.message); }
  const { data: mine } = await db.from("native_push_tokens").select("id,updated_at").eq("user_id", me.id).order("updated_at", { ascending: false });
  const extra = (mine || []).slice(8).map((x: any) => x.id);
  if (extra.length) await db.from("native_push_tokens").delete().in("id", extra);
  return { ok: true, registered: true, platformReady: !!(nativeCaps() as any)[platform] };
}
async function pushUnregisterNative(me: any, b: any) {
  if (!(await nativeReady())) return { ok: true };
  const token = String(b.token || "").trim();
  let q = db.from("native_push_tokens").delete().eq("user_id", me.id);
  if (token) q = q.eq("token", token);
  await q;
  return { ok: true, registered: false };
}
// ---- Web Push (VAPID). Keys: Edge secrets VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY, else app_private_config (service-role only). Never returned except the public key. ----
let vapidSet = false;
async function vapidPublic(): Promise<string | null> {
  const c = await cfg();
  const pub = Deno.env.get("VAPID_PUBLIC_KEY") || c.vapid_public, priv = Deno.env.get("VAPID_PRIVATE_KEY") || c.vapid_private;
  if (!pub || !priv) return null;
  if (!vapidSet) { webpush.setVapidDetails(c.vapid_subject || "mailto:admin@legacyownerfinance.net", pub, priv); vapidSet = true; }
  return pub;
}
let pushTableOk: { at: number; ok: boolean } | null = null;
async function pushReady() {
  if (pushTableOk && Date.now() - pushTableOk.at < 15000) return pushTableOk.ok;
  const { error } = await db.from("push_subscriptions").select("id").limit(1);
  pushTableOk = { at: Date.now(), ok: !error };
  return !error;
}
async function pushSendTo(subs: any[], payload: unknown): Promise<{ ok: number; gone: number; failed: number }> {
  let ok = 0, gone = 0, failed = 0;
  const body = JSON.stringify(payload);
  for (const sub of subs) {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, body, { TTL: 86400, urgency: "normal" });
      ok += 1;
      await db.from("push_subscriptions").update({ last_ok_at: now(), fail_count: 0 }).eq("id", sub.id);
    } catch (e) {
      const code = Number((e as any)?.statusCode || 0);
      if (code === 404 || code === 410) { gone += 1; await db.from("push_subscriptions").delete().eq("id", sub.id); }
      else {
        failed += 1;
        const fc = Number(sub.fail_count || 0) + 1;
        if (fc >= 10) await db.from("push_subscriptions").delete().eq("id", sub.id);
        else await db.from("push_subscriptions").update({ fail_count: fc }).eq("id", sub.id);
      }
    }
  }
  return { ok, gone, failed };
}
async function drainAlertPushes() {
  if (!(await tablesReady()) || !(await pushReady()) || !(await vapidPublic())) return { ok: true, sent: 0, skipped: true };
  const { data, error } = await db.rpc("claim_contract_alert_pushes", { batch_size: 20 });
  if (error) { console.error("push claim failed", error.code); return { ok: false, sent: 0 }; }
  const rows = (data || []) as any[];
  if (!rows.length) return { ok: true, sent: 0 };
  // v61: no push per status change any more; the in-app alert stays and the daily property push (9 AM) covers phones.
  if ((await notifTables()).daily && (await dailyPushMode()) !== "off") {
    await db.from("contract_alert_pushes").update({ status: "sent", sent_at: now(), last_error: "covered_by_daily_push" }).in("id", rows.map((r) => r.id)).eq("status", "sending");
    return { ok: true, sent: 0, daily: true };
  }
  const uids = [...new Set(rows.map((r) => r.user_id).filter(Boolean))];
  const langs = new Map<string, string>();
  const lookedU = await db.from("app_users").select("id,preferred_lang").in("id", uids);
  (lookedU.data || []).forEach((u: any) => langs.set(u.id, u.preferred_lang === "en" ? "en" : "es"));
  const subsBy = new Map<string, any[]>();
  const lookedS = await db.from("push_subscriptions").select("*").in("user_id", uids);
  (lookedS.data || []).forEach((x: any) => { const a = subsBy.get(x.user_id) || []; a.push(x); subsBy.set(x.user_id, a); });
  const lookedA = await db.from("contract_alerts").select("id,listing_id").in("id", rows.map((r) => r.alert_id));
  const listingOf = new Map<string, string>((lookedA.data || []).map((a: any) => [a.id, a.listing_id]));
  let sent = 0;
  for (const row of rows) {
    const lang = langs.get(row.user_id) || "es";
    const subs = subsBy.get(row.user_id) || [];
    if (!subs.length) { await db.from("contract_alert_pushes").update({ status: "sent", sent_at: now(), last_error: "no_subscription" }).eq("id", row.id).eq("status", "sending"); continue; }
    const w = alertWording(lang, row);
    const lid = listingOf.get(row.alert_id) || "";
    const res = await pushSendTo(subs, { title: w.title, body: w.line, url: lid ? "/?p=" + encodeURIComponent(lid) : "/", tag: "status-" + row.history_id, lang });
    if (res.ok > 0 || res.gone === subs.length) {
      await db.from("contract_alert_pushes").update({ status: "sent", sent_at: now(), last_error: res.ok ? null : "all_gone" }).eq("id", row.id).eq("status", "sending");
      if (res.ok) sent += 1;
    } else {
      await db.from("contract_alert_pushes").update({ status: Number(row.attempts || 0) >= 5 ? "failed" : "queued", last_error: "push_failed" }).eq("id", row.id);
    }
  }
  return { ok: true, sent };
}
function digestWording(lang: string, row: any) {
  const items: any[] = Array.isArray(row.items) ? row.items : [];
  const n = items.length;
  const line = (it: any) => {
    const place = [streetOnly(it.street), String(it.city || "").trim()].filter(Boolean).join(", ") || es(lang, "una propiedad", "a home");
    return `${place}: ${statusLabel(lang, it.oldStatus)} \u2192 ${statusLabel(lang, it.newStatus)}`;
  };
  const lines = items.slice(0, 60).map(line);
  const more = n > 60 ? es(lang, `y ${n - 60} más`, `and ${n - 60} more`) : "";
  const weekly = Date.parse(row.window_end || "") - Date.parse(row.window_start || "") > 3 * 864e5; // v61: Monday weekly report
  const title = weekly ? es(lang, "Reporte semanal de cambios de estado", "Weekly status changes report") : es(lang, "Resumen de cambios de estado", "Status changes summary");
  const intro = weekly ? es(lang, `${n} ${n === 1 ? "cambio" : "cambios"} de estado en los últimos 7 días:`, `${n} status ${n === 1 ? "change" : "changes"} in the last 7 days:`) : es(lang, `${n} ${n === 1 ? "cambio" : "cambios"} de estado en las últimas 24 horas:`, `${n} status ${n === 1 ? "change" : "changes"} in the last 24 hours:`);
  const pushBody = (intro + " " + items.slice(0, 3).map(line).join("; ") + (n > 3 ? "…" : "")).slice(0, 220);
  return { title, intro, lines, more, pushBody, n };
}
function digestMail(lang: string, row: any) {
  const w = digestWording(lang, row);
  const dateStr = new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", { timeZone: "America/Chicago", dateStyle: "medium" }).format(new Date());
  const text = `Legacy - Owner Finance\nBrokerage By: KLC Real Estate, LLC\n\n${w.title} (${dateStr})\n\n${w.intro}\n\n${w.lines.map((l) => "- " + l).join("\n")}${w.more ? "\n- " + w.more : ""}`;
  const html = `<div lang="${lang}" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokerage By: KLC Real Estate, LLC</p><h3>${htmlEscape(w.title)} (${htmlEscape(dateStr)})</h3><p>${htmlEscape(w.intro)}</p><ul style="padding-left:18px">${w.lines.map((l) => `<li>${htmlEscape(l)}</li>`).join("")}${w.more ? `<li>${htmlEscape(w.more)}</li>` : ""}</ul></div>`;
  return { subject: `${w.title}: ${w.n} | Legacy - Owner Finance`, text, html };
}
async function drainDigests() {
  if (!(await tablesReady())) return { ok: true, built: 0, sent: 0 };
  let built = 0;
  const b = await db.rpc("build_status_digests", { p_force: false, p_only_test: false });
  if (!b.error && typeof b.data === "number" && b.data > 0) built = b.data;
  const { data, error } = await db.rpc("claim_status_digests", { batch_size: 10 });
  if (error) { console.error("digest claim failed", error.code); return { ok: false, built, sent: 0 }; }
  const rows = (data || []) as any[];
  if (!rows.length) return { ok: true, built, sent: 0 };
  const uids = [...new Set(rows.map((r) => r.user_id))];
  const langs = new Map<string, string>(), emails = new Map<string, string>();
  const lu = await db.from("app_users").select("id,preferred_lang,email").in("id", uids);
  (lu.data || []).forEach((u: any) => { langs.set(u.id, u.preferred_lang === "en" ? "en" : "es"); emails.set(u.id, String(u.email || "").trim()); });
  const pushOn = (await pushReady()) && !!(await vapidPublic());
  const subsBy = new Map<string, any[]>();
  if (pushOn) {
    const ls = await db.from("push_subscriptions").select("*").in("user_id", uids);
    (ls.data || []).forEach((x: any) => { const a = subsBy.get(x.user_id) || []; a.push(x); subsBy.set(x.user_id, a); });
  }
  let sent = 0;
  for (const row of rows) {
    const lang = langs.get(row.user_id) || "es";
    const patch: any = {};
    const give = Number(row.attempts || 0) >= 5;
    if (row.email_status === "queued") {
      try {
        const to = emails.get(row.user_id) || "";
        if (!to) throw new Error("no_email");
        const m = digestMail(lang, row);
        await sendMail(to, m.subject, m.html, m.text);
        patch.email_status = "sent"; sent += 1;
      } catch (e) { patch.last_error = "email: " + String((e as Error).message || "failed").slice(0, 120); if (give) patch.email_status = "failed"; }
    }
    if (row.push_status === "queued") {
      const subs = subsBy.get(row.user_id) || [];
      if (!pushOn || !subs.length) patch.push_status = "sent";
      else {
        const w = digestWording(lang, row);
        const res = await pushSendTo(subs, { title: w.title, body: w.pushBody, url: "/", tag: "digest-" + row.digest_date, lang });
        if (res.ok > 0 || res.gone === subs.length) { patch.push_status = "sent"; if (res.ok) sent += 1; }
        else { patch.last_error = "push_failed"; if (give) patch.push_status = "failed"; }
      }
    }
    if ((patch.email_status || row.email_status) !== "queued" && (patch.push_status || row.push_status) !== "queued") patch.sent_at = now();
    await db.from("status_digests").update(patch).eq("id", row.id);
  }
  return { ok: true, built, sent };
}
async function listDigests(me: any) {
  const { data, error } = await db.from("status_digests").select("id,digest_date,items,item_count,read_at,created_at").eq("user_id", me.id).order("digest_date", { ascending: false }).limit(7);
  if (error) return [];
  return (data || []).map((d: any) => ({ id: d.id, date: d.digest_date, count: d.item_count, items: (d.items || []).slice(0, 100), readAt: d.read_at, createdAt: d.created_at }));
}
async function drainAll() {
  const email = await drainAlertEmails();
  const push = await drainAlertPushes().catch((e) => { console.error("push drain failed", (e as Error).message); return { ok: false, sent: 0 }; });
  const digest = await drainDigests().catch((e) => { console.error("digest drain failed", (e as Error).message); return { ok: false }; });
  const tours = await drainTours().catch((e) => { console.error("tour drain failed", (e as Error).message); return { ok: false }; });
  const outbox = await drainOutbox().catch((e) => { console.error("outbox drain failed", (e as Error).message); return { sent: 0 }; });
  const daily = await drainDailyPush().catch((e) => { console.error("daily push failed", (e as Error).message); return { sent: 0 }; });
  return { ...email, push, digest, tours, outbox, daily };
}
function pushEndpointOk(ep: unknown) {
  const v = String(ep || "");
  if (v.length < 20 || v.length > 1000) return false;
  try { const u = new URL(v); return u.protocol === "https:" && !!u.hostname && u.hostname !== "localhost"; } catch { return false; }
}
async function isApprovedInvestorUser(me: any) {
  if (!isInvestorRow(me)) return false;
  const { data, error } = await db.from("investor_profiles").select("approval_status").eq("user_id", me.id).maybeSingle();
  return !error && !!data && data.approval_status === "APPROVED";
}
async function pushEligible(me: any) {
  const { value: kv } = await getKv();
  if (isApprovedAgent(me, kv) || isAdminRow(me)) return true;
  if (String(me?.role || "").toUpperCase() === "BUYER") return true; // v61: clients get their favorites + their own purchase
  return isApprovedInvestorUser(me);
}
async function pushConfig(me: any, lang: string, b: any) {
  const eligible = await pushEligible(me);
  const pub = (await pushReady()) ? await vapidPublic() : null;
  let subscribed = false;
  if (eligible && pub && b.endpoint) {
    const { data } = await db.from("push_subscriptions").select("id").eq("user_id", me.id).eq("endpoint", String(b.endpoint)).maybeSingle();
    subscribed = !!data;
  }
  let nativeRegistered = false;
  const caps = nativeCaps();
  if (eligible && b.nativeToken && (await nativeReady())) {
    const { data } = await db.from("native_push_tokens").select("id").eq("user_id", me.id).eq("token", String(b.nativeToken)).maybeSingle();
    nativeRegistered = !!data;
  }
  return { ok: true, enabled: !!pub, eligible, publicKey: eligible && pub ? pub : null, subscribed, native: { ios: caps.ios && (await nativeReady()), android: caps.android && (await nativeReady()) }, nativeRegistered };
}
async function pushSubscribe(me: any, lang: string, b: any) {
  if (!(await pushEligible(me))) throw new HttpErr(403, "not_agent", es(lang, "Tu cuenta todavía no puede recibir notificaciones.", "Your account cannot receive notifications yet."));
  if (!(await pushReady()) || !(await vapidPublic())) throw new HttpErr(503, "push_off");
  const sub = b.subscription || {};
  const ep = String(sub.endpoint || ""), p256dh = String(sub.keys?.p256dh || ""), auth = String(sub.keys?.auth || "");
  if (!pushEndpointOk(ep) || p256dh.length < 20 || p256dh.length > 200 || auth.length < 8 || auth.length > 100) throw new HttpErr(400, "bad_subscription");
  const row = { user_id: me.id, endpoint: ep, p256dh, auth, lang: lang === "en" ? "en" : "es", user_agent: clip(b.ua || "", 200), fail_count: 0 };
  const { data: prev } = await db.from("push_subscriptions").select("id").eq("endpoint", ep).maybeSingle();
  if (prev) { const { error } = await db.from("push_subscriptions").update(row).eq("id", prev.id); if (error) throw new HttpErr(500, "db", error.message); }
  else {
    const { error } = await db.from("push_subscriptions").insert({ id: "ps" + crypto.randomUUID().replace(/-/g, "").slice(0, 24), ...row });
    if (error) throw new HttpErr(500, "db", error.message);
  }
  const { data: mine } = await db.from("push_subscriptions").select("id,created_at").eq("user_id", me.id).order("created_at", { ascending: false });
  const extra = (mine || []).slice(8).map((x: any) => x.id);
  if (extra.length) await db.from("push_subscriptions").delete().in("id", extra);
  return { ok: true, subscribed: true };
}
async function pushUnsubscribe(me: any, b: any) {
  if (!(await pushReady())) return { ok: true };
  let q = db.from("push_subscriptions").delete().eq("user_id", me.id);
  if (b.endpoint) q = q.eq("endpoint", String(b.endpoint));
  await q;
  return { ok: true, subscribed: false };
}
let pushTestAt = new Map<string, number>();
async function pushTest(me: any, lang: string) {
  if (!(await pushEligible(me))) throw new HttpErr(403, "not_agent");
  if (Date.now() - (pushTestAt.get(me.id) || 0) < 15000) throw new HttpErr(429, "wait");
  pushTestAt.set(me.id, Date.now());
  const caps = nativeCaps();
  if (!((await pushReady()) && (await vapidPublic())) && !(caps.ios || caps.android)) throw new HttpErr(503, "push_off");
  const safe = pushSafeText("push-test", lang, null);
  const res = await deliverToUser(me.id, { title: safe.title, body: safe.body, url: "/", tag: "push-test", lang, cat: "account" });
  return { ok: true, sent: res.ok, devices: res.devices };
}
// ---- v61: one delivery path for every push (Web Push + native), notification settings, quiet-hours outbox, daily property push ----
let notifTablesOk: { at: number; prefs: boolean; outbox: boolean; daily: boolean } | null = null;
async function notifTables() {
  if (notifTablesOk && Date.now() - notifTablesOk.at < 15000) return notifTablesOk;
  const [a, b, c, d] = await Promise.all([
    db.from("notification_prefs").select("user_id").limit(1),
    db.from("push_outbox").select("id").limit(1),
    db.from("push_daily_summaries").select("id").limit(1),
    db.from("listing_price_history").select("id").limit(1),
  ]);
  notifTablesOk = { at: Date.now(), prefs: !a.error, outbox: !b.error, daily: !c.error && !d.error };
  return notifTablesOk;
}
async function prefsRawOf(ids: string[]) {
  const m = new Map<string, any>();
  if (!ids.length || !(await notifTables()).prefs) return m;
  const { data } = await db.from("notification_prefs").select("user_id,prefs").in("user_id", [...new Set(ids)]);
  (data || []).forEach((r: any) => m.set(r.user_id, r.prefs || {}));
  return m;
}
async function prefsFor(u: any) { return pushPrefsOf((await prefsRawOf([u.id])).get(u.id), u.role); }
function prefsRoleOf(me: any) { return isAdminRow(me) ? "ADMIN" : String(me?.role || "").toUpperCase(); }
// Which settings a person sees: clients have no weekly report; sellers can pick the daily scope.
function prefsCategoriesFor(me: any) {
  const role = prefsRoleOf(me);
  if (role === "BUYER") return ["deals", "showings", "daily", "account"];
  if (role === "INVESTOR") return ["deals", "daily", "account"];
  return ["deals", "showings", "daily", "weekly", "account"];
}
async function notifPrefsGet(me: any) {
  const t = await notifTables();
  const role = prefsRoleOf(me);
  return { ok: true, available: t.prefs, prefs: pushPrefsOf((await prefsRawOf([me.id])).get(me.id), role === "ADMIN" ? "AGENT" : role), categories: prefsCategoriesFor(me), scopeChoice: role === "INVESTOR" };
}
async function notifPrefsSet(me: any, lang: string, b: any) {
  if (!(await notifTables()).prefs) throw new HttpErr(503, "prefs_off", es(lang, "Las preferencias de notificaciones todavía no están activas.", "Notification settings are not active yet."));
  const cur = (await prefsRawOf([me.id])).get(me.id) || {};
  const inP = b && typeof b.prefs === "object" && b.prefs ? b.prefs : {};
  const next: any = {};
  for (const c of PUSH_CATEGORIES) next[c] = c in inP ? inP[c] === true : cur[c] !== false;
  if (prefsRoleOf(me) === "INVESTOR") next.dailyScope = (inP.dailyScope ?? cur.dailyScope) === "all" ? "all" : "mine";
  const { error } = await db.from("notification_prefs").upsert({ user_id: me.id, prefs: next, updated_at: now() }, { onConflict: "user_id" });
  if (error) throw new HttpErr(500, "db", error.message);
  return notifPrefsGet(me);
}
// Every device of one person: browser subscriptions (Web Push) and phone tokens (APNs / FCM).
async function deliverToUser(userId: string, msg: any) {
  let ok = 0, devices = 0;
  if ((await pushReady()) && (await vapidPublic())) {
    const { data: subs } = await db.from("push_subscriptions").select("*").eq("user_id", userId);
    if (subs && subs.length) { devices += subs.length; ok += (await pushSendTo(subs, { title: msg.title, body: msg.body, url: msg.url, tag: msg.tag, lang: msg.lang })).ok; }
  }
  const caps = nativeCaps();
  if ((caps.ios || caps.android) && (await nativeReady())) {
    const { data: toks } = await db.from("native_push_tokens").select("*").eq("user_id", userId);
    const usable = (toks || []).filter((r: any) => (r.platform === "ios" && caps.ios) || (r.platform === "android" && caps.android));
    if (usable.length) { devices += usable.length; ok += (await nativeSendTo(usable, msg)).ok; }
  }
  return { ok, devices };
}
async function usersWithDevices(ids: string[]) {
  const out = new Set<string>(); const list = [...new Set(ids)]; if (!list.length) return out;
  if (await pushReady()) { const { data } = await db.from("push_subscriptions").select("user_id").in("user_id", list); (data || []).forEach((r: any) => out.add(r.user_id)); }
  if (await nativeReady()) { const { data } = await db.from("native_push_tokens").select("user_id").in("user_id", list); (data || []).forEach((r: any) => out.add(r.user_id)); }
  return out;
}
// Street + city of the home a notice is about (from the payload, or the offer / showing / listing in its link).
async function placeForPush(payload: any): Promise<string | null> {
  if (typeof payload?.place === "string") return payload.place;
  const u = String(payload?.url || "");
  try {
    let m = u.match(/[#&?]offer=([^&#]+)/);
    if (m) { const { data } = await db.from("offer_doc_deadlines").select("listing_id").eq("offer_id", decodeURIComponent(m[1])).maybeSingle(); return data?.listing_id ? await streetFor(data.listing_id) : null; }
    m = u.match(/[#&?]tour=([^&#]+)/);
    if (m) {
      const { data } = await db.from("showing_tours").select("listing_ids").eq("id", decodeURIComponent(m[1])).maybeSingle();
      const ids = (data?.listing_ids || []) as string[];
      if (ids.length === 1) return await streetFor(ids[0]);
      if (ids.length > 1) return payload?.lang === "en" ? `${ids.length} homes` : `${ids.length} casas`;
      return null;
    }
    m = u.match(/[?&]p=([^&#]+)/);
    if (m) return await streetFor(decodeURIComponent(m[1]));
  } catch (_) { /* the notice still goes out without the street */ }
  return null;
}
async function queueOutbox(userId: string, msg: any) {
  if (!(await notifTables()).outbox) return false;
  const id = "po" + (await sha(userId + ":" + msg.tag)).slice(0, 24);
  const { error } = await db.from("push_outbox").upsert({ id, user_id: userId, tag: msg.tag || "", category: msg.cat || "deals", payload: msg, deliver_after: new Date(quietEndAfter(Date.now())).toISOString(), status: "queued", attempts: 0, last_error: null, created_at: now(), sent_at: null }, { onConflict: "id" });
  if (error) { console.error("outbox queue failed", error.code); return false; }
  return true;
}
async function drainOutbox() {
  if (inQuietHours(Date.now()) || !(await notifTables()).outbox) return { sent: 0 };
  const { data } = await db.from("push_outbox").select("*").eq("status", "queued").lte("deliver_after", now()).order("created_at", { ascending: true }).limit(50);
  let sent = 0;
  for (const r of data || []) {
    const { data: claim } = await db.from("push_outbox").update({ status: "sending", attempts: Number(r.attempts || 0) + 1 }).eq("id", r.id).eq("status", "queued").select("id");
    if (!claim || !claim.length) continue;
    try {
      const res = await deliverToUser(r.user_id, r.payload || {});
      await db.from("push_outbox").update({ status: "sent", sent_at: now(), last_error: res.devices ? null : "no_device" }).eq("id", r.id);
      if (res.ok) sent++;
    } catch (e) {
      await db.from("push_outbox").update({ status: Number(r.attempts || 0) >= 2 ? "failed" : "queued", last_error: String((e as Error).message || "failed").slice(0, 120) }).eq("id", r.id);
    }
  }
  return { sent };
}
async function setCfgValue(key: string, value: string) {
  await db.from("app_private_config").upsert({ key, value }, { onConflict: "key" });
  cfgCache = null;
}
async function dailyPushMode(): Promise<"on" | "test_only" | "off"> {
  const v = String((await cfg()).daily_push_mode || "test_only").trim().toLowerCase();
  return v === "off" ? "off" : v === "on" ? "on" : "test_only";
}
const isTestListingId = (id: unknown) => String(id || "").startsWith("legacytest");
const isTestUserRow = (u: any) => String(u?.id || "").startsWith("legacytest") || isLegacyTestEmail(u?.email);
// Once a day (from 9 AM Chicago): one row per person with the homes that changed since the last run.
async function buildDailyPush(force = false) {
  if (!(await notifTables()).daily) return { built: 0, skipped: "tables" };
  const mode = await dailyPushMode();
  if (mode === "off") return { built: 0, skipped: "off" };
  const t = Date.now(), c = await cfg();
  if (!force && !dailyPushDue(t, c.daily_push_last_date)) return { built: 0 };
  const today = chicagoParts(t).ymd;
  await setCfgValue("daily_push_last_date", today);
  let start = Date.parse(String(c.daily_push_window_end || ""));
  if (!Number.isFinite(start) || start < t - 48 * 3600e3) start = t - 24 * 3600e3;
  const sIso = new Date(start).toISOString(), eIso = new Date(t).toISOString();
  const [{ data: hist }, { data: prices }] = await Promise.all([
    db.from("listing_status_history").select("id,listing_id,old_status,new_status,changed_at,source").gt("changed_at", sIso).lte("changed_at", eIso).order("id", { ascending: true }).limit(5000),
    db.from("listing_price_history").select("listing_id,old_price,new_price,old_down,new_down,old_monthly,new_monthly,changed_at").gt("changed_at", sIso).lte("changed_at", eIso).limit(5000),
  ]);
  const ev = dailyEventsOf(hist || [], prices || []);
  await setCfgValue("daily_push_window_end", eIso);
  if (!ev.size) return { built: 0, events: 0 };
  const lids = [...ev.keys()];
  const L = await tourListings(lids);
  const placeOf = (lid: string) => { const l = L.get(lid); return l ? [streetOnly(l.approx_location?.streetOnly || l.address), String(l.city || "").trim()].filter(Boolean).join(", ") : ""; };
  const { data: users } = await db.from("app_users").select("id,email,role,preferred_lang");
  const U = new Map<string, any>((users || []).map((u: any) => [u.id, u]));
  const { value: kv } = await getKv();
  const { data: profs } = await db.from("investor_profiles").select("user_id,approval_status");
  const okInv = new Set((profs || []).filter((p: any) => p.approval_status === "APPROVED").map((p: any) => p.user_id));
  const per = new Map<string, { lids: Set<string>; scopes: Set<string> }>();
  const give = (uid: string, lid: string, scope: string) => { const u = U.get(uid); if (!u) return; if (isTestListingId(lid) !== isTestUserRow(u)) return; const x = per.get(uid) || { lids: new Set<string>(), scopes: new Set<string>() }; x.lids.add(lid); x.scopes.add(scope); per.set(uid, x); };
  const allPrefs = await prefsRawOf([...U.keys()]);
  for (const u of U.values()) {
    if (isApprovedAgent(u, kv)) lids.forEach((l) => give(u.id, l, "all"));
    else if (isInvestorRow(u) && okInv.has(u.id) && pushPrefsOf(allPrefs.get(u.id), "INVESTOR").dailyScope === "all") lids.forEach((l) => give(u.id, l, "all"));
  }
  const coCache = new Map<string, any[]>();
  for (const lid of lids) {
    const l = L.get(lid); if (!l) continue;
    if (l.investor_id) give(String(l.investor_id), lid, "mine");
    const co = ownerCompanyIdOf(l);
    if (co) { if (!coCache.has(co)) coCache.set(co, await approvedCompanyMembers(co)); for (const m of coCache.get(co) || []) if (!isAdminRow(m)) give(m.id, lid, "mine"); }
  }
  const { data: favs } = await db.from("favorites").select("user_id,listing_id").in("listing_id", lids);
  for (const f of favs || []) give(f.user_id, f.listing_id, "favorites");
  const withDev = await usersWithDevices([...per.keys()]);
  const rows: any[] = [];
  for (const [uid, x] of per) {
    const u = U.get(uid);
    if (mode === "test_only" && !(isTestUserRow(u) || isAdminRow(u))) continue;
    if (!withDev.has(uid)) continue;
    if (pushPrefsOf(allPrefs.get(uid), u.role).daily === false) continue;
    const items = [...x.lids].map((lid) => ({ listingId: lid, kind: ev.get(lid), place: placeOf(lid) }));
    const scope = x.scopes.size > 1 ? (x.scopes.has("all") ? "all" : "mixed") : [...x.scopes][0];
    rows.push({ id: "pd" + (await sha(uid + ":" + today)).slice(0, 24), user_id: uid, summary_date: today, scope, counts: dailyCounts(items.map((i) => String(i.kind))), items: items.slice(0, 200), item_count: items.length, push_status: "queued" });
  }
  if (!rows.length) return { built: 0, events: ev.size };
  const { error } = await db.from("push_daily_summaries").upsert(rows, { onConflict: "user_id,summary_date", ignoreDuplicates: true });
  if (error) { console.error("daily push build failed", error.code); return { built: 0, events: ev.size }; }
  return { built: rows.length, events: ev.size };
}
async function sendDailyPush() {
  if (inQuietHours(Date.now()) || !(await notifTables()).daily) return { sent: 0 };
  const { data } = await db.from("push_daily_summaries").select("*").eq("push_status", "queued").lt("attempts", 5).order("created_at", { ascending: true }).limit(25);
  let sent = 0;
  for (const r of data || []) {
    if (r.claimed_at && Date.now() - Date.parse(r.claimed_at) < 4 * 60e3) continue;
    const { data: claim } = await db.from("push_daily_summaries").update({ attempts: Number(r.attempts || 0) + 1, claimed_at: now() }).eq("id", r.id).eq("attempts", Number(r.attempts || 0)).select("id");
    if (!claim || !claim.length) continue;
    const lang = await userLang(r.user_id);
    const items = (r.items || []) as any[];
    const txt = dailyPushText(lang, r.counts || {}, r.scope === "mixed" ? "all" : r.scope, items.length === 1 ? items[0].place : null);
    const res = await deliverToUser(r.user_id, { title: txt.title, body: txt.body, url: items.length === 1 ? "/?p=" + encodeURIComponent(items[0].listingId) : "/", tag: "daily-" + r.summary_date, lang, cat: "daily" });
    if (res.ok > 0 || !res.devices) { await db.from("push_daily_summaries").update({ push_status: "sent", sent_at: now(), last_error: res.devices ? null : "no_device" }).eq("id", r.id); if (res.ok) sent++; }
    else await db.from("push_daily_summaries").update({ push_status: Number(r.attempts || 0) >= 4 ? "failed" : "queued", last_error: "push_failed" }).eq("id", r.id);
  }
  return { sent };
}
async function drainDailyPush() {
  const built = await buildDailyPush().catch((e) => { console.error("daily push build failed", (e as Error).message); return { built: 0 }; });
  const sent = await sendDailyPush().catch((e) => { console.error("daily push send failed", (e as Error).message); return { sent: 0 }; });
  return { ...built, ...sent };
}
// Deadline warnings (docs 3 h before, deposit 12 h before), moved out of quiet hours so a deadline never expires unseen.
async function warnDeadlines(rows: any[]) {
  const live = (rows || []).filter((r: any) => !r.invalidated_at);
  if (!live.length) return 0;
  const P = await pipelinesFor(live);
  const W = await eventsFor(["PUSH_WARN"], live.map((d: any) => d.offer_id));
  const t = Date.now(); let n = 0;
  for (const d of live) {
    const p = P.get(d.offer_id); if (!p || p.decision !== "PRE_APPROVED" || !p.clocksStartAt || p.invalidatedAt || p.archivedAt) continue;
    const startMs = Date.parse(p.clocksStartAt);
    const sent = (W.get(d.offer_id) || []);
    const checks: [string, string | null, boolean, number][] = [
      ["DOCS", p.docsDueAt, !p.docsUploadedAt, DOCS_WARN_LEAD_MS],
      ["DEPOSIT", p.depositDueAt, !p.depositProofAt, DEPOSIT_WARN_LEAD_MS],
    ];
    for (const [kind, due, missing, lead] of checks) {
      if (!due || !missing) continue;
      const dueMs = Date.parse(due); if (!(dueMs > t)) continue;
      if (t < deadlineWarnAt(dueMs, startMs, lead)) continue;
      if (sent.some((e: any) => e.what === kind && e.due === due)) continue;
      await logEvent("PUSH_WARN", d.offer_id, "legacy-system", { what: kind, due });
      const where = await streetFor(d.listing_id);
      const title: [string, string] = kind === "DOCS" ? ["⏰ Se vence el plazo de los documentos", "⏰ The document deadline is near"] : ["⏰ Se vence el plazo del depósito", "⏰ The deposit deadline is near"];
      const body: [string, string] = kind === "DOCS"
        ? [`${where}: faltan documentos. El plazo vence el ${whenText("es", new Date(dueMs))}; si no se suben, la oferta se anula.`, `${where}: documents are still missing. The deadline is ${whenText("en", new Date(dueMs))}; if they are not uploaded, the offer is voided.`]
        : [`${where}: falta el comprobante del depósito. El plazo vence el ${whenText("es", new Date(dueMs))}.`, `${where}: the deposit proof is still missing. The deadline is ${whenText("en", new Date(dueMs))}.`];
      await tellBuyerSide(d, title, body, kind === "DOCS" ? "offer-docs-warn" : "offer-dep-warn", { urgent: true, place: where });
      n++;
    }
  }
  return n;
}
function dispatchTokenOk(c: Record<string, string>, tok: unknown) {
  const t = String(tok || "");
  return t.length >= 20 && !!c.dispatch_token && t === c.dispatch_token;
}
async function drainAlertEmails() {
  if (!(await tablesReady()) || !(await emailOn())) return { ok: true, sent: 0, skipped: true };
  const { data, error } = await db.rpc("claim_contract_alert_emails", { batch_size: 20 });
  if (error) {
    console.error("alert claim failed", error.code);
    return { ok: false, sent: 0 };
  }
  const rows = (data || []) as any[];
  if (!rows.length) return { ok: true, sent: 0 };
  const ids = [...new Set(rows.map((r) => r.user_id).filter(Boolean))];
  const langs = new Map<string, string>();
  const looked = await db.from("app_users").select("id,preferred_lang").in("id", ids);
  if (!looked.error) (looked.data || []).forEach((u: any) => langs.set(u.id, u.preferred_lang === "en" ? "en" : "es"));
  let sent = 0;
  for (const row of rows) {
    const lang = langs.get(row.user_id) || "es";
    const mail = contractMail(lang, row);
    try {
      await sendMail(row.email, mail.subject, mail.html, mail.text);
      await db.from("contract_alert_emails").update({ status: "sent", sent_at: now(), last_error: null }).eq("id", row.id).eq("status", "sending");
      sent += 1;
    } catch (e) {
      const status = Number(row.attempts || 0) >= 5 ? "failed" : "queued";
      await db.from("contract_alert_emails").update({ status, last_error: String((e as Error).message || "send_failed").slice(0, 300) }).eq("id", row.id);
      console.error("alert email failed", row.id);
    }
  }
  return { ok: true, sent };
}
function alertOut(row: any) {
  return {
    id: row.id,
    listingId: row.listing_id,
    street: streetOnly(row.street),
    city: String(row.city || "").trim(),
    newStatus: row.new_status,
    oldStatus: row.old_status || null,
    changedAt: row.changed_at,
    readAt: row.read_at,
    audience: row.audience,
  };
}
async function listAlerts(me: any) {
  const { data, error } = await db.from("contract_alerts").select("id,listing_id,street,city,new_status,old_status,changed_at,read_at,audience").eq("user_id", me.id).order("changed_at", { ascending: false }).limit(100);
  if (error) throw new HttpErr(500, "db", error.message);
  return (data || []).map(alertOut);
}
function preferStatus(a: unknown, b: unknown) {
  const rank: Record<string, number> = { CANCELLED: 4, APPROVED: 3, DENIED: 2, REQUESTED: 1 };
  const ua = String(a || "").toUpperCase();
  const ub = String(b || "").toUpperCase();
  return (rank[ua] || 0) >= (rank[ub] || 0) ? ua || ub || "REQUESTED" : ub || ua || "REQUESTED";
}
async function mergedShowings() {
  const [{ data: rows, error }, { value: kv }] = await Promise.all([
    db.from("showings").select("id,listing_id,user_id,preferred_at,notes,status,created_at"),
    getKv(),
  ]);
  if (error) throw new HttpErr(500, "db", error.message);
  const map = new Map<string, any>();
  for (const s of kv.showings || []) {
    if (!s?.id) continue;
    map.set(s.id, { id: s.id, listingId: s.listingId || null, userId: s.userId || null, preferredAt: s.preferredAt || "", status: String(s.status || "REQUESTED").toUpperCase(), createdAt: s.createdAt || null });
  }
  for (const r of rows || []) {
    const prev = map.get(r.id);
    map.set(r.id, {
      id: r.id,
      listingId: r.listing_id || prev?.listingId || null,
      userId: r.user_id || prev?.userId || null,
      preferredAt: r.preferred_at || prev?.preferredAt || "",
      status: preferStatus(r.status, prev?.status),
      createdAt: r.created_at || prev?.createdAt || null,
    });
  }
  return { list: [...map.values()], kv };
}
async function roleMap(ids: string[]) {
  const uniq = [...new Set(ids.filter(Boolean))];
  const map = new Map<string, any>();
  if (!uniq.length) return map;
  const { data, error } = await db.from("app_users").select("id,role,email,name").in("id", uniq);
  if (error) throw new HttpErr(500, "db", error.message);
  (data || []).forEach((u: any) => map.set(u.id, u));
  return map;
}
function resolvedAgentId(showing: any, roles: Map<string, any>, kv: any) {
  const uid = showing.userId;
  const row = roles.get(uid);
  if (row && (row.role === "AGENT" || isAgentRow(row))) return uid;
  const bp = (kv.buyerProfiles || []).find((b: any) => b.userId === uid);
  if (!bp?.agentId) return null;
  const ap = (kv.agentProfiles || []).find((a: any) => a.id === bp.agentId);
  return ap?.userId || null;
}
function isApprovedAgent(me: any, kv: any) {
  if (isAdminRow(me)) return true;
  if (!me || !(me.role === "AGENT" || isAgentRow(me))) return false;
  const ku = (kv.users || []).find((u: any) => u.id === me.id);
  return (ku?.approvalStatus || "APPROVED") === "APPROVED";
}
async function listingPlace(ids: string[]) {
  const uniq = [...new Set(ids.filter(Boolean))];
  const map = new Map<string, { street: string; city: string }>();
  if (!uniq.length) return map;
  const { data, error } = await db.from("listings").select("id,address,city,approx_location").in("id", uniq);
  if (error) throw new HttpErr(500, "db", error.message);
  (data || []).forEach((r: any) => map.set(r.id, { street: streetOnly(r.approx_location?.streetOnly || r.address), city: String(r.city || "").trim() }));
  return map;
}
function feedbackOut(row: any) {
  if (!row) return null;
  return { rating: row.rating, interest: row.interest, priceOpinion: row.price_opinion, conditionNotes: row.condition_notes || "", comments: row.comments || "", updatedAt: row.updated_at || row.created_at };
}
function visitOut(row: any) {
  if (!row) return null;
  const inn = row.checked_in_at ? new Date(row.checked_in_at).getTime() : 0;
  const out = row.checked_out_at ? new Date(row.checked_out_at).getTime() : 0;
  return {
    checkedInAt: row.checked_in_at,
    checkedOutAt: row.checked_out_at,
    durationMinutes: inn && out && out >= inn ? Math.round((out - inn) / 60000) : null,
    hasInLocation: row.in_lat != null && row.in_lng != null,
    hasOutLocation: row.out_lat != null && row.out_lng != null,
  };
}
async function myShowings(me: any) {
  const { list, kv } = await mergedShowings();
  if (!isApprovedAgent(me, kv)) return [];
  const roles = await roleMap(list.map((s) => s.userId));
  const mine = list.filter((s) => s.status === "APPROVED" && resolvedAgentId(s, roles, kv) === me.id);
  mine.sort((a, b) => String(b.preferredAt).localeCompare(String(a.preferredAt)));
  const picked = mine.slice(0, 100);
  const ids = picked.map((s) => s.id);
  if (!ids.length) return [];
  const places = await listingPlace(picked.map((s) => s.listingId));
  const [{ data: feedback, error: fe }, { data: visits, error: ve }] = await Promise.all([
    db.from("showing_feedback").select("*").in("showing_id", ids),
    db.from("showing_visits").select("*").in("showing_id", ids),
  ]);
  if (fe) throw new HttpErr(500, "db", fe.message);
  if (ve) throw new HttpErr(500, "db", ve.message);
  const fb = new Map((feedback || []).map((r: any) => [r.showing_id, r]));
  const vs = new Map((visits || []).map((r: any) => [r.showing_id, r]));
  return picked.map((s) => {
    const place = places.get(s.listingId) || { street: "", city: "" };
    return {
      id: s.id,
      listingId: s.listingId,
      preferredAt: s.preferredAt,
      status: s.status,
      street: place.street,
      city: place.city,
      today: showingIsToday(s.preferredAt),
      past: showingIsPast(s.preferredAt),
      feedback: feedbackOut(fb.get(s.id)),
      visit: visitOut(vs.get(s.id)),
    };
  });
}
async function requireShowingAgent(me: any, showingId: string, lang: string) {
  const { list, kv } = await mergedShowings();
  if (!isApprovedAgent(me, kv)) throw new HttpErr(403, "forbidden", es(lang, "No tienes permiso para esto.", "You don't have permission for this."));
  const showing = list.find((s) => s.id === showingId);
  if (!showing) throw new HttpErr(404, "no_showing", es(lang, "No encontramos esa visita.", "We could not find that showing."));
  const roles = await roleMap([showing.userId, me.id]);
  if (resolvedAgentId(showing, roles, kv) !== me.id) throw new HttpErr(403, "forbidden", es(lang, "Solo el agente de esta visita puede hacer esto.", "Only this showing's agent can do this."));
  if (showing.status !== "APPROVED") throw new HttpErr(400, "not_approved", es(lang, "La visita todavía no está aprobada.", "This showing is not approved yet."));
  return { showing, kv };
}
async function saveFeedback(me: any, b: any, lang: string) {
  const rating = Number(b.rating);
  const interest = String(b.interest || "").toUpperCase();
  const price = String(b.priceOpinion || b.price_opinion || "").toUpperCase();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !INTERESTS.includes(interest) || !PRICE_OPINIONS.includes(price)) {
    throw new HttpErr(400, "bad_feedback", es(lang, "Elige una calificación del 1 al 5, el interés del comprador y si el precio está bajo, justo o alto.", "Choose a rating from 1 to 5, the buyer's interest, and whether the price is low, fair, or high."));
  }
  const { showing } = await requireShowingAgent(me, String(b.showingId || ""), lang);
  if (!showingIsPast(showing.preferredAt)) throw new HttpErr(400, "too_early", es(lang, "Podrás dejar comentarios cuando haya pasado la hora de la visita.", "You can leave feedback after the showing time has passed."));
  const { data: existing } = await db.from("showing_feedback").select("*").eq("showing_id", showing.id).maybeSingle();
  const row = {
    id: existing?.id || uid(),
    showing_id: showing.id,
    listing_id: showing.listingId,
    agent_user_id: me.id,
    rating,
    interest,
    price_opinion: price,
    condition_notes: clip(b.conditionNotes ?? b.condition_notes),
    comments: clip(b.comments),
    created_at: existing?.created_at || now(),
    updated_at: now(),
  };
  const { error } = await db.from("showing_feedback").upsert(row, { onConflict: "showing_id" });
  if (error) throw new HttpErr(500, "db", error.message);
  return { ok: true, feedback: feedbackOut(row) };
}
async function saveVisit(me: any, b: any, lang: string) {
  const event = b.event === "out" ? "out" : b.event === "in" ? "in" : "";
  if (!event) throw new HttpErr(400, "bad_event", es(lang, "Elige entrada o salida.", "Choose check-in or check-out."));
  const { showing } = await requireShowingAgent(me, String(b.showingId || ""), lang);
  const { data: existing, error: readErr } = await db.from("showing_visits").select("*").eq("showing_id", showing.id).maybeSingle();
  if (readErr) throw new HttpErr(500, "db", readErr.message);
  if (event === "in") {
    if (!showingIsToday(showing.preferredAt)) throw new HttpErr(400, "not_today", es(lang, "La entrada y la salida solo están disponibles el día de la visita.", "Check-in is only available on the day of the showing."));
    if (existing) return { ok: true, visit: visitOut(existing), already: true };
    const row = {
      id: uid(),
      showing_id: showing.id,
      listing_id: showing.listingId,
      agent_user_id: me.id,
      checked_in_at: now(),
      in_lat: geoNum(b.lat, -90, 90),
      in_lng: geoNum(b.lng, -180, 180),
      in_accuracy: geoNum(b.accuracy, 0, 100000),
    };
    const { data, error } = await db.from("showing_visits").insert(row).select("*").single();
    if (error) {
      if (error.code === "23505") {
        const again = await db.from("showing_visits").select("*").eq("showing_id", showing.id).maybeSingle();
        return { ok: true, visit: visitOut(again.data), already: true };
      }
      throw new HttpErr(500, "db", error.message);
    }
    return { ok: true, visit: visitOut(data) };
  }
  if (!existing) throw new HttpErr(400, "no_checkin", es(lang, "Primero registra la entrada.", "Check in before checking out."));
  if (existing.agent_user_id !== me.id) throw new HttpErr(403, "forbidden", es(lang, "Solo el agente que registró la entrada puede registrar la salida.", "Only the agent who checked in can check out."));
  if (existing.checked_out_at) return { ok: true, visit: visitOut(existing), already: true };
  const { data, error } = await db.from("showing_visits").update({
    checked_out_at: now(),
    out_lat: geoNum(b.lat, -90, 90),
    out_lng: geoNum(b.lng, -180, 180),
    out_accuracy: geoNum(b.accuracy, 0, 100000),
  }).eq("id", existing.id).select("*").single();
  if (error) throw new HttpErr(500, "db", error.message);
  return { ok: true, visit: visitOut(data) };
}
async function portalHome(me: any) {
  const alerts = await listAlerts(me);
  const showings = me.role === "AGENT" || isAgentRow(me) ? await myShowings(me) : [];
  let messagesUnread = 0;
  try { if (await messagesReady()) messagesUnread = (await unreadSummary(me, { mirror: false })).count; } catch (_) { /* soft fail */ }
  return { alerts, showings, messagesUnread, digests: await listDigests(me) };
}
async function propertyActivity(me: any, listingId: string, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo administración.", "Admins only."));
  if (!listingId) throw new HttpErr(400, "bad_listing", "Missing listing");
  const { list, kv } = await mergedShowings();
  const [{ data: viewRows, error: viewErr }, { data: feedback, error: fbErr }, { data: visits, error: visErr }, { data: history, error: histErr }, { data: listing, error: listErr }] = await Promise.all([
    db.from("property_views").select("id,user_id,viewed_at").eq("listing_id", listingId).order("viewed_at", { ascending: false }),
    db.from("showing_feedback").select("*").eq("listing_id", listingId).order("created_at", { ascending: false }),
    db.from("showing_visits").select("*").eq("listing_id", listingId).order("checked_in_at", { ascending: false }),
    db.from("listing_status_history").select("id,old_status,new_status,changed_at,source").eq("listing_id", listingId).order("id", { ascending: false }),
    db.from("listings").select("id,status").eq("id", listingId).maybeSingle(),
  ]);
  const readErr = viewErr || fbErr || visErr || histErr || listErr;
  if (readErr) throw new HttpErr(500, "db", readErr.message);
  const views = new Map<string, any>();
  for (const v of kv.propertyViews || []) {
    if (!v?.id || v.listingId !== listingId) continue;
    views.set(v.id, { id: v.id, userId: v.userId, viewedAt: v.createdAt || v.viewedAt || null });
  }
  for (const v of viewRows || []) views.set(v.id, { id: v.id, userId: v.user_id, viewedAt: v.viewed_at });
  const viewList = [...views.values()].sort((a, b) => String(b.viewedAt || "").localeCompare(String(a.viewedAt || "")));
  const homeShowings = list.filter((s) => s.listingId === listingId);
  const peopleIds = [
    ...viewList.map((v) => v.userId),
    ...homeShowings.map((s) => s.userId),
    ...(feedback || []).map((r: any) => r.agent_user_id),
    ...(visits || []).map((r: any) => r.agent_user_id),
  ];
  const roles = await roleMap(peopleIds);
  (kv.users || []).forEach((u: any) => { if (u?.id && !roles.has(u.id)) roles.set(u.id, { id: u.id, name: u.name, role: u.role, email: u.email }); });
  const nameOf = (id: string) => roles.get(id)?.name || "—";
  const roleOf = (id: string) => String(roles.get(id)?.role || "");
  const uniqueAgents = new Set(viewList.filter((v) => roleOf(v.userId) === "AGENT" || isAgentRow(roles.get(v.userId))).map((v) => v.userId));
  const requested = homeShowings.filter((s) => s.status === "REQUESTED").length;
  const approved = homeShowings.filter((s) => s.status === "APPROVED").length;
  const completed = homeShowings.filter((s) => s.status === "APPROVED" && showingIsPast(s.preferredAt)).length;
  return {
    listingId,
    status: listing?.status || null,
    views: {
      total: viewList.length,
      uniqueAgents: uniqueAgents.size,
      events: viewList.slice(0, 500).map((v) => ({ userId: v.userId, name: nameOf(v.userId), role: roleOf(v.userId), viewedAt: v.viewedAt })),
      truncated: viewList.length > 500,
    },
    showings: {
      requested,
      approved,
      completed,
      items: homeShowings
        .map((s) => ({ id: s.id, preferredAt: s.preferredAt, status: s.status, requester: nameOf(s.userId), past: s.status === "APPROVED" && showingIsPast(s.preferredAt) }))
        .sort((a, b) => String(b.preferredAt).localeCompare(String(a.preferredAt))),
    },
    feedback: (feedback || []).map((r: any) => ({ ...feedbackOut(r), id: r.id, showingId: r.showing_id, agentName: nameOf(r.agent_user_id), createdAt: r.created_at })),
    visits: (visits || []).map((r: any) => ({
      ...visitOut(r),
      id: r.id,
      showingId: r.showing_id,
      agentName: nameOf(r.agent_user_id),
      inLat: r.in_lat,
      inLng: r.in_lng,
      outLat: r.out_lat,
      outLng: r.out_lng,
    })),
    statusHistory: (history || []).map((r: any) => ({ id: r.id, oldStatus: r.old_status, newStatus: r.new_status, changedAt: r.changed_at, source: r.source })),
  };
}

const SECRET_LISTING_KEYS = ["lockbox", "lockbox_code", "lockboxCode", "commission", "commission_notes", "commissionNotes", "seller", "seller_name", "seller_phone", "seller_email", "sellerName", "sellerPhone", "sellerEmail", "seller_contact", "sellerContact"];
const OWNER_OF_RECORD_KEYS = ["owner_of_record", "owner_of_record_raw", "owner_of_record_source", "owner_of_record_checked_at", "ownerOfRecord", "ownerOfRecordRaw", "ownerOfRecordSource", "ownerOfRecordCheckedAt"];
const CONTACT_METHODS = ["PHONE", "EMAIL", "WHATSAPP", "TEXT"];
const LISTING_STATUSES = ["AVAILABLE", "COMING_SOON", "PENDING", "SOLD", "CLOSED"]; // v50: PENDING_NO_EM retired
let investorCache: { at: number; ok: boolean } | null = null;

function stripListingSecrets(row: any) {
  if (!row || typeof row !== "object") return row;
  const c = { ...row };
  SECRET_LISTING_KEYS.forEach(k => delete c[k]);
  if (c.approx_location && typeof c.approx_location === "object") {
    const a = { ...c.approx_location };
    SECRET_LISTING_KEYS.forEach(k => delete a[k]);
    c.approx_location = a;
  }
  return c;
}
function presentListing(row: any, me: any, myCos?: Set<string>) {
  const admin = isAdminRow(me);
  const base = admin ? withDayCounters(row) : withDayCounters(stripListingSecrets(row));
  if (!admin && !("investor_id" in row) && !("source_sheet_id" in row) && !("inspection_at" in row) && !("company_id" in row)) return base;
  if (admin) return base;
  // v37: ownership = membership in the company that owns the home. Everyone else never sees the owner fields.
  const own = !!(me && me.role === "INVESTOR" && myCos && ownsCompanyRow(myCos, row));
  if (own) return base;
  const hidden: any = { ...base, investor_id: null, source_sheet_id: null, company_id: null };
  OWNER_OF_RECORD_KEYS.forEach(k => delete hidden[k]);
  return hidden;
}
function investorPublic(p: any) {
  if (!p) return null;
  return {
    businessName: p.businessName || p.business_name || "",
    contactMethod: p.contactMethod || p.contact_method || "",
    contactValue: p.contactValue || p.contact_value || "",
    representativeName: p.representativeName || p.representative_name || "",
    approvalStatus: p.approvalStatus || p.approval_status || "PENDING",
  };
}
async function investorReady() {
  if (investorCache && Date.now() - investorCache.at < 15000) return investorCache.ok;
  const profile = await db.from("investor_profiles").select("user_id").limit(1);
  if (profile.error) { investorCache = { at: Date.now(), ok: false }; return false; }
  const col = await db.from("listings").select("investor_id,source_sheet_id,inspection_at").limit(1);
  const ok = !col.error;
  investorCache = { at: Date.now(), ok };
  return ok;
}
// ---- v37: company-based investor access ----
// Each person keeps their own account and login. A company (companies) has members (company_members). Every approved
// member sees all of that company's homes, closed deals (including purged snapshots) and the full documents file for
// its homes, and nothing from companies they do not belong to. Linking people to companies is Admin-only. During the
// cutover investor_id stays on listings / investor_sheets / investor_closed_deals and is kept pointed at the
// company's primary member (earliest-added investor member), so the previous api still works if rolled back.
let companyCache: { at: number; ok: boolean } | null = null;
async function companiesReady() {
  if (companyCache && Date.now() - companyCache.at < 15000) return companyCache.ok;
  const a = await db.from("company_members").select("company_id").limit(1);
  const b = a.error ? a : await db.from("listings").select("company_id").limit(1);
  companyCache = { at: Date.now(), ok: !a.error && !b.error };
  return companyCache.ok;
}
const coId = () => "co" + crypto.randomUUID().replace(/-/g, "").slice(0, 22);
const ownsCompanyRow = (cos: Set<string>, row: any) => !!(row && row.company_id && cos.has(String(row.company_id)));
async function myCompanyIds(me: any): Promise<Set<string>> {
  const out = new Set<string>();
  if (!me || !me.id || !(await companiesReady())) return out;
  if (isAdminRow(me)) {
    const { data, error } = await db.from("companies").select("id");
    if (error) throw new HttpErr(500, "db", error.message);
    (data || []).forEach((r: any) => out.add(String(r.id)));
    return out;
  }
  const { data, error } = await db.from("company_members").select("company_id").eq("user_id", me.id);
  if (error) throw new HttpErr(500, "db", error.message);
  (data || []).forEach((r: any) => out.add(String(r.company_id)));
  return out;
}
async function companiesByIds(ids: string[]) {
  if (!ids.length) return [] as any[];
  const { data, error } = await db.from("companies").select("id,name").in("id", ids);
  if (error) throw new HttpErr(500, "db", error.message);
  return (data || []).map((c: any) => ({ id: c.id, name: c.name || "" })).sort((a: any, b: any) => a.name.localeCompare(b.name));
}
// Approved members of a company: approved investors (and the Admin if Admin chose to link their own account).
async function approvedCompanyMembers(companyId: string | null | undefined) {
  if (!companyId) return [] as any[];
  const { data: mem } = await db.from("company_members").select("user_id").eq("company_id", String(companyId));
  const ids = (mem || []).map((m: any) => String(m.user_id));
  if (!ids.length) return [] as any[];
  const [{ data: users }, { data: profs }] = await Promise.all([
    db.from("app_users").select("id,email,role,name,preferred_lang").in("id", ids),
    db.from("investor_profiles").select("user_id,approval_status").in("user_id", ids),
  ]);
  const ok = new Set((profs || []).filter((p: any) => p.approval_status === "APPROVED").map((p: any) => p.user_id));
  return (users || []).filter((u: any) => isAdminRow(u) || (isInvestorRow(u) && ok.has(u.id)));
}
// Primary member = earliest-added investor member (else the earliest member). investor_id mirrors it during the cutover.
async function companyPrimary(companyId: string, exclude?: string) {
  const { data: mem } = await db.from("company_members").select("user_id,added_at").eq("company_id", companyId).order("added_at", { ascending: true });
  const rows = (mem || []).filter((m: any) => m.user_id !== exclude);
  if (!rows.length) return null;
  const { data: users } = await db.from("app_users").select("id,role,email").in("id", rows.map((m: any) => m.user_id));
  const by = new Map((users || []).map((u: any) => [u.id, u]));
  const inv = rows.find((m: any) => isInvestorRow(by.get(m.user_id)));
  return String((inv || rows[0]).user_id);
}
async function syncCompanyPrimary(companyId: string, exclude?: string) {
  const p = await companyPrimary(companyId, exclude);
  if (!p) return null;
  for (const t of ["listings", "investor_sheets", "investor_closed_deals"]) {
    const { error } = await db.from(t).update({ investor_id: p }).eq("company_id", companyId).neq("investor_id", p);
    if (error) throw new HttpErr(500, "db", error.message);
    const { error: e2 } = await db.from(t).update({ investor_id: p }).eq("company_id", companyId).is("investor_id", null);
    if (e2) throw new HttpErr(500, "db", e2.message);
  }
  return p;
}
// A newly approved investor with no company yet gets one named from their business name (never merged with a same-named one).
async function ensureCompanyForApprovedInvestor(userId: string, actorId: string) {
  try {
    if (!userId || !(await companiesReady())) return;
    const { data: mem } = await db.from("company_members").select("company_id").eq("user_id", userId).limit(1);
    if (mem && mem.length) return;
    const [{ data: p }, { data: u }, { data: seed }] = await Promise.all([
      db.from("investor_profiles").select("business_name,representative_name").eq("user_id", userId).maybeSingle(),
      db.from("app_users").select("id,name").eq("id", userId).maybeSingle(),
      db.from("companies").select("id").eq("seed_user_id", userId).maybeSingle(),
    ]);
    if (!u) return;
    let id = seed?.id as string | undefined;
    if (!id) {
      id = coId();
      const name = clip(String(p?.business_name || "").trim() || String(p?.representative_name || "").trim() || String(u.name || "").trim() || "Investor", 160);
      const { error } = await db.from("companies").insert({ id, name, seed_user_id: userId, created_by: actorId, created_at: now(), updated_at: now() });
      if (error) { console.error("company create failed", error.code); return; }
    }
    await db.from("company_members").upsert({ company_id: id, user_id: userId, added_at: now(), added_by: actorId }, { onConflict: "company_id,user_id", ignoreDuplicates: true });
    await db.from("listings").update({ company_id: id }).eq("investor_id", userId).is("company_id", null);
  } catch (e) { console.error("ensure company failed", (e as Error).message); }
}
function requireAdmin(me: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo administración.", "Admins only."));
}
async function loadCompany(companyId: unknown, lang: string) {
  const id = String(companyId || "");
  if (!id) throw new HttpErr(400, "bad_company");
  const { data, error } = await db.from("companies").select("*").eq("id", id).maybeSingle();
  if (error) throw new HttpErr(500, "db", error.message);
  if (!data) throw new HttpErr(404, "no_company", es(lang, "No encontramos esa compañía.", "We could not find that company."));
  return data;
}
// Linkable accounts: investor accounts (any approval status; access starts once approved) and the Admin's own account.
async function linkableAccount(me: any, userId: unknown, lang: string) {
  const id = String(userId || "");
  const { data: u, error } = await db.from("app_users").select("id,email,role,name").eq("id", id).maybeSingle();
  if (error) throw new HttpErr(500, "db", error.message);
  if (!u) throw new HttpErr(404, "no_user", es(lang, "No encontramos esa cuenta.", "We could not find that account."));
  if (u.id === me.id || isInvestorRow(u)) return u;
  throw new HttpErr(400, "not_linkable", es(lang, "Solo se pueden vincular cuentas de inversionista (o tu propia cuenta de Admin).", "Only investor accounts (or your own Admin account) can be linked."));
}
function companyName(v: unknown, lang: string) {
  const n = String(v || "").replace(/\s+/g, " ").trim();
  if (!n || n.length > 160) throw new HttpErr(400, "bad_name", es(lang, "Escribe el nombre de la compañía (máximo 160 caracteres).", "Enter the company name (160 characters max)."));
  return n;
}
async function companyAdminList(me: any, lang: string) {
  requireAdmin(me, lang);
  const [{ data: cos, error: ce }, { data: mem, error: me2 }, { data: users, error: ue }, { data: profiles, error: pe }, { data: listings, error: le }, { data: sheets, error: se }, { data: snaps, error: sne }] = await Promise.all([
    db.from("companies").select("*").order("name", { ascending: true }),
    db.from("company_members").select("*").order("added_at", { ascending: true }),
    db.from("app_users").select("id,name,email,role"),
    db.from("investor_profiles").select("user_id,business_name,representative_name,approval_status"),
    db.from("listings").select("id,address,city,status,company_id,investor_id,source_sheet_id,slug").then((r: any) => ({ ...r, data: r.data ? noTestListings(r.data) : r.data })),
    db.from("investor_sheets").select("id,spreadsheet_id,spreadsheet_url,label,company_id"),
    db.from("investor_closed_deals").select("listing_id,company_id,address,city,status,closing_date,sold_at"),
  ]);
  const err = ce || me2 || ue || pe || le || se || sne;
  if (err) throw new HttpErr(500, "db", err.message);
  const uBy = new Map((users || []).map((u: any) => [u.id, u]));
  const pBy = new Map((profiles || []).map((p: any) => [p.user_id, p]));
  const live = new Set((listings || []).map((l: any) => l.id));
  const person = (id: string) => { const u: any = uBy.get(id) || {}; const p: any = pBy.get(id) || {}; return { userId: id, name: u.name || p.representative_name || "", email: u.email || "", role: u.role || "", isAdmin: isAdminRow(u), isMe: id === me.id, businessName: p.business_name || "", approvalStatus: isAdminRow(u) ? "APPROVED" : (p.approval_status || "PENDING") }; };
  const companies = (cos || []).map((c: any) => ({
    id: c.id, name: c.name, createdAt: c.created_at, seedUserId: c.seed_user_id || null,
    members: (mem || []).filter((m: any) => m.company_id === c.id).map((m: any) => ({ ...person(m.user_id), addedAt: m.added_at, addedBy: m.added_by || "" })),
    homes: (listings || []).filter((l: any) => l.company_id === c.id).map((l: any) => ({ id: l.id, address: l.address || "", city: l.city || "", status: l.status || "", sourceSheetId: l.source_sheet_id || "" })),
    sheets: (sheets || []).filter((s: any) => s.company_id === c.id).map((s: any) => ({ id: s.id, spreadsheetId: s.spreadsheet_id, url: s.spreadsheet_url || "", label: s.label || "" })),
    archivedDeals: (snaps || []).filter((d: any) => d.company_id === c.id && !live.has(d.listing_id)).map((d: any) => ({ id: d.listing_id, address: d.address || "", city: d.city || "", status: d.status || "SOLD", closingDate: d.closing_date || null, soldAt: d.sold_at || null })),
  }));
  const accounts = (users || []).filter((u: any) => isInvestorRow(u) || u.id === me.id).map((u: any) => person(u.id)).sort((a: any, b: any) => (a.isMe ? 1 : 0) - (b.isMe ? 1 : 0) || String(a.name).localeCompare(String(b.name)));
  const catalog = (listings || []).map((l: any) => ({ id: l.id, address: l.address || "", city: l.city || "", status: l.status || "", companyId: l.company_id || null }));
  return { companies, accounts, catalog };
}
async function companyCreate(me: any, b: any, lang: string) {
  requireAdmin(me, lang);
  const name = companyName(b.name, lang);
  const first = await linkableAccount(me, b.userId, lang);
  const id = coId(), ts = now();
  const { error } = await db.from("companies").insert({ id, name, created_by: me.id, created_at: ts, updated_at: ts });
  if (error) throw new HttpErr(500, "db", error.message);
  const { error: me2 } = await db.from("company_members").insert({ company_id: id, user_id: first.id, added_at: ts, added_by: me.id });
  if (me2) throw new HttpErr(500, "db", me2.message);
  return { ...(await companyAdminList(me, lang)), createdId: id };
}
async function companyRename(me: any, b: any, lang: string) {
  requireAdmin(me, lang);
  const c = await loadCompany(b.companyId, lang);
  const { error } = await db.from("companies").update({ name: companyName(b.name, lang), updated_at: now() }).eq("id", c.id);
  if (error) throw new HttpErr(500, "db", error.message);
  return companyAdminList(me, lang);
}
async function companyMemberAdd(me: any, b: any, lang: string) {
  requireAdmin(me, lang);
  const c = await loadCompany(b.companyId, lang);
  const u = await linkableAccount(me, b.userId, lang);
  const { error } = await db.from("company_members").upsert({ company_id: c.id, user_id: u.id, added_at: now(), added_by: me.id }, { onConflict: "company_id,user_id", ignoreDuplicates: true });
  if (error) throw new HttpErr(500, "db", error.message);
  await syncCompanyPrimary(c.id);
  return companyAdminList(me, lang);
}
async function companyHasRecords(companyId: string) {
  const [{ count: h }, { count: s }, { count: d }] = await Promise.all([
    db.from("listings").select("id", { count: "exact", head: true }).eq("company_id", companyId),
    db.from("investor_sheets").select("id", { count: "exact", head: true }).eq("company_id", companyId),
    db.from("investor_closed_deals").select("listing_id", { count: "exact", head: true }).eq("company_id", companyId),
  ]);
  return (h || 0) + (s || 0) + (d || 0) > 0;
}
async function companyMemberRemove(me: any, b: any, lang: string) {
  requireAdmin(me, lang);
  const c = await loadCompany(b.companyId, lang);
  const userId = String(b.userId || "");
  const { data: mem } = await db.from("company_members").select("user_id").eq("company_id", c.id);
  if (!(mem || []).some((m: any) => m.user_id === userId)) return companyAdminList(me, lang);
  const others = (mem || []).filter((m: any) => m.user_id !== userId);
  if (!others.length && (await companyHasRecords(c.id))) throw new HttpErr(400, "last_member", es(lang, "Es el único miembro de una compañía con casas o cierres. Agrega otro miembro primero, o quita las casas.", "This is the only member of a company with homes or closed deals. Add another member first, or unassign the homes."));
  if (others.length) await syncCompanyPrimary(c.id, userId);
  const { error } = await db.from("company_members").delete().eq("company_id", c.id).eq("user_id", userId);
  if (error) throw new HttpErr(500, "db", error.message);
  return companyAdminList(me, lang);
}
async function companyAssign(me: any, b: any, lang: string) {
  requireAdmin(me, lang);
  const c = await loadCompany(b.companyId, lang);
  const add = [...new Set(((b.listingIds || []) as any[]).map(x => String(x || "")).filter(Boolean))];
  const clear = [...new Set(((b.unassignIds || []) as any[]).map(x => String(x || "")).filter(Boolean))];
  const primary = await companyPrimary(c.id);
  if (add.length && !primary) throw new HttpErr(400, "no_members", es(lang, "Agrega al menos un miembro a la compañía antes de asignarle casas.", "Add at least one member to the company before assigning homes."));
  for (const id of add) { const { error } = await db.from("listings").update({ company_id: c.id, investor_id: primary }).eq("id", id); if (error) throw new HttpErr(500, "db", error.message); }
  for (const id of clear) { const { error } = await db.from("listings").update({ company_id: null, investor_id: null }).eq("id", id).eq("company_id", c.id); if (error) throw new HttpErr(500, "db", error.message); }
  return companyAdminList(me, lang);
}
async function companySheetsSave(me: any, b: any, lang: string) {
  requireAdmin(me, lang);
  const c = await loadCompany(b.companyId, lang);
  const primary = await companyPrimary(c.id);
  const parsed = (Array.isArray(b.sheets) ? b.sheets : []).map((s: any) => ({ spreadsheet_id: parseSheetId(s.spreadsheetId || s.spreadsheet_id || s.url || s.spreadsheetUrl || ""), spreadsheet_url: clip(s.url || s.spreadsheetUrl || "", 500), label: clip(s.label || "", 120) }));
  if (parsed.length && !primary) throw new HttpErr(400, "no_members", es(lang, "Agrega al menos un miembro a la compañía antes de vincular hojas.", "Add at least one member to the company before linking sheets."));
  const ids = new Set<string>();
  for (const p of parsed) { if (ids.has(p.spreadsheet_id)) throw new HttpErr(400, "bad_sheet"); ids.add(p.spreadsheet_id); }
  const { data: existing, error: exErr } = await db.from("investor_sheets").select("id,spreadsheet_id").eq("company_id", c.id);
  if (exErr) throw new HttpErr(500, "db", exErr.message);
  for (const ex of existing || []) {
    if (!ids.has(ex.spreadsheet_id)) { const { error } = await db.from("investor_sheets").delete().eq("id", ex.id); if (error) throw new HttpErr(500, "db", error.message); }
  }
  for (const p of parsed) {
    const { data: other, error: findErr } = await db.from("investor_sheets").select("id").eq("spreadsheet_id", p.spreadsheet_id).maybeSingle();
    if (findErr) throw new HttpErr(500, "db", findErr.message);
    const row = { id: other?.id || uid(), investor_id: primary, company_id: c.id, spreadsheet_id: p.spreadsheet_id, spreadsheet_url: p.spreadsheet_url, label: p.label, created_by: me.id };
    const { error: upErr } = await db.from("investor_sheets").upsert(row, { onConflict: "spreadsheet_id" });
    if (upErr) throw new HttpErr(500, "db", upErr.message);
    const { error: backErr } = await db.from("listings").update({ company_id: c.id, investor_id: primary }).eq("source_sheet_id", p.spreadsheet_id);
    if (backErr) throw new HttpErr(500, "db", backErr.message);
  }
  return companyAdminList(me, lang);
}
async function companyDelete(me: any, b: any, lang: string) {
  requireAdmin(me, lang);
  const c = await loadCompany(b.companyId, lang);
  const { count: mc } = await db.from("company_members").select("user_id", { count: "exact", head: true }).eq("company_id", c.id);
  if ((mc || 0) > 0 || (await companyHasRecords(c.id))) throw new HttpErr(400, "not_empty", es(lang, "Solo se puede borrar una compañía sin miembros, casas, hojas ni cierres.", "Only a company with no members, homes, sheets or closed deals can be deleted."));
  const { error } = await db.from("companies").delete().eq("id", c.id);
  if (error) throw new HttpErr(500, "db", error.message);
  return companyAdminList(me, lang);
}
// Old per-investor Admin actions map onto that person's company (their own seed company, else their first company).
async function companyForInvestor(me: any, userId: string, lang: string) {
  const { data: seed } = await db.from("companies").select("id").eq("seed_user_id", userId).maybeSingle();
  if (seed) return String(seed.id);
  const { data: mem } = await db.from("company_members").select("company_id,added_at").eq("user_id", userId).order("added_at", { ascending: true }).limit(1);
  if (mem && mem.length) return String(mem[0].company_id);
  await ensureCompanyForApprovedInvestor(userId, me.id);
  const { data: again } = await db.from("companies").select("id").eq("seed_user_id", userId).maybeSingle();
  if (!again) throw new HttpErr(400, "no_company", es(lang, "Esta cuenta no tiene compañía.", "This account has no company."));
  return String(again.id);
}
async function investorProfilesFor(me: any) {
  const map = new Map<string, any>();
  if (!me || !(isAdminRow(me) || isInvestorRow(me)) || !(await investorReady())) return map;
  const q = isAdminRow(me) ? db.from("investor_profiles").select("*") : db.from("investor_profiles").select("*").eq("user_id", me.id);
  const { data, error } = await q;
  if (error || !data) return map;
  data.forEach((p: any) => map.set(p.user_id, p));
  return map;
}
function readInvestorSignup(f: any, lang: string) {
  const businessName = String(f.businessName || f.business_name || "").trim();
  const contactMethod = String(f.contactMethod || f.contact_method || "").trim().toUpperCase();
  const contactValue = String(f.contactValue || f.contact_value || "").trim();
  const representativeName = String(f.representativeName || f.representative_name || "").trim();
  if (!businessName || !contactValue || !representativeName || !CONTACT_METHODS.includes(contactMethod)) {
    throw new HttpErr(400, "bad_investor", es(lang, "Ingresa el nombre del negocio, el método de contacto y el nombre del representante.", "Enter the business name, preferred contact method, and the representative's name."));
  }
  if (businessName.length > 160 || contactValue.length > 160 || representativeName.length > 160) throw new HttpErr(400, "bad_investor", es(lang, "Uno de los datos es demasiado largo.", "One of those fields is too long."));
  return { businessName, contactMethod, contactValue, representativeName, phone: contactMethod === "EMAIL" ? String(f.phone || "").trim() : contactValue };
}
async function maybeNotifyInvestorSignup(fields: any, email: string) {
  try {
    const c = await cfg();
    if (c.investor_signup_notify !== "1") return;
    const to = String(c.investor_notify_to || "").trim();
    if (!to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to) || !(await emailOn())) return;
    const text = ["A new investor account is pending review.", "Business: " + fields.businessName, "Representative: " + fields.representativeName, "Preferred contact (" + fields.contactMethod + "): " + fields.contactValue, "Account email: " + email, "", "No property secrets are included."].join("\n");
    await sendMail(to, "New investor account pending review | Legacy - Owner Finance", `<pre>${htmlEscape(text)}</pre>`, text);
  } catch (e) { console.error("investor signup notice skipped", (e as Error).message); }
}
async function syncInvestorApprovals(prevUsers: any[], nextUsers: any[]) {
  if (!(await investorReady())) return;
  const prev = new Map((prevUsers || []).map((u: any) => [u.id, u]));
  for (const u of nextUsers || []) {
    if (!u || u.role !== "INVESTOR" || !u.id) continue;
    const before = prev.get(u.id);
    const status = u.approvalStatus === "APPROVED" ? "APPROVED" : u.approvalStatus === "REJECTED" ? "REJECTED" : "PENDING";
    if (before && before.role === "INVESTOR" && (before.approvalStatus || "PENDING") === (u.approvalStatus || "PENDING")) continue;
    const { error } = await db.from("investor_profiles").update({ approval_status: status, approved_at: status === "APPROVED" ? now() : null, updated_at: now() }).eq("user_id", u.id);
    if (error) throw new HttpErr(500, "db", error.message);
    if (status === "APPROVED") await ensureCompanyForApprovedInvestor(u.id, "approval");
  }
}
async function requireApprovedInvestor(me: any, lang: string) {
  if (isAdminRow(me)) return { user_id: me.id, approval_status: "APPROVED", business_name: "" };
  if (!isInvestorRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo un inversionista aprobado puede hacer esto.", "Only an approved investor can do this."));
  const { data, error } = await db.from("investor_profiles").select("*").eq("user_id", me.id).maybeSingle();
  if (error) throw new HttpErr(500, "db", error.message);
  if (!data || data.approval_status !== "APPROVED") throw new HttpErr(403, "pending", es(lang, "Tu cuenta sigue en revisión.", "Your account is still being reviewed."));
  return data;
}
function centsField(v: unknown) {
  if (v == null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 1e12 || Math.round(n) !== n) throw new HttpErr(400, "bad_price", "Prices are stored in cents");
  return n;
}
function numOrNull(v: unknown, min: number, max: number) {
  if (v == null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new HttpErr(400, "bad_number");
  return n;
}
function inspectionInstant(v: unknown) {
  if (v == null || String(v).trim() === "") return null;
  const s = String(v).trim();
  const naive = s.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/);
  if (naive && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) return chicagoLocalToDate(naive[1], naive[2], naive[3]).toISOString();
  const d = new Date(s);
  if (isNaN(d.getTime())) throw new HttpErr(400, "bad_date");
  return d.toISOString();
}
function listingPatchFromClient(src: any) {
  const patch: any = {};
  const pick = (snake: string, camel: string) => src[snake] !== undefined ? src[snake] : src[camel];
  const text = (snake: string, camel: string, max: number) => { const v = pick(snake, camel); if (v !== undefined) patch[snake] = clip(v, max); };
  text("address", "address", 300); text("city", "city", 80); text("state", "state", 40); text("zip", "zip", 20);
  text("garage", "garage", 40); text("description", "description", 8000); text("public_title", "publicTitle", 200);
  text("public_summary", "publicSummary", 2000); text("photo_url", "photoUrl", 2000); text("photos_url", "photosUrl", 2000);
  text("video_url", "videoUrl", 2000); text("listing_url", "listingUrl", 2000);
  const money = (snake: string, camel: string) => { const v = pick(snake, camel); if (v !== undefined) patch[snake] = centsField(v); };
  money("asking_price", "askingPrice"); money("down_payment", "downPayment"); money("monthly_payment", "monthlyPayment");
  const term = pick("term_years", "termYears");
  if (term !== undefined) patch.term_years = Math.round(numOrNull(term, 0, 100) || 0);
  if (pick("beds", "beds") !== undefined) { const n = numOrNull(pick("beds", "beds"), 0, 30); patch.beds = n == null ? null : Math.round(n); }
  if (pick("baths", "baths") !== undefined) patch.baths = numOrNull(pick("baths", "baths"), 0, 20);
  if (pick("sqft", "sqft") !== undefined) { const n = numOrNull(pick("sqft", "sqft"), 0, 100000); patch.sqft = n == null ? null : Math.round(n); }
  if (pick("year_built", "yearBuilt") !== undefined) { const n = numOrNull(pick("year_built", "yearBuilt"), 1800, 2100); patch.year_built = n == null ? null : Math.round(n); }
  if (pick("latitude", "latitude") !== undefined) patch.latitude = geoNum(pick("latitude", "latitude"), -90, 90);
  if (pick("longitude", "longitude") !== undefined) patch.longitude = geoNum(pick("longitude", "longitude"), -180, 180);
  if (pick("photo_urls", "photoUrls") !== undefined) { const arr = pick("photo_urls", "photoUrls"); patch.photo_urls = Array.isArray(arr) ? arr.map((u: any) => clip(u, 2000)).slice(0, 40) : []; }
  if (pick("areas", "areas") !== undefined) { const arr = pick("areas", "areas"); patch.areas = Array.isArray(arr) ? arr.map((u: any) => clip(u, 80)).slice(0, 20) : []; }
  if (pick("approx_location", "approxLocation") !== undefined) { const loc = pick("approx_location", "approxLocation"); patch.approx_location = loc && typeof loc === "object" ? stripListingSecrets(loc) : null; }
  const status = pick("status", "status");
  if (status !== undefined) { const st0 = String(status || "").toUpperCase(); const st = st0 === "PENDING_EM" ? "PENDING" : st0; if (st === "PENDING_NO_EM") throw new HttpErr(400, "status_retired", "El estado Pendiente/Sin EM ya no existe: la casa pasa a Pendiente sola cuando la oferta cumple las 3 condiciones. / The Pending/NoEM status no longer exists: the home goes to Pending automatically once the offer meets the 3 conditions."); if (!LISTING_STATUSES.includes(st)) throw new HttpErr(400, "bad_status"); patch.status = st; }
  if (pick("inspection_at", "inspectionAt") !== undefined) patch.inspection_at = inspectionInstant(pick("inspection_at", "inspectionAt"));
  DC_KEYS.forEach(k => delete patch[k]);
  ["investor_id", "source_sheet_id", "company_id", "id", "daycount_backfill_source", ...SECRET_LISTING_KEYS].forEach(k => delete patch[k]);
  return patch;
}
async function applyOwnedListingPatch(me: any, src: any, lang: string) {
  const id = String(src.id || src.listingId || "");
  if (!id) throw new HttpErr(400, "bad_listing");
  const { data: ex, error: readErr } = await db.from("listings").select("id,company_id,status").eq("id", id).maybeSingle();
  if (readErr) throw new HttpErr(500, "db", readErr.message);
  if (!ex || !ownsCompanyRow(await myCompanyIds(me), ex)) throw new HttpErr(403, "forbidden", es(lang, "Solo puedes editar las casas de tu compañía.", "You can only edit your company's homes."));
  const patch = listingPatchFromClient(src);
  if (patch.status && patch.status !== ex.status) patch.sold_at = patch.status === "SOLD" || patch.status === "CLOSED" ? now() : null;
  if (!Object.keys(patch).length) throw new HttpErr(400, "empty");
  ["company_id", "companyId"].forEach(k => delete patch[k]);
  const { error } = await db.from("listings").update(patch).eq("id", id).eq("company_id", ex.company_id);
  if (error) throw new HttpErr(500, "db", error.message);
  return { ok: true, id };
}
async function investorListingSave(me: any, b: any, lang: string) {
  const src = { ...(b.fields || {}), id: b.listingId || (b.fields && b.fields.id) };
  if (isAdminRow(me)) {
    const id = String(src.id || "");
    if (!id) throw new HttpErr(400, "bad_listing");
    const patch = listingPatchFromClient(src);
    if (patch.status) {
      const { data: ex } = await db.from("listings").select("status").eq("id", id).maybeSingle();
      if (ex && patch.status !== ex.status) patch.sold_at = patch.status === "SOLD" || patch.status === "CLOSED" ? now() : null;
    }
    const { error } = await db.from("listings").update(patch).eq("id", id);
    if (error) throw new HttpErr(500, "db", error.message);
    return { ok: true, id };
  }
  await requireApprovedInvestor(me, lang);
  return applyOwnedListingPatch(me, src, lang);
}
async function saveInspection(me: any, b: any, lang: string) {
  const id = String(b.listingId || "");
  if (!id) throw new HttpErr(400, "bad_listing");
  const when = inspectionInstant(b.inspectionAt ?? b.inspection_at);
  if (isAdminRow(me)) {
    const { error } = await db.from("listings").update({ inspection_at: when }).eq("id", id);
    if (error) throw new HttpErr(500, "db", error.message);
    return { ok: true };
  }
  await requireApprovedInvestor(me, lang);
  const cos = [...(await myCompanyIds(me))];
  if (!cos.length) throw new HttpErr(403, "forbidden", es(lang, "Solo puedes editar las casas de tu compañía.", "You can only edit your company's homes."));
  const { data, error } = await db.from("listings").update({ inspection_at: when }).eq("id", id).in("company_id", cos).select("id");
  if (error) throw new HttpErr(500, "db", error.message);
  if (!data || !data.length) throw new HttpErr(403, "forbidden", es(lang, "Solo puedes editar tus propias casas.", "You can only edit your own homes."));
  return { ok: true };
}
function parseSheetId(raw: unknown) {
  const s = String(raw || "").trim();
  const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  const id = (m ? m[1] : s).trim();
  if (!/^[a-zA-Z0-9-_]{15,}$/.test(id)) throw new HttpErr(400, "bad_sheet");
  return id;
}
async function ownedListingRows(cos: Set<string>) {
  if (!cos.size) return [] as any[];
  const { data, error } = await db.from("listings").select("*").in("company_id", [...cos]);
  if (error) throw new HttpErr(500, "db", error.message);
  return noTestListings(data) as any[];
}
function placeOf(l: any) {
  return { id: l.id, companyId: l.company_id || null, address: String(l.address || ""), city: String(l.city || ""), state: l.state || "OK", zip: l.zip || "", status: l.status || "", inspectionAt: l.inspection_at || null, soldAt: l.sold_at || null };
}
function chicagoYear(d = new Date()) { return Number(chicagoYmd(d).slice(0, 4)); }
function chicagoWeekBounds() {
  const [y, m, d] = chicagoYmd().split("-").map(Number);
  const anchor = new Date(Date.UTC(y, m - 1, d));
  const start = new Date(anchor);
  start.setUTCDate(start.getUTCDate() - anchor.getUTCDay());
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const iso = (dt: Date) => dt.toISOString().slice(0, 10);
  return { start: iso(start), end: iso(end) };
}
function ymdOfInstant(v: unknown) {
  if (!v) return "";
  const d = new Date(String(v));
  return isNaN(d.getTime()) ? "" : chicagoYmd(d);
}
function personOf(id: string, roles: Map<string, any>, kv: any) {
  const row = roles.get(id) || ((kv.users || []).find((u: any) => u.id === id) || {});
  return { userId: id || "", name: row.name || "—", role: String(row.role || "") };
}
async function activityMaps(ids: string[]) {
  const { value: kv } = await getKv();
  const views = new Map<string, any>();
  const favs = new Map<string, any>();
  for (const v of kv.propertyViews || []) {
    if (!v?.id || !ids.includes(v.listingId)) continue;
    views.set(v.id, { id: v.id, userId: v.userId, listingId: v.listingId, viewedAt: v.createdAt || v.viewedAt || null });
  }
  for (const f of kv.favorites || []) {
    if (!f?.id || !ids.includes(f.listingId)) continue;
    favs.set(f.id, { id: f.id, userId: f.userId, listingId: f.listingId });
  }
  if (ids.length) {
    const [{ data: vrows, error: ve }, { data: frows, error: fe }] = await Promise.all([
      db.from("property_views").select("id,user_id,listing_id,viewed_at").in("listing_id", ids),
      db.from("favorites").select("id,user_id,listing_id").in("listing_id", ids),
    ]);
    const actErr = ve || fe;
    if (actErr) throw new HttpErr(500, "db", actErr.message);
    (vrows || []).forEach((v: any) => views.set(v.id, { id: v.id, userId: v.user_id, listingId: v.listing_id, viewedAt: v.viewed_at }));
    (frows || []).forEach((f: any) => favs.set(f.id, { id: f.id, userId: f.user_id, listingId: f.listing_id }));
  }
  return { views: [...views.values()], favs: [...favs.values()], kv };
}
async function offersFor(ids: string[], kv: any) {
  const map = new Map<string, any>();
  for (const o of kv.offers || []) {
    if (!o?.id || !ids.includes(o.listingId)) continue;
    map.set(o.id, { id: o.id, listingId: o.listingId, userId: o.userId, buyerName: "", status: o.status || "SUBMITTED", offerPrice: o.offerPrice ?? null, downPayment: o.downPayment ?? null, monthlyPayment: o.monthlyPayment ?? null, notes: o.notes || "", createdAt: o.createdAt || null, kvStatus: o.status || "", kvRespondedAt: o.respondedAt || null });
  }
  if (ids.length) {
    const { data, error } = await db.from("offers").select("id,listing_id,user_id,buyer_name,buyer_phone,offered_price,down_payment,monthly_payment,notes,status,created_at,updated_at,counter_price,counter_down,counter_monthly,admin_notes").in("listing_id", ids);
    if (error) throw new HttpErr(500, "db", error.message);
    for (const o of data || []) {
      const prev = map.get(o.id) || {};
      map.set(o.id, { id: o.id, listingId: o.listing_id, userId: o.user_id, buyerName: o.buyer_name || prev.buyerName || "", buyerPhone: o.buyer_phone || "", status: o.status || prev.status || "SUBMITTED", offerPrice: o.offered_price ?? prev.offerPrice ?? null, downPayment: o.down_payment ?? prev.downPayment ?? null, monthlyPayment: o.monthly_payment ?? prev.monthlyPayment ?? null, notes: o.notes || prev.notes || "", createdAt: o.created_at || prev.createdAt || null, kvStatus: prev.kvStatus || "", kvRespondedAt: prev.kvRespondedAt || null, tableRespondedAt: o.updated_at || null, counterPrice: o.counter_price ?? null, counterDown: o.counter_down ?? null, counterMonthly: o.counter_monthly ?? null, adminNotes: o.admin_notes || "" });
    }
  }
  return [...map.values()];
}
// v60: descriptions live in documents.description (migration 20261204120000). Best-effort: before the migration is applied this returns nothing and callers fall back to the kv copy.
async function docDescriptions(ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!ids.length) return out;
  try {
    const { data, error } = await db.from("documents").select("id,description").in("id", ids);
    if (!error) (data || []).forEach((r: any) => { if (r?.description) out.set(r.id, cleanDocDescription(r.description)); });
  } catch (_) { /* column not there yet */ }
  return out;
}
async function docsFor(ids: string[], kv: any) {
  const map = new Map<string, any>();
  for (const d of kv.documents || []) {
    if (!d?.id || !ids.includes(d.listingId)) continue;
    map.set(d.id, { id: d.id, listingId: d.listingId, name: d.name || "document", description: cleanDocDescription(d.description), docType: d.docType || "GENERAL", dataUrl: d.hasFile ? "" : (d.dataUrl || ""), hasFile: !!d.hasFile, createdAt: d.createdAt || null });
  }
  if (ids.length) {
    const { data, error } = await db.from("documents").select("id,listing_id,category,file_name,data_url,storage_path,created_at").in("listing_id", ids);
    if (error) throw new HttpErr(500, "db", error.message);
    const dd = await docDescriptions((data || []).map((d: any) => d.id));
    (data || []).forEach((d: any) => map.set(d.id, { id: d.id, listingId: d.listing_id, name: d.file_name || "document", description: dd.get(d.id) ?? cleanDocDescription(map.get(d.id)?.description), docType: d.category || "GENERAL", dataUrl: d.storage_path ? "" : (d.data_url || ""), hasFile: !!d.storage_path, createdAt: d.created_at }));
  }
  return [...map.values()];
}
async function investorFeed(me: any, listings: any[], kv: any) {
  const ids = listings.map((l: any) => l.id);
  const idSet = new Set(ids);
  const byId = new Map(listings.map((l: any) => [l.id, l]));
  const items: any[] = [];
  const { list } = await mergedShowings();
  list.filter((s: any) => idSet.has(s.listingId) && !["DENIED", "CANCELLED", "CANCELED", "DECLINED"].includes(String(s.status || "").toUpperCase())).forEach((s: any) => {
    const l = byId.get(s.listingId) || {};
    items.push({ id: "sh-" + s.id, kind: "SHOWING", at: s.createdAt || s.preferredAt || "", listingId: s.listingId, address: l.address || "", city: l.city || "", status: s.status, detail: s.preferredAt || "" });
  });
  (await offersFor(ids, kv)).filter((o: any) => !DEAD_OFFER.has(String(o.status || "").toUpperCase())).forEach((o: any) => {
    const l = byId.get(o.listingId) || {};
    items.push({ id: "of-" + o.id, kind: "OFFER", at: o.createdAt || "", listingId: o.listingId, address: l.address || "", city: l.city || "", status: o.status, detail: o.buyerName || "" });
  });
  if (ids.length) {
    const { data, error } = await db.from("listing_status_history").select("id,listing_id,new_status,changed_at").in("listing_id", ids).order("id", { ascending: false }).limit(80);
    if (error) throw new HttpErr(500, "db", error.message);
    (data || []).forEach((h: any) => {
      const st = String(h.new_status || "").toUpperCase();
      if (!PENDING_STATUSES.has(st) && st !== "SOLD" && st !== "CLOSED") return;
      const l = byId.get(h.listing_id) || {};
      items.push({ id: "hist-" + h.id, kind: st === "SOLD" || st === "CLOSED" ? "CLOSED" : "CONTRACT", at: h.changed_at, listingId: h.listing_id, address: l.address || "", city: l.city || "", status: st, detail: st });
    });
    const alerts = await db.from("contract_alerts").select("id,listing_id,new_status,changed_at").eq("user_id", me.id).order("changed_at", { ascending: false }).limit(30);
    if (!alerts.error) (alerts.data || []).forEach((a: any) => {
      if (!PENDING_STATUSES.has(String(a.new_status || "").toUpperCase())) return;
      const l = byId.get(a.listing_id) || {};
      items.push({ id: "al-" + a.id, kind: "CONTRACT", at: a.changed_at, listingId: a.listing_id, address: l.address || "", city: l.city || "", status: a.new_status, detail: a.new_status });
    });
  }
  const seen = new Set<string>();
  // v37: the same contract change arrives once from status history and once from the alert row; show it once.
  const key = (it: any) => (it.kind === "CONTRACT" ? `c:${it.listingId}:${String(it.status || "").toUpperCase()}:${it.at}` : it.id);
  return items.filter(it => (seen.has(key(it)) ? false : (seen.add(key(it)), true))).sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))).slice(0, 40);
}
async function investorHome(me: any, lang: string) {
  await requireApprovedInvestor(me, lang);
  const cos = await myCompanyIds(me);
  const listings = await ownedListingRows(cos);
  const ids = listings.map(l => l.id);
  const { views, favs, kv } = await activityMaps(ids);
  const roles = await roleMap([...views.map(v => v.userId), ...favs.map(f => f.userId)]);
  const group = (rows: any[]) => {
    const m = new Map<string, any[]>();
    rows.forEach(r => { const arr = m.get(r.listingId) || []; arr.push(r); m.set(r.listingId, arr); });
    return m;
  };
  const viewsBy = group(views), favsBy = group(favs);
  const year = chicagoYear();
  const homes = listings.map(l => {
    const vrows = viewsBy.get(l.id) || [];
    const frows = favsBy.get(l.id) || [];
    const people = new Map<string, any>();
    vrows.forEach(v => {
      const key = v.userId || "unknown";
      const p = people.get(key) || { ...personOf(key, roles, kv), count: 0, lastAt: null };
      p.count += 1;
      if (!p.lastAt || String(v.viewedAt || "") > String(p.lastAt || "")) p.lastAt = v.viewedAt;
      people.set(key, p);
    });
    const favoriters: any[] = [];
    frows.forEach(f => { const p = personOf(f.userId, roles, kv); if (!favoriters.some(x => x.userId === p.userId)) favoriters.push(p); });
    return { ...placeOf(l), views: vrows.length, favorites: frows.length, viewers: [...people.values()].sort((a, b) => b.count - a.count).slice(0, 100), favoriters: favoriters.slice(0, 100) };
  }).sort((a, b) => b.views - a.views || a.address.localeCompare(b.address));
  const closedYtd = listings.filter(l => {
    const st = String(l.status || "").toUpperCase();
    return (st === "SOLD" || st === "CLOSED") && ymdOfInstant(l.sold_at || l.updated_at).startsWith(String(year));
  }).map(placeOf).concat((await purgedClosedDeals(cos, ids)).filter(d => ymdOfInstant(d.soldAt || "").startsWith(String(year))));
  const underContract = listings.filter(l => PENDING_STATUSES.has(String(l.status || "").toUpperCase())).map(placeOf);
  const feed = (await investorFeed(me, listings, kv)).map((it: any) => ({ ...it, companyId: (listings.find((l: any) => l.id === it.listingId) || {}).company_id || null }));
  return { companies: await companiesByIds([...cos]), homes, totals: { views: homes.reduce((n, h) => n + h.views, 0), favorites: homes.reduce((n, h) => n + h.favorites, 0), closedYtd: closedYtd.length, underContract: underContract.length }, closedYtd, underContract, feed };
}
async function investorTransactions(me: any, lang: string) {
  await requireApprovedInvestor(me, lang);
  const cos = await myCompanyIds(me);
  const listings = await ownedListingRows(cos);
  const ids = listings.map(l => l.id);
  const byId = new Map(listings.map(l => [l.id, l]));
  const { value: kv } = await getKv();
  const { list } = await mergedShowings();
  const homeShowings = list.filter((s: any) => ids.includes(s.listingId));
  const roles = await roleMap(homeShowings.map((s: any) => s.userId));
  const showings = homeShowings.map((s: any) => {
    const l = byId.get(s.listingId) || {};
    const who = personOf(s.userId, roles, kv);
    return { id: s.id, listingId: s.listingId, companyId: l.company_id || null, address: l.address || "", city: l.city || "", preferredAt: s.preferredAt, status: s.status, requester: who.name, requesterRole: who.role, agentUserId: resolvedAgentId(s, roles, kv) };
  }).sort((a: any, b: any) => String(b.preferredAt || "").localeCompare(String(a.preferredAt || "")));
  const offers = (await offersFor(ids, kv)).map((o: any) => { const l = byId.get(o.listingId) || {}; const { buyerPhone: _bp, ...oo } = o; return { ...oo, companyId: l.company_id || null, address: l.address || "", city: l.city || "" }; }).sort((a: any, b: any) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const week = chicagoWeekBounds();
  const inspectionsThisWeek = listings.filter(l => { const y = ymdOfInstant(l.inspection_at); return !!y && y >= week.start && y <= week.end; }).map(placeOf);
  // v34: documents are only listed for homes the investor owns that are under contract or closed.
  const docs = await docsFor(listings.filter(l => INVESTOR_DOC_STATUSES.has(String(l.status || "").toUpperCase().trim())).map(l => l.id), kv);
  const underContract = listings.filter(l => PENDING_STATUSES.has(String(l.status || "").toUpperCase())).map(l => ({ ...placeOf(l), documents: docs.filter(d => d.listingId === l.id) }));
  const closedLive = listings.filter(l => { const st = String(l.status || "").toUpperCase(); return st === "SOLD" || st === "CLOSED"; });
  const ci = await closingInfoFor(closedLive.map(l => l.id));
  // v35: purged closed deals stay listed (with their documents) through the investor's private snapshot.
  const purged = await purgedClosedDeals(cos, ids);
  const purgedDocs = await docsFor(purged.map(p => p.id), kv);
  const closed = closedLive.map(l => { const c = ci.get(l.id) || {}; return { ...placeOf(l), askingPrice: l.asking_price ?? null, soldPrice: c.soldPrice ?? null, closingDate: c.closingDate || null, archived: false, documents: docs.filter(d => d.listingId === l.id) }; })
    .concat(purged.map(p => ({ ...p, documents: purgedDocs.filter(d => d.listingId === p.id) })))
    .sort((a: any, b: any) => String(b.closingDate || b.soldAt || "").localeCompare(String(a.closingDate || a.soldAt || "")));
  return { companies: await companiesByIds([...cos]), offers, showings, approvedShowings: showings.filter(s => s.status === "APPROVED"), underContract, inspectionsThisWeek, closed, week };
}
async function reviewInvestor(me: any, userId: string, status: string, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo administración.", "Admins only."));
  const st = status === "APPROVED" || status === "REJECTED" || status === "PENDING" ? status : "";
  if (!st || !userId) throw new HttpErr(400, "bad_status");
  const { data: user, error } = await db.from("app_users").select("id,role").eq("id", userId).maybeSingle();
  if (error) throw new HttpErr(500, "db", error.message);
  if (!user || user.role !== "INVESTOR") throw new HttpErr(404, "no_user", es(lang, "No es una cuenta de inversionista.", "That is not an investor account."));
  const { error: up } = await db.from("investor_profiles").update({ approval_status: st, approved_at: st === "APPROVED" ? now() : null, updated_at: now() }).eq("user_id", userId);
  if (up) throw new HttpErr(500, "db", up.message);
  if (st === "APPROVED") await ensureCompanyForApprovedInvestor(userId, me.id);
  const { value: kv } = await getKv();
  kv.users = (kv.users || []).map((u: any) => u.id === userId ? { ...u, role: "INVESTOR", approvalStatus: st, approvedAt: st === "APPROVED" ? now() : u.approvedAt, updatedAt: now() } : u);
  await putKv(kv);
  return { ok: true, approvalStatus: st };
}
async function investorAdminList(me: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo administración.", "Admins only."));
  const [{ data: profiles, error: pe }, { data: sheets, error: se }, { data: users, error: ue }, { data: listings, error: le }] = await Promise.all([
    db.from("investor_profiles").select("*"),
    db.from("investor_sheets").select("*"),
    db.from("app_users").select("id,name,email,role").eq("role", "INVESTOR"),
    db.from("listings").select("id,address,city,status,investor_id,source_sheet_id,slug").then((r: any) => ({ ...r, data: r.data ? noTestListings(r.data) : r.data })),
  ]);
  const adminErr = pe || se || ue || le;
  if (adminErr) throw new HttpErr(500, "db", adminErr.message);
  const { value: kv } = await getKv();
  const kvUsers = new Map((kv.users || []).map((u: any) => [u.id, u]));
  const sheetsBy = new Map<string, any[]>();
  (sheets || []).forEach((s: any) => { const arr = sheetsBy.get(s.investor_id) || []; arr.push({ id: s.id, spreadsheetId: s.spreadsheet_id, url: s.spreadsheet_url || "", label: s.label || "" }); sheetsBy.set(s.investor_id, arr); });
  const investors = (users || []).map((u: any) => {
    const p = (profiles || []).find((x: any) => x.user_id === u.id);
    const ku: any = kvUsers.get(u.id) || {};
    return { userId: u.id, name: u.name || ku.name || "", email: u.email, approvalStatus: (p && p.approval_status) || ku.approvalStatus || "PENDING", ...(p ? investorPublic(p) : {}), sheets: sheetsBy.get(u.id) || [], listings: (listings || []).filter((l: any) => l.investor_id === u.id).map((l: any) => ({ id: l.id, address: l.address || "", city: l.city || "", status: l.status || "", sourceSheetId: l.source_sheet_id || "" })) };
  });
  return { investors, catalog: (listings || []).map((l: any) => ({ id: l.id, address: l.address || "", city: l.city || "", status: l.status || "", investorId: l.investor_id || null, sourceSheetId: l.source_sheet_id || "" })) };
}
async function saveInvestorSheets(me: any, b: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo administración.", "Admins only."));
  if (await companiesReady()) { await companySheetsSave(me, { companyId: await companyForInvestor(me, String(b.userId || ""), lang), sheets: b.sheets }, lang); return investorAdminList(me, lang); }
  const userId = String(b.userId || "");
  const { data: user, error } = await db.from("app_users").select("id,role").eq("id", userId).maybeSingle();
  if (error) throw new HttpErr(500, "db", error.message);
  if (!user || user.role !== "INVESTOR") throw new HttpErr(404, "no_user");
  const parsed = (Array.isArray(b.sheets) ? b.sheets : []).map((s: any) => ({ spreadsheet_id: parseSheetId(s.spreadsheetId || s.spreadsheet_id || s.url || s.spreadsheetUrl || ""), spreadsheet_url: clip(s.url || s.spreadsheetUrl || "", 500), label: clip(s.label || "", 120) }));
  const ids = new Set<string>();
  for (const p of parsed) { if (ids.has(p.spreadsheet_id)) throw new HttpErr(400, "bad_sheet"); ids.add(p.spreadsheet_id); }
  const { data: existing, error: exErr } = await db.from("investor_sheets").select("id,spreadsheet_id").eq("investor_id", userId);
  if (exErr) throw new HttpErr(500, "db", exErr.message);
  for (const ex of existing || []) {
    if (!ids.has(ex.spreadsheet_id)) { const { error: delErr } = await db.from("investor_sheets").delete().eq("id", ex.id); if (delErr) throw new HttpErr(500, "db", delErr.message); }
  }
  for (const p of parsed) {
    const { data: other, error: findErr } = await db.from("investor_sheets").select("id").eq("spreadsheet_id", p.spreadsheet_id).maybeSingle();
    if (findErr) throw new HttpErr(500, "db", findErr.message);
    const row = { id: other?.id || uid(), investor_id: userId, spreadsheet_id: p.spreadsheet_id, spreadsheet_url: p.spreadsheet_url, label: p.label, created_by: me.id };
    const { error: upErr } = await db.from("investor_sheets").upsert(row, { onConflict: "spreadsheet_id" });
    if (upErr) throw new HttpErr(500, "db", upErr.message);
    const { error: backErr } = await db.from("listings").update({ investor_id: userId }).eq("source_sheet_id", p.spreadsheet_id);
    if (backErr) throw new HttpErr(500, "db", backErr.message);
  }
  return investorAdminList(me, lang);
}
async function assignInvestorListings(me: any, b: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo administración.", "Admins only."));
  if (await companiesReady()) { await companyAssign(me, { companyId: await companyForInvestor(me, String(b.userId || ""), lang), listingIds: b.listingIds, unassignIds: b.unassignIds }, lang); return investorAdminList(me, lang); }
  const userId = String(b.userId || "");
  const { data: user, error } = await db.from("app_users").select("id,role").eq("id", userId).maybeSingle();
  if (error) throw new HttpErr(500, "db", error.message);
  if (!user || user.role !== "INVESTOR") throw new HttpErr(404, "no_user");
  const add = [...new Set(((b.listingIds || []) as any[]).map(x => String(x || "")).filter(Boolean))];
  const clear = [...new Set(((b.unassignIds || []) as any[]).map(x => String(x || "")).filter(Boolean))];
  for (const id of add) { const { error: up } = await db.from("listings").update({ investor_id: userId }).eq("id", id); if (up) throw new HttpErr(500, "db", up.message); }
  for (const id of clear) { const { error: up } = await db.from("listings").update({ investor_id: null }).eq("id", id).eq("investor_id", userId); if (up) throw new HttpErr(500, "db", up.message); }
  return investorAdminList(me, lang);
}
async function assertCanManageShowing(me: any, showing: any, lang: string) {
  const { data: listing, error } = await db.from("listings").select("id,investor_id,company_id,address,city").eq("id", showing.listingId).maybeSingle();
  if (error) throw new HttpErr(500, "db", error.message);
  if (isAdminRow(me)) return listing;
  await requireApprovedInvestor(me, lang);
  if (!listing || !ownsCompanyRow(await myCompanyIds(me), listing)) throw new HttpErr(403, "forbidden", es(lang, "Solo puedes decidir visitas de las casas de tu compañía.", "You can only decide showings on your company's homes."));
  return listing;
}
async function decideShowing(me: any, b: any, lang: string) {
  const status = String(b.status || "").toUpperCase();
  if (!["APPROVED", "DENIED", "CANCELLED"].includes(status)) throw new HttpErr(400, "bad_status");
  const { list, kv } = await mergedShowings();
  const showing = list.find((s: any) => s.id === String(b.showingId || ""));
  if (!showing) throw new HttpErr(404, "no_showing", es(lang, "No encontramos esa visita.", "We could not find that showing."));
  await assertCanManageShowing(me, showing, lang);
  const cur = String(showing.status || "REQUESTED").toUpperCase();
  if ((status === "APPROVED" || status === "DENIED") && cur !== "REQUESTED") throw new HttpErr(400, "bad_status", es(lang, "Esta visita ya fue decidida.", "This showing was already decided."));
  if (status === "CANCELLED" && cur !== "APPROVED") throw new HttpErr(400, "bad_status", es(lang, "Solo puedes cancelar una visita aprobada.", "You can only cancel an approved showing."));
  const { data: ex, error: readErr } = await db.from("showings").select("id").eq("id", showing.id).maybeSingle();
  if (readErr) throw new HttpErr(500, "db", readErr.message);
  if (ex) {
    const { error } = await db.from("showings").update({ status }).eq("id", showing.id);
    if (error) throw new HttpErr(500, "db", error.message);
  } else {
    const { error } = await db.from("showings").insert({ id: showing.id, listing_id: showing.listingId, user_id: showing.userId, preferred_at: showing.preferredAt || "", status, created_at: showing.createdAt || now() });
    if (error) throw new HttpErr(500, "db", error.message);
  }
  const arr = [...(kv.showings || [])];
  const i = arr.findIndex((s: any) => s.id === showing.id);
  const next = { ...(i >= 0 ? arr[i] : { id: showing.id, listingId: showing.listingId, userId: showing.userId, preferredAt: showing.preferredAt, createdAt: showing.createdAt || now() }), status, updatedAt: now() };
  if (i >= 0) arr[i] = next; else arr.push(next);
  kv.showings = arr;
  await putKv(kv);
  return { ok: true, id: showing.id, status };
}
async function messageShowingAgent(me: any, b: any, lang: string) {
  const body = clip(b.body, 4000).trim();
  if (!body) throw new HttpErr(400, "empty", es(lang, "Escribe un mensaje.", "Write a message."));
  const { list, kv } = await mergedShowings();
  const showing = list.find((s: any) => s.id === String(b.showingId || ""));
  if (!showing) throw new HttpErr(404, "no_showing", es(lang, "No encontramos esa visita.", "We could not find that showing."));
  await assertCanManageShowing(me, showing, lang);
  if (String(showing.status || "").toUpperCase() !== "APPROVED") throw new HttpErr(400, "not_approved", es(lang, "El mensaje al agente queda disponible cuando la visita está aprobada.", "Message agent is available once the showing is approved."));
  const roles = await roleMap([showing.userId, me.id]);
  const agentId = resolvedAgentId(showing, roles, kv);
  if (!agentId) throw new HttpErr(400, "no_agent", es(lang, "No hay un agente ligado a esta visita.", "There is no agent on this showing."));
  const id = uid();
  const ts = now();
  const { error } = await db.from("messages").insert({ id, sender_id: me.id, receiver_id: agentId, listing_id: showing.listingId, action_type: "SHOWING_MESSAGE", body, created_at: ts });
  if (error) throw new HttpErr(500, "db", error.message);
  kv.messages = [...(kv.messages || []), { id, fromUserId: me.id, toUserId: agentId, listingId: showing.listingId, kind: "SHOWING_MESSAGE", body, createdAt: ts }];
  await putKv(kv);
  background(notifyNewMessages([{ id, from: me.id, to: agentId, kind: "SHOWING_MESSAGE" }]));
  return { ok: true, id, toUserId: agentId };
}

// ---- v15: owner account notices, new-message email notices, unread message tracking ----
// Owner notices go to the renamed admin mailbox, not the old legacy.app address.
const OWNER_NOTIFY_DEFAULT = MAIN_ADMIN_EMAIL;
const APP_URL = "https://legacyownerfinance.net";
const NOTICE_ROLES = new Set(["AGENT", "ADMIN", "SELLER", "INVESTOR"]);
let messagesCache: { at: number; ok: boolean } | null = null;

async function messagesReady() {
  if (messagesCache && Date.now() - messagesCache.at < 15000) return messagesCache.ok;
  const a = await db.from("messages").select("read_at").limit(1);
  const b = a.error ? a : await db.from("message_email_notices").select("message_id").limit(1);
  const c = b.error ? b : await db.from("account_notices").select("id").limit(1);
  const ok = !c.error;
  messagesCache = { at: Date.now(), ok };
  return ok;
}
function background(task: Promise<unknown>) {
  const safe = task.catch((e) => console.error("background task failed", (e as Error).message));
  const runtime = (globalThis as any).EdgeRuntime;
  if (runtime?.waitUntil) runtime.waitUntil(safe);
}
const cleanName = (v: unknown) => String(v || "").replace(/[\r\n<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
const convKey = (a: string, b: string) => [a, b].sort().join("|");
const roleLabelEs = (r: string) => ({ AGENT: "Agente", ADMIN: "Administrador", SELLER: "Vendedor", INVESTOR: "Inversionista" } as Record<string, string>)[r] || r;

// Tell the owner about every new Agent / Admin / Seller / Investor account. Never includes a password.
async function notifyAccountCreated(u: { id: string; role: string; name?: string; email?: string; business?: string }, kind = "CREATED") {
  const role = String(u.role || "").toUpperCase();
  if (!u.id || !NOTICE_ROLES.has(role) || !(await messagesReady())) return;
  if (/\+legacytest/i.test(String(u.email || ""))) return; // v26: no owner email for fer.okc94+legacytest-* test accounts
  const id = `acct:${kind}:${u.id}:${role}`;
  const { error: insErr } = await db.from("account_notices").insert({ id, user_id: u.id, role, kind, status: "pending" });
  if (insErr) { if (insErr.code !== "23505") console.error("account notice insert failed", insErr.code); return; }
  const c = await cfg();
  const to = String(c.account_notify_to || OWNER_NOTIFY_DEFAULT).trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to) || !(await emailOn())) { await db.from("account_notices").update({ status: "skipped" }).eq("id", id); return; }
  const when = new Intl.DateTimeFormat("es-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" }).format(new Date());
  const title = kind === "ROLE_CHANGED" ? "Cambio de rol en una cuenta" : "Nueva cuenta creada";
  const rows: [string, string][] = [["Rol", roleLabelEs(role)], ["Nombre", cleanName(u.name) || "—"], ["Correo", String(u.email || "—").slice(0, 160)]];
  if (u.business) rows.push(["Negocio / brokerage", cleanName(u.business)]);
  rows.push(["Fecha", `${when} (hora de Chicago)`]);
  const text = `Legacy - Owner Finance\n\n${title}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nRevisar y aprobar: ${APP_URL}\nEntra como administrador, Panel Admin, Cuentas pendientes de aprobación.`;
  const html = `<div lang="es" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokerage By: KLC Real Estate, LLC</p><h3>${htmlEscape(title)}</h3><table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#555">${htmlEscape(k)}</td><td style="padding:4px 0"><b>${htmlEscape(v)}</b></td></tr>`).join("")}</table><p style="margin-top:20px"><a href="${APP_URL}" style="background:#0b1f3a;color:#f8d57e;padding:10px 18px;border-radius:8px;text-decoration:none">Revisar y aprobar en la app</a></p><p style="font-size:12px;color:#555">Entra como administrador, Panel Admin, Cuentas pendientes de aprobación.</p></div>`;
  try {
    await sendMail(to, `${title}: ${roleLabelEs(role)} ${cleanName(u.name) || ""} | Legacy - Owner Finance`.replace(/\s+\|/, " |"), html, text);
    await db.from("account_notices").update({ status: "sent", sent_at: now() }).eq("id", id);
  } catch (e) {
    await db.from("account_notices").update({ status: "failed", last_error: String((e as Error).message || "send_failed").slice(0, 300) }).eq("id", id);
  }
}

function messageMail(lang: string, senderName: string) {
  const name = senderName || es(lang, "un usuario", "a user");
  const subject = es(lang, `Tienes un nuevo mensaje de ${name} en Legacy - Owner Finance`, `You have a new message from ${name} in Legacy - Owner Finance`);
  const line = es(lang, `Tienes un nuevo mensaje de ${name}.`, `You have a new message from ${name}.`);
  const invite = es(lang, "Abre la app para leerlo y responder:", "Open the app to read and reply:");
  const text = `Legacy - Owner Finance\nBrokerage By: KLC Real Estate, LLC\n\n${line}\n\n${invite}\n${APP_URL}`;
  const html = `<div lang="${lang}" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokerage By: KLC Real Estate, LLC</p><h3>${htmlEscape(line)}</h3><p>${htmlEscape(invite)}</p><p><a href="${APP_URL}" style="background:#0b1f3a;color:#f8d57e;padding:10px 18px;border-radius:8px;text-decoration:none">${htmlEscape(es(lang, "Abrir Legacy - Owner Finance", "Open Legacy - Owner Finance"))}</a></p></div>`;
  return { subject, text, html };
}
// One email per message id (dedupe across save/write), and at most one per recipient per conversation per window. Never includes the message body.
async function notifyOneMessage(m: { id: string; from: string; to: string; kind?: string }) {
  const id = String(m.id || ""), from = String(m.from || ""), to = String(m.to || "");
  const kind = String(m.kind || "MESSAGE").toUpperCase();
  if (!id || !from || !to || from === to || from === "legacy-system" || CONFIRMATION_TYPES.includes(kind)) return;
  if (!(await messagesReady())) return;
  const conv = convKey(from, to);
  const { error: insErr } = await db.from("message_email_notices").insert({ message_id: id, recipient_id: to, sender_id: from, conv_key: conv, status: "pending" });
  if (insErr) { if (insErr.code !== "23505") console.error("message notice insert failed", insErr.code); return; }
  const setStatus = (status: string, extra: any = {}) => db.from("message_email_notices").update({ status, ...extra }).eq("message_id", id);
  const { data: users } = await db.from("app_users").select("id,name,email,preferred_lang").in("id", [from, to]);
  const rec = (users || []).find((u: any) => u.id === to), snd = (users || []).find((u: any) => u.id === from);
  if (!rec || !snd || !String(rec.email || "").trim() || !(await emailOn())) { await setStatus("skipped"); return; }
  const c = await cfg();
  const windowMin = Math.max(1, Math.min(Number(c.message_throttle_minutes) || 15, 1440));
  const { data: claimed, error: claimErr } = await db.rpc("claim_message_email", { p_recipient: to, p_conv: conv, p_window_minutes: windowMin });
  if (claimErr) { await setStatus("failed", { last_error: "claim_failed" }); return; }
  if (!claimed) { await setStatus("throttled"); return; }
  const lang = rec.preferred_lang === "en" ? "en" : "es";
  const mail = messageMail(lang, cleanName(snd.name));
  try {
    await sendMail(String(rec.email).trim(), mail.subject, mail.html, mail.text);
    await setStatus("sent", { sent_at: now() });
  } catch (e) {
    await setStatus("failed", { last_error: String((e as Error).message || "send_failed").slice(0, 300) });
    await db.from("message_email_throttle").update({ last_emailed_at: "1970-01-01T00:00:00Z" }).eq("recipient_id", to).eq("conv_key", conv);
  }
}
async function notifyNewMessages(list: { id: string; from: string; to: string; kind?: string }[]) {
  for (const m of list) { try { await notifyOneMessage(m); } catch (e) { console.error("message notice failed", (e as Error).message); } }
}
function newKvMessages(me: any, previous: any, next: any) {
  const known = new Set((previous.messages || []).map((x: any) => x.id));
  return (next.messages || []).filter((x: any) => x?.id && x.fromUserId === me.id && x.toUserId && !known.has(x.id)).map((x: any) => ({ id: x.id, from: x.fromUserId, to: x.toUserId, kind: x.kind || "MESSAGE" }));
}

const isSystemMessage = (m: any) => (m.sender_id ?? m.fromUserId) === "legacy-system" || CONFIRMATION_TYPES.includes(String(m.action_type ?? m.kind ?? "").toUpperCase());
// Messages saved only in the shared state are copied into the messages table so they can carry read_at.
async function mirrorKvMessages(me: any) {
  const [{ value: kv }, c] = [await getKv(), await cfg()];
  const epoch = String(c.messages_badge_epoch || "");
  if (!epoch) return;
  const mine = (kv.messages || []).filter((m: any) => m?.id && m.toUserId === me.id && m.fromUserId && m.fromUserId !== me.id && !isSystemMessage(m) && String(m.createdAt || "") > epoch).slice(-300);
  if (!mine.length) return;
  const { data: have } = await db.from("messages").select("id").in("id", mine.map((m: any) => m.id));
  const known = new Set((have || []).map((r: any) => r.id));
  const rows = mine.filter((m: any) => !known.has(m.id)).map((m: any) => ({ id: m.id, sender_id: m.fromUserId, receiver_id: m.toUserId, listing_id: m.listingId || null, action_type: m.kind || "MESSAGE", body: String(m.body || ""), created_at: m.createdAt }));
  if (rows.length) { const { error } = await db.from("messages").upsert(rows, { onConflict: "id", ignoreDuplicates: true }); if (error) console.error("mirror kv messages failed", error.code); }
}
async function unreadSummary(me: any, opts: { mirror?: boolean } = {}) {
  if (opts.mirror !== false) await mirrorKvMessages(me);
  await markDelivered(me);
  const { data, error } = await db.from("messages").select("id,sender_id,action_type,created_at").eq("receiver_id", me.id).is("read_at", null).order("created_at", { ascending: false }).limit(1000);
  if (error) throw new HttpErr(500, "db", error.message);
  const rows = (data || []).filter((r: any) => r.sender_id && r.sender_id !== me.id && !isSystemMessage(r));
  const by = new Map<string, { peerId: string; unread: number; lastAt: string }>();
  for (const r of rows) {
    const t = by.get(r.sender_id) || { peerId: r.sender_id, unread: 0, lastAt: "" };
    t.unread += 1; if (String(r.created_at || "") > t.lastAt) t.lastAt = String(r.created_at || "");
    by.set(r.sender_id, t);
  }
  const names = new Map<string, string>();
  if (by.size) { const { data: us } = await db.from("app_users").select("id,name").in("id", [...by.keys()]); (us || []).forEach((u: any) => names.set(u.id, cleanName(u.name))); }
  const threads = [...by.values()].map((t) => ({ ...t, peerName: names.get(t.peerId) || "" })).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  let notif: any = null;
  try { notif = await notifItems(me); } catch (e) { console.warn("notifItems", String(e)); }
  return { count: rows.length, threads, ...(notif ? { notif } : {}) };
}
// v40 (badges): one explained list of unread notices for the badges (additive; count/threads above are unchanged).
// Groups: MSG (chat), SHOW (citas), OFFER (ofertas), CLOSE (cierres). System confirmations count only for 14 days.
// test = legacytest sender / home / offer / flow; non-test viewers see test notices only behind the Admin "Pruebas" filter.
const notifGroup = (k: string) => /^SHOWING|^TOUR/.test(k) ? "SHOW" : /^OFFER/.test(k) ? "OFFER" : /^CLOSING|^DEAL/.test(k) ? "CLOSE" : "MSG";
async function notifItems(me: any) {
  const since = new Date(Date.now() - 14 * 864e5).toISOString();
  const { data, error } = await db.from("messages").select("id,sender_id,listing_id,action_type,body,created_at").eq("receiver_id", me.id).is("read_at", null).order("created_at", { ascending: false }).limit(300);
  if (error) throw error;
  const rows = (data || []).filter((r: any) => r.sender_id && r.sender_id !== me.id && (!isSystemMessage(r) || String(r.created_at || "") >= since));
  const offerOf = (r: any) => { const m = /^closing:[A-Z_]+:([^:]+):/.exec(String(r.id || "")); return m ? m[1] : ""; };
  const lids = [...new Set(rows.map((r: any) => r.listing_id).filter(Boolean).map(String))];
  const oids = [...new Set(rows.map(offerOf).filter(Boolean))];
  const sids = [...new Set(rows.map((r: any) => r.sender_id).filter((x: any) => x && x !== "legacy-system").map(String))];
  const [{ data: ls }, { data: us }, { data: fl }] = await Promise.all([
    lids.length ? db.from("listings").select("id,address,city").in("id", lids) : Promise.resolve({ data: [] as any[] }),
    sids.length ? db.from("app_users").select("id,name,email").in("id", sids) : Promise.resolve({ data: [] as any[] }),
    lids.length || oids.length ? db.from("offer_doc_deadlines").select("offer_id,listing_id,agent_user_id,client_user_id").or([lids.length ? `listing_id.in.(${lids.map((x) => `"${x}"`).join(",")})` : "", oids.length ? `offer_id.in.(${oids.map((x) => `"${x}"`).join(",")})` : ""].filter(Boolean).join(",")).limit(1000) : Promise.resolve({ data: [] as any[] }),
  ]);
  const L = new Map((ls || []).map((l: any) => [String(l.id), l])), U = new Map((us || []).map((u: any) => [String(u.id), u]));
  const T = await testUserIds((fl || []).flatMap((f: any) => [f.agent_user_id, f.client_user_id]));
  const flowTest = new Map<string, boolean>(); const lisFlows = new Map<string, { t: number; r: number }>();
  (fl || []).forEach((f: any) => { const t = T.has(f.agent_user_id) || T.has(f.client_user_id); flowTest.set(String(f.offer_id), t); const c = lisFlows.get(String(f.listing_id)) || { t: 0, r: 0 }; if (t) c.t++; else c.r++; lisFlows.set(String(f.listing_id), c); });
  const testViewer = isLegacyTestEmail(me.email);
  const items = rows.map((r: any) => {
    const k = String(r.action_type || "MESSAGE").toUpperCase(), g = notifGroup(k), oid = offerOf(r), lid = r.listing_id ? String(r.listing_id) : "";
    const sender: any = U.get(String(r.sender_id)), l: any = L.get(lid), body = String(r.body || "");
    const lf = lisFlows.get(lid);
    const test = isLegacyTestEmail(sender?.email) || isTestHomeId(lid) || /legacytest|prueba/i.test(body) || isTestHomeId(oid) || flowTest.get(oid) === true || (isSystemMessage(r) && !!lf && lf.t > 0 && lf.r === 0);
    return { id: r.id, kind: k, group: g, peerId: r.sender_id === "legacy-system" ? "" : r.sender_id, peerName: r.sender_id === "legacy-system" ? "" : cleanName(sender?.name || ""), listingId: lid, place: l ? [l.address, l.city].filter(Boolean).join(", ") : "", offerId: oid, at: r.created_at, text: body.slice(0, 160), test, system: isSystemMessage(r) };
  });
  const counts: any = { MSG: 0, SHOW: 0, OFFER: 0, CLOSE: 0 }, testCounts: any = { MSG: 0, SHOW: 0, OFFER: 0, CLOSE: 0 };
  items.forEach((i: any) => { if (i.test && !testViewer) testCounts[i.group]++; else counts[i.group]++; });
  return { items: items.slice(0, 80), counts, testCounts, testViewer, since };
}
// v51: receipts. Best effort: if the columns are missing (migration not applied) nothing breaks.
let receiptsCache: { at: number; ok: boolean } | null = null;
async function receiptsReady() {
  if (receiptsCache && Date.now() - receiptsCache.at < 60000) return receiptsCache.ok;
  const { error } = await db.from("messages").select("delivered_at,seen_at").limit(1);
  receiptsCache = { at: Date.now(), ok: !error };
  return !error;
}
async function markDelivered(me: any) {
  try {
    if (!me?.id || !(await receiptsReady())) return;
    await db.from("messages").update({ delivered_at: now() }).eq("receiver_id", me.id).is("delivered_at", null).neq("sender_id", "legacy-system");
  } catch (e) { console.warn("markDelivered", String(e)); }
}
async function markSeen(me: any, peerId: string) {
  try {
    if (!me?.id || !peerId || !(await receiptsReady())) return;
    const t = now();
    await db.from("messages").update({ seen_at: t }).eq("receiver_id", me.id).eq("sender_id", peerId).is("seen_at", null);
    await db.from("messages").update({ delivered_at: t }).eq("receiver_id", me.id).eq("sender_id", peerId).is("delivered_at", null);
  } catch (e) { console.warn("markSeen", String(e)); }
}
const RECEIPTS_SINCE = "2026-11-26T18:12:00Z"; // messages older than v51 have no delivered/seen data: read_at stands in for "seen"
async function messageReceipts(me: any, b: any) {
  const peerId = String(b.peerId || "").slice(0, 80);
  if (!peerId) throw new HttpErr(400, "bad_request");
  const ready = await receiptsReady();
  const cols = ready ? "id,created_at,read_at,delivered_at,seen_at" : "id,created_at,read_at";
  const { data, error } = await db.from("messages").select(cols).eq("sender_id", me.id).eq("receiver_id", peerId).order("created_at", { ascending: false }).limit(300);
  if (error) throw new HttpErr(500, "db", error.message);
  const receipts = (data || []).map((r: any) => {
    const legacy = String(r.created_at || "") < RECEIPTS_SINCE;
    const seenAt = r.seen_at || (legacy ? r.read_at : null) || null;
    const deliveredAt = r.delivered_at || seenAt || r.read_at || null;
    return { id: r.id, deliveredAt, seenAt };
  });
  // Avatars only for people this account already has a conversation with.
  let talked = receipts.length > 0;
  if (!talked) { const { data: back } = await db.from("messages").select("id").eq("sender_id", peerId).eq("receiver_id", me.id).limit(1); talked = !!(back && back.length); }
  let peer: any = null;
  if (talked) { const { data: u } = await db.from("app_users").select("id,name,avatar_url,role,is_owner,email").eq("id", peerId).maybeSingle(); if (u) peer = { id: u.id, name: cleanName(u.name || ""), isAdmin: isAdminRow(u), avatarUrl: /^https:\/\//.test(String(u.avatar_url || "")) ? u.avatar_url : null }; }
  const { data: mine } = await db.from("app_users").select("avatar_url").eq("id", me.id).maybeSingle();
  return { ok: true, ready, receipts, peer, meAvatarUrl: /^https:\/\//.test(String(mine?.avatar_url || "")) ? mine!.avatar_url : null };
}
// v53: avatars for the conversation list. Only peers with at least one message to or from this account.
async function messagePeers(me: any, b: any) {
  const ids = [...new Set((Array.isArray(b.peerIds) ? b.peerIds : []).map((x: any) => String(x || "").slice(0, 80)).filter((x: string) => x && x !== me.id && x !== "legacy-system"))].slice(0, 100) as string[];
  if (!ids.length) return { ok: true, peers: [] };
  const [{ data: out }, { data: inc }] = await Promise.all([
    db.from("messages").select("receiver_id").eq("sender_id", me.id).in("receiver_id", ids).limit(1000),
    db.from("messages").select("sender_id").eq("receiver_id", me.id).in("sender_id", ids).limit(1000),
  ]);
  const talked = new Set<string>([...(out || []).map((r: any) => r.receiver_id), ...(inc || []).map((r: any) => r.sender_id)]);
  const { value: kv } = await getKv();
  const kvTalk = (kv.messages || []).filter((m: any) => m && ((m.fromUserId === me.id && ids.includes(m.toUserId)) || (m.toUserId === me.id && ids.includes(m.fromUserId))));
  kvTalk.forEach((m: any) => talked.add(m.fromUserId === me.id ? m.toUserId : m.fromUserId));
  const ok = ids.filter((x) => talked.has(x));
  if (!ok.length) return { ok: true, peers: [] };
  const { data: us } = await db.from("app_users").select("id,name,role,is_owner,email,avatar_url").in("id", ok);
  const peers = (us || []).map((u: any) => ({ id: u.id, name: cleanName(u.name || ""), isAdmin: isAdminRow(u), avatarUrl: !isAdminRow(u) && /^https:\/\//.test(String(u.avatar_url || "")) ? u.avatar_url : null }));
  return { ok: true, peers };
}
async function markMessagesRead(me: any, b: any, lang: string) {
  const peerId = String(b.peerId || ""), ids = Array.isArray(b.ids) ? b.ids.map((x: any) => String(x)).slice(0, 200) : [];
  if (!peerId && !ids.length && b.all !== true) throw new HttpErr(400, "bad_request", es(lang, "Indica una conversación, mensajes o all:true.", "Provide peerId, ids, or all:true."));
  await mirrorKvMessages(me);
  let q = db.from("messages").update({ read_at: now() }).eq("receiver_id", me.id).is("read_at", null);
  if (peerId) q = q.eq("sender_id", peerId); else if (ids.length) q = q.in("id", ids);
  const { error } = await q;
  if (error) throw new HttpErr(500, "db", error.message);
  if (peerId && b.seen !== false) await markSeen(me, peerId); // v51: opening the conversation = Seen
  return { ok: true, ...(await unreadSummary(me, { mirror: false })) };
}

// ---- v16: closing tools on accepted offers ----
// Closing date, inspection waiver, final contract, commission (cents), Close, Fell through.
// Commission and the final-contract id live only in public.offer_closings and are only returned to Admin and the offer's own agent.
const TERMINAL_OFFER = new Set(["CLOSED", "FELL_THROUGH", "INVALIDATED"]); // v39: INVALIDATED = tour offer without documents in 12 h
const CLOSING_NOTICE = "CLOSING_NOTICE";
let closingCache: { at: number; ok: boolean } | null = null;
async function closingReady() {
  if (closingCache && Date.now() - closingCache.at < 15000) return closingCache.ok;
  const { error } = await db.from("offer_closings").select("offer_id").limit(1);
  closingCache = { at: Date.now(), ok: !error };
  return !error;
}
function keepTerminalOffers(prev: any, next: any) {
  if (!Array.isArray(next)) return prev;
  const term = new Map((Array.isArray(prev) ? prev : []).filter((o: any) => o?.id && TERMINAL_OFFER.has(String(o.status || "").toUpperCase())).map((o: any) => [o.id, o]));
  if (!term.size) return next;
  return next.map((o: any) => { const t: any = o?.id ? term.get(o.id) : null; return t ? { ...o, status: t.status, closedAt: t.closedAt, fellThroughAt: t.fellThroughAt } : o; });
}
async function mutateKv(fn: (kv: any) => void) {
  const { value: kv } = await getKv();
  fn(kv);
  await putKv(kv);
}
async function loadOfferForClosing(offerId: string, lang: string) {
  if (!offerId) throw new HttpErr(400, "bad_offer");
  const [{ value: kv }, { data: row, error }] = await Promise.all([getKv(), db.from("offers").select("id,listing_id,user_id,status").eq("id", offerId).maybeSingle()]);
  if (error) throw new HttpErr(500, "db", error.message);
  const k = (kv.offers || []).find((o: any) => o?.id === offerId);
  if (!row && !k) {
    // v39 (8:29 PM): a showing-cart offer may live only in the step log (offer_doc_deadlines).
    const d = await flowRowOf(offerId);
    if (d) return { id: offerId, listingId: String(d.listing_id), userId: String(d.client_user_id || ""), status: "PRE_APPROVED", agentId: d.agent_user_id || null, kv, hadRow: false };
  }
  if (!row && !k) throw new HttpErr(404, "no_offer", es(lang, "No encontramos esa oferta.", "We could not find that offer."));
  const listingId = String(row?.listing_id || k?.listingId || "");
  const userId = String(row?.user_id || k?.userId || "");
  const status = String(row?.status || k?.status || "SUBMITTED").toUpperCase();
  if (!listingId || !userId) throw new HttpErr(400, "bad_offer");
  const roles = await roleMap([userId]);
  const agentId = resolvedAgentId({ userId }, roles, kv);
  return { id: offerId, listingId, userId, status, agentId, kv, hadRow: !!row };
}
// v39 (Fernando 2:52 PM): a home with no owning company and no investor belongs, for seller purposes, to Fernando's
// default company (code-level fallback; no ownership rows are written). Admin moves homes to their real seller company
// later with the existing Admin companies card (company_assign); unassigning sends a home back to this default.
const DEFAULT_SELLER_COMPANY_ID = "co41edfdb69d347b47334774"; // "The Rivas Legacy Group" (Fernando's investor company)
// v39 (6:13 PM): simulated test company for the seller Panel. Its legacytest members act as the seller of these homes
// ONLY for legacytest offers while tours are test_only. Real ownership in the DB (company_id / investor_id) is not touched,
// and they can never change a home's status (isListingSeller ignores this simulation; test-lock still applies).
const SIM_SELLER_CO = "colegacytestsim1124";
const SIM_SELLER_HOMES = ["cmvrdnndv00109d7qck1wzgww", "cmvs4542odtokypf6j27s9s8z", "cmvrdnn9g000b9d7qmsmn8ser", "cb411050abe503763be081fd3"]; // 216 Hudson, 119 Hudson, 2115 NE 19th, 9205 NE 45th
async function simSellerMembers() {
  if ((await toursMode()) === "on") return [] as any[];
  return (await approvedCompanyMembers(SIM_SELLER_CO)).filter((u: any) => !isAdminRow(u) && isLegacyTestEmail(u.email));
}
function ownerCompanyIdOf(l: any): string | null {
  if (!l) return null;
  if (l.company_id) return String(l.company_id);
  return l.investor_id ? null : DEFAULT_SELLER_COMPANY_ID;
}
// Agents do not change a home's status, except "Trato cerrado" on their own pending offer (closeOffer), which marks that home Sold.
// Every other status change is Admin, the home's seller (investor / member of the owning company), or the app
// (tour offer: Pending at 3/3 seller approvals).
async function isListingSeller(me: any, listingId: string) {
  if (!me || !listingId) return false;
  const { data: l } = await db.from("listings").select("company_id,investor_id").eq("id", listingId).maybeSingle();
  if (!l) return false;
  if (l.investor_id && String(l.investor_id) === String(me.id)) return true;
  const co = ownerCompanyIdOf(l);
  if (!co || !isInvestorRow(me)) return false;
  return (await myCompanyIds(me)).has(co);
}
async function requireStatusChanger(me: any, listingId: string, lang: string) {
  if (isAdminRow(me) || await isListingSeller(me, listingId)) return;
  throw new HttpErr(403, "status_owner_only", es(lang, "Solo el dueño de la casa (vendedor) o el administrador pueden cambiar el estado de la casa. Los agentes no pueden marcarla como vendida ni reabrirla.", "Only the home's owner (seller) or the administrator can change the home's status. Agents cannot mark it sold or reopen it."));
}
function requireOfferParty(me: any, offer: any, lang: string) {
  const admin = isAdminRow(me);
  const agent = !admin && isApprovedAgent(me, offer.kv) && !!offer.agentId && offer.agentId === me.id;
  if (!admin && !agent) throw new HttpErr(403, "forbidden", es(lang, "Solo el administrador o el agente de esta oferta pueden hacer esto.", "Only the administrator or this offer's agent can do this."));
  return { admin, agent };
}
function ymdField(v: unknown): string | null {
  if (v == null || String(v).trim() === "") return null;
  const s = String(v).trim().slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  const d = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  if (!m || !d || d.toISOString().slice(0, 10) !== s || +m[1] < 2025 || +m[1] > 2032) throw new HttpErr(400, "bad_date");
  return s;
}
function commissionField(b: any): number | null | undefined {
  const has = (k: string) => Object.prototype.hasOwnProperty.call(b, k);
  if (has("commissionCents")) { if (b.commissionCents == null || b.commissionCents === "") return null; return centsField(b.commissionCents); }
  if (has("commission")) {
    if (b.commission == null || b.commission === "") return null;
    const n = Number(b.commission);
    if (!Number.isFinite(n) || n < 0 || n > 1e9) throw new HttpErr(400, "bad_number");
    return Math.round(n * 100);
  }
  return undefined;
}
function closingOut(r: any, full: boolean) {
  const base: any = { offerId: r.offer_id, listingId: r.listing_id, closingDate: r.closing_date || null, inspectionsWaived: !!r.inspections_waived, outcome: r.outcome || "PENDING", closedAt: r.closed_at || null, fellThroughAt: r.fell_through_at || null, updatedAt: r.updated_at || null };
  if (full) { base.agentUserId = r.agent_user_id || null; base.commissionCents = r.commission_cents ?? null; base.contractDocumentId = r.contract_document_id || null; base.fellThroughReason = r.fell_through_reason || ""; base.inspectionsStarted = !!r.inspections_started_at; }
  return base;
}
async function listClosings(me: any, lang: string) {
  const sel = "*";
  if (isAdminRow(me)) {
    const { data, error } = await db.from("offer_closings").select(sel).order("updated_at", { ascending: false }).limit(1000);
    if (error) throw new HttpErr(500, "db", error.message);
    return { ok: true, closings: (data || []).map((r: any) => closingOut(r, true)) };
  }
  const { value: kv } = await getKv();
  if (isApprovedAgent(me, kv)) {
    const { data, error } = await db.from("offer_closings").select(sel).eq("agent_user_id", me.id).order("updated_at", { ascending: false }).limit(500);
    if (error) throw new HttpErr(500, "db", error.message);
    return { ok: true, closings: (data || []).map((r: any) => closingOut(r, true)) };
  }
  if (isInvestorRow(me)) {
    await requireApprovedInvestor(me, lang);
    const listings = await ownedListingRows(await myCompanyIds(me));
    const ids = listings.map((l: any) => l.id);
    if (!ids.length) return { ok: true, closings: [] };
    const byId = new Map(listings.map((l: any) => [l.id, l]));
    const { data, error } = await db.from("offer_closings").select(sel).in("listing_id", ids).neq("outcome", "FELL_THROUGH").order("updated_at", { ascending: false }).limit(500);
    if (error) throw new HttpErr(500, "db", error.message);
    // Owners see the date, the inspection waiver and the outcome. Never commission, contract, reason or agent.
    return { ok: true, closings: (data || []).map((r: any) => { const l: any = byId.get(r.listing_id) || {}; return { ...closingOut(r, false), address: l.address || "", city: l.city || "" }; }) };
  }
  // v18: the buyer on an offer sees the closing date and outcome only (never commission, contract, reason, agent).
  const { data: mine, error: be } = await db.from("offer_closings").select("offer_id,listing_id,closing_date,outcome").eq("buyer_user_id", me.id).neq("outcome", "FELL_THROUGH").order("updated_at", { ascending: false }).limit(200);
  if (be) throw new HttpErr(500, "db", be.message);
  return { ok: true, closings: (mine || []).map((r: any) => ({ offerId: r.offer_id, listingId: r.listing_id, closingDate: r.closing_date || null, outcome: r.outcome || "PENDING" })) };
}
async function ensureClosingRow(offer: any, me: any) {
  // v39 E2E fix: offers from a showing are written by the agent, so the buyer is the showing's client.
  const fr = await flowRowOf(offer.id).catch(() => null);
  const buyer = fr?.client_user_id || offer.userId;
  const row = { offer_id: offer.id, listing_id: offer.listingId, agent_user_id: offer.agentId, buyer_user_id: buyer, updated_by: me.id };
  const { error } = await db.from("offer_closings").upsert(row, { onConflict: "offer_id", ignoreDuplicates: true });
  if (error) throw new HttpErr(500, "db", error.message);
  let { data, error: e2 } = await db.from("offer_closings").select("*").eq("offer_id", offer.id).maybeSingle();
  if (e2 || !data) throw new HttpErr(500, "db", e2?.message || "closing row missing");
  if (fr?.client_user_id && data.buyer_user_id !== fr.client_user_id) { await db.from("offer_closings").update({ buyer_user_id: fr.client_user_id }).eq("offer_id", offer.id); data = { ...data, buyer_user_id: fr.client_user_id }; }
  return data;
}
function closingPatchFromBody(b: any, cur: any, lang: string, allowDate: boolean) {
  const has = (k: string) => Object.prototype.hasOwnProperty.call(b, k);
  const patch: any = {};
  if (has("closingDate")) {
    const d = ymdField(b.closingDate);
    if (d !== (cur.closing_date || null)) {
      if (!allowDate) throw new HttpErr(400, "date_locked", es(lang, "La fecha de cierre ya no se puede cambiar.", "The closing date can no longer be changed."));
      patch.closing_date = d; patch.closing_date_set_at = now();
    }
  }
  if (has("inspectionsWaived")) patch.inspections_waived = b.inspectionsWaived === true || b.inspectionsWaived === "true" || b.inspectionsWaived === 1;
  if (has("inspectionsStarted")) patch.inspections_started_at = (b.inspectionsStarted === true || b.inspectionsStarted === "true" || b.inspectionsStarted === 1) ? now() : null;
  const c = commissionField(b);
  if (c !== undefined) patch.commission_cents = c;
  if (has("contractDocumentId")) patch.contract_document_id = b.contractDocumentId ? String(b.contractDocumentId).slice(0, 80) : null;
  return patch;
}
async function listingForClosing(listingId: string) {
  const { data, error } = await db.from("listings").select("id,address,city,status,sold_at,investor_id,company_id,approx_location").eq("id", listingId).maybeSingle();
  if (error) throw new HttpErr(500, "db", error.message);
  if (!data) throw new HttpErr(404, "no_listing", "Listing not found");
  return data;
}
// v39 (Fernando 8:28/8:29 PM): ONE source of truth. For an offer that came from a showing cart (offer_doc_deadlines row),
// the closing block (Admin, seller Panel, agent) reads and writes the showing-flow step log; offer_closings is only a mirror.
// Sellers (incl. the legacytest simulated seller, only on legacytest offers) can move the process; they never see or set commission.
async function flowRowOf(offerId: string) {
  if (!(await toursReady())) return null;
  const { data } = await db.from("offer_doc_deadlines").select("*").eq("offer_id", offerId).maybeSingle();
  return data || null;
}
async function isOfferClient(d: any, userId: string) {
  if (!d || !userId) return false;
  if (d.client_user_id === userId) return true;
  return d.offer_id ? (await offerFollowerIds(d.offer_id)).includes(String(userId)) : false;
}
async function isTestFlow(d: any) {
  if (!d) return false;
  const ids = [d.agent_user_id, d.client_user_id, ...(d.offer_id ? await offerFollowerIds(d.offer_id) : [])].filter(Boolean);
  if (!ids.length) return false;
  const { data } = await db.from("app_users").select("id,email").in("id", ids);
  return (data || []).some((u: any) => isLegacyTestEmail(u.email));
}
async function closingRoleOf(me: any, offer: any, d: any) {
  if (isAdminRow(me)) return "ADMIN";
  if ((d && d.agent_user_id === me.id) || (isApprovedAgent(me, offer.kv) && offer.agentId === me.id)) return "AGENT";
  if (await isListingSeller(me, offer.listingId)) return "SELLER";
  if (d && (await isTestFlow(d)) && (await sellersFor(offer.listingId)).some((u: any) => u.id === me.id)) return "SELLER";
  return null;
}
function ctYmdOf(iso: string | null) {
  if (!iso) return null;
  try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso)); } catch (_) { return null; }
}
function chicagoHm(iso: string | null) {
  if (!iso) return null;
  try { return new Intl.DateTimeFormat("en-GB", { timeZone: "America/Chicago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso)); } catch (_) { return null; }
}
function flowClosingOut(p: any, cur: any, role: string) {
  const out: any = { offerId: p.offerId, listingId: p.listingId, flow: true, closingDate: ctYmdOf(p.closing ? p.closing.at : null) || cur?.closing_date || null,
    closingAt: p.closing ? p.closing.at : null, closingAgreed: !!p.closingAt, inspectionsWaived: !!p.inspectionWaived, inspectionsStarted: !!(p.inspectionStartedAt || p.inspectionAt || p.inspectionReportAt),
    outcome: cur?.outcome || "PENDING", closedAt: cur?.closed_at || p.dealClosedAt || null, fellThroughAt: cur?.fell_through_at || null };
  if (role === "ADMIN" || role === "AGENT") { out.commissionCents = cur?.commission_cents ?? null; out.agentUserId = cur?.agent_user_id || null; }
  return out;
}
async function saveClosingFlow(me: any, b: any, lang: string, offer: any, d: any, role: string) {
  await tourTestOrThrow(me, lang);
  await voidExpired([d]);
  const P = await pipelinesFor([d]); let p = P.get(d.offer_id);
  if (!p || p.dead || p.invalidatedAt || p.decision !== "PRE_APPROVED") throw new HttpErr(409, "not_active", es(lang, "Esta oferta no está activa o todavía no está pre-aprobada.", "This offer is not active or not pre-approved yet."));
  let cur: any = null;
  try { cur = await ensureClosingRow(offer, me); } catch (e) { console.warn("closing mirror unavailable", (e as Error).message); }
  if (cur && cur.outcome !== "PENDING") throw new HttpErr(400, "locked", es(lang, "Este trato ya fue cerrado o se cayó.", "This deal was already closed or fell through."));
  const has = (k: string) => Object.prototype.hasOwnProperty.call(b, k);
  const who = role === "AGENT" ? "AGENT" : "SELLER";
  const where = await streetFor(d.listing_id);
  const need = (ok: boolean, code: string, msg: [string, string]) => { if (!ok) throw new HttpErr(409, code, es(lang, msg[0], msg[1])); };
  const mirror: any = {};
  if (has("inspectionsWaived")) {
    const on = b.inspectionsWaived === true || b.inspectionsWaived === "true" || b.inspectionsWaived === 1;
    if (on && !p.inspectionWaived) { need(!p.inspectionDone, "done", ["La inspección ya tiene reporte.", "The inspection already has a report."]); await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "INSPECTION_WAIVE", role: who }); }
    if (!on && p.inspectionWaived) await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "INSPECTION_UNWAIVE", role: who });
    mirror.inspections_waived = on;
  }
  if (has("inspectionsStarted")) {
    const on = b.inspectionsStarted === true || b.inspectionsStarted === "true" || b.inspectionsStarted === 1;
    if (on && !p.inspectionStartedAt) { need(!p.inspectionDone, "done", ["La inspección ya tiene reporte.", "The inspection already has a report."]); await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "INSPECTION_START", role: who }); mirror.inspections_waived = false; }
    if (!on && p.inspectionStartedAt) await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "INSPECTION_STOP", role: who });
    mirror.inspections_started_at = on ? (p.inspectionStartedAt || now()) : null;
  }
  if (has("inspectionsWaived") || has("inspectionsStarted")) p = (await pipelinesFor([d])).get(d.offer_id);
  if (has("closingDate") || has("closingAt")) {
    let raw = String(b.closingAt || "").trim();
    if (!raw) { const ymd = ymdField(b.closingDate); if (ymd) raw = `${ymd}T${chicagoHm(p.closing ? p.closing.at : null) || "10:00"}`; }
    if (raw) {
      const at = futureAt(raw, lang);
      if (!p.closing || new Date(p.closing.at).getTime() !== at.getTime()) {
        need(p.closingUnlocked, "locked", [`Todavía no se puede agendar el cierre: ${p.approvalsDone ? "falta la inspección o el TRR (o marca que no habrá inspección)." : "faltan aprobaciones del vendedor (documentos y depósito)."}`, `Closing can't be scheduled yet: ${p.approvalsDone ? "the inspection or the TRR is pending (or mark that there will be no inspection)." : "seller approvals (documents and deposit) are pending."}`]);
        need(!p.closingAt || Date.now() < new Date(p.closingAt).getTime(), "past", ["El cierre ya pasó.", "The closing already happened."]);
        const reasonCode = p.closing ? (CLOSING_REASONS[String(b.reasonCode || "").toUpperCase()] ? String(b.reasonCode).toUpperCase() : "OTHER") : "";
        const reasonText = p.closing ? (String(b.reasonText || "").trim().slice(0, 500) || es(lang, "Cambio desde el panel de cierre", "Changed from the closing panel")) : "";
        await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "CLOSING_PROPOSE", when: at.toISOString(), role: who, reasonCode, reasonText, via: "closing_panel" });
        await tellAll(d, ["📅 Fecha de cierre propuesta", "📅 Closing date proposed"], [`${where}: ${whenText("es", at)}. Abre la app para aprobar o proponer otra.`, `${where}: ${whenText("en", at)}. Open the app to approve or propose another.`], "close-prop", { sellers: true, except: me.id });
      }
      mirror.closing_date = ctYmdOf(at.toISOString()); mirror.closing_date_set_at = now();
    }
  }
  if (role === "ADMIN" || role === "AGENT") { const c = commissionField(b); if (c !== undefined) mirror.commission_cents = c; }
  if (cur && Object.keys(mirror).length) {
    const { data } = await db.from("offer_closings").update({ ...mirror, agent_user_id: offer.agentId || d.agent_user_id, updated_at: now(), updated_by: me.id }).eq("offer_id", offer.id).eq("outcome", "PENDING").select("*").maybeSingle();
    if (data) cur = data;
  }
  const after = (await pipelinesFor([d])).get(d.offer_id);
  return { ok: true, closing: flowClosingOut(after, cur, role), pipeline: { checklist: after.checklist, closing: after.closing, closingAt: after.closingAt, inspectionWaived: after.inspectionWaived } };
}
async function saveClosing(me: any, b: any, lang: string) {
  const offer = await loadOfferForClosing(String(b.offerId || ""), lang);
  const flowRow = await flowRowOf(offer.id);
  if (flowRow) {
    const role = await closingRoleOf(me, offer, flowRow);
    if (!role) throw new HttpErr(403, "forbidden", es(lang, "Solo el administrador, el vendedor o el agente de esta oferta pueden hacer esto.", "Only the administrator, the seller or this offer's agent can do this."));
    return await saveClosingFlow(me, b, lang, offer, flowRow, role);
  }
  requireOfferParty(me, offer, lang);
  if (offer.status !== "ACCEPTED" && offer.status !== "CLOSED") throw new HttpErr(400, "not_accepted", es(lang, "Las herramientas de cierre solo están disponibles en ofertas aceptadas.", "Closing tools are only available on accepted offers."));
  let cur = await ensureClosingRow(offer, me);
  if (cur.outcome === "FELL_THROUGH") throw new HttpErr(400, "locked", es(lang, "Este trato se cayó.", "This deal fell through."));
  const patch = closingPatchFromBody(b, cur, lang, cur.outcome === "PENDING");
  const dateChanged = "closing_date" in patch && patch.closing_date;
  if (Object.keys(patch).length) {
    const { data, error } = await db.from("offer_closings").update({ ...patch, agent_user_id: offer.agentId, updated_at: now(), updated_by: me.id }).eq("offer_id", offer.id).neq("outcome", "FELL_THROUGH").select("*").maybeSingle();
    if (error) throw new HttpErr(500, "db", error.message);
    if (!data) throw new HttpErr(400, "locked");
    cur = data;
  }
  if (dateChanged) {
    const listing = await listingForClosing(offer.listingId);
    background(notifyClosing("DATE", me, offer, listing, cur));
  }
  return { ok: true, closing: closingOut(cur, true) };
}
// deal-close:begin
// "Trato cerrado" records the calendar date of the closing. An empty value means today in America/Chicago.
// A date that already passed is allowed: this is not the scheduler (futureAt / tourStartFrom), which only
// accepts a time at least 15 minutes ahead and then waits for client + agent + seller to each approve it.
const CLOSE_DEAL_ROLES = new Set(["ADMIN", "SELLER", "AGENT"]);
function canCloseDealRole(role: string) {
  return CLOSE_DEAL_ROLES.has(String(role || "").toUpperCase());
}
function closingDateForClose(raw: unknown, now?: Date, lang?: string): string {
  const s = String(raw == null ? "" : raw).trim();
  if (!s) return chicagoDayOf(now || new Date());
  const ymd = s.slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  const d = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  if (!m || !d || d.toISOString().slice(0, 10) !== ymd || +m[1] < 2025 || +m[1] > 2032) throw new HttpErr(400, "bad_date", es(lang || "en", "Elige una fecha de cierre válida.", "Pick a valid closing date."));
  return ymd;
}
// deal-close:end
async function closeOffer(me: any, b: any, lang: string) {
  const offer = await loadOfferForClosing(String(b.offerId || ""), lang);
  const flowRow = await flowRowOf(offer.id);
  const testFlow = await isTestFlow(flowRow);
  let fp: any = null;
  if (flowRow) {
    const role = await closingRoleOf(me, offer, flowRow);
    // Admin, this offer's agent, or the seller. A client/buyer is none of those.
    if (!canCloseDealRole(role || "")) throw new HttpErr(403, "status_owner_only", es(lang, "Solo el administrador, el agente de esta oferta o el dueño (vendedor) pueden cerrar el trato. El cliente no puede marcarlo como cerrado.", "Only the administrator, this offer's agent or the owner (seller) can close the deal. The client cannot mark it closed."));
    if (role === "SELLER") await tourTestOrThrow(me, lang);
    fp = (await pipelinesFor([flowRow])).get(flowRow.offer_id);
    if (!fp || fp.dead || fp.invalidatedAt || fp.decision !== "PRE_APPROVED") throw new HttpErr(409, "not_active", es(lang, "Esta oferta no está activa.", "This offer is not active."));
    if (!fp.approvalsDone) throw new HttpErr(409, "locked", es(lang, "Primero aprueba los documentos y el depósito de $1,000.", "Approve the documents and the $1,000 deposit first."));
    if (["CLOSED", "FELL_THROUGH"].includes(offer.status)) throw new HttpErr(400, "already_closed", es(lang, "Este trato ya fue cerrado o se cayó.", "This deal was already closed or fell through."));
    // The closing-date confirmation (client proposes, then client + agent + seller each approve) is not required.
    offer.status = "ACCEPTED"; // the showing-flow pre-approval is the acceptance for closing purposes
  } else {
    const admin = isAdminRow(me);
    const seller = !admin && await isListingSeller(me, offer.listingId);
    const agent = !admin && !seller && isApprovedAgent(me, offer.kv) && !!offer.agentId && offer.agentId === me.id;
    if (!canCloseDealRole(admin ? "ADMIN" : seller ? "SELLER" : agent ? "AGENT" : "")) throw new HttpErr(403, "status_owner_only", es(lang, "Solo el administrador, el agente de esta oferta o el dueño (vendedor) pueden cerrar el trato. El cliente no puede marcarlo como cerrado.", "Only the administrator, this offer's agent or the owner (seller) can close the deal. The client cannot mark it closed."));
  }
  if (offer.status !== "ACCEPTED") throw new HttpErr(400, offer.status === "CLOSED" ? "already_closed" : "not_accepted", es(lang, "Esta oferta no está aceptada o ya fue cerrada.", "This offer is not accepted, or it was already closed."));
  let cur = await ensureClosingRow(offer, me);
  if (cur.outcome !== "PENDING") throw new HttpErr(400, "already_closed", es(lang, "Este trato ya fue cerrado o se cayó.", "This deal was already closed or fell through."));
  const bodyForPatch = { ...b };
  delete bodyForPatch.closingDate; // the close date is resolved below, including past dates; the scheduler is not used
  const patch = closingPatchFromBody(bodyForPatch, cur, lang, true);
  const explicit = Object.prototype.hasOwnProperty.call(b, "closingDate") && String(b.closingDate ?? "").trim() !== "";
  const fallback = explicit ? b.closingDate : ((fp && fp.closing && ctYmdOf(fp.closing.at)) || cur.closing_date || "");
  const date = closingDateForClose(fallback, new Date(), lang);
  const ts = now();
  // Claim the close first so a double click cannot run it twice.
  const { data: claimed, error: claimErr } = await db.from("offer_closings").update({ ...patch, closing_date: date, agent_user_id: offer.agentId, outcome: "CLOSED", closed_at: ts, updated_at: ts, updated_by: me.id }).eq("offer_id", offer.id).eq("outcome", "PENDING").select("*").maybeSingle();
  if (claimErr) throw new HttpErr(500, "db", claimErr.message);
  if (!claimed) throw new HttpErr(400, "already_closed", es(lang, "Este trato ya fue cerrado o se cayó.", "This deal was already closed or fell through."));
  const listing = await listingForClosing(offer.listingId);
  const locked = (testFlow && !isTestHomeId(offer.listingId)) || (await testLockedListings([offer.listingId])).has(offer.listingId); // legacytest offers never move a real home (fake legacytest homes do move)
  const wasSold = ["SOLD", "CLOSED"].includes(String(listing.status || "").toUpperCase()) || locked;
  if (locked && !["SOLD", "CLOSED"].includes(String(listing.status || "").toUpperCase())) await logTestStatusBlocked(offer.listingId, String(listing.status || ""), "SOLD", "offer_close", me);
  try {
    if (!wasSold) {
      // Status and sold_at only. Day-counter columns are never written (the database trigger handles them).
      const { error } = await db.from("listings").update({ status: "SOLD", sold_at: ts, updated_at: ts }).eq("id", offer.listingId);
      if (error) throw new HttpErr(500, "db", error.message);
    }
    await setOfferTableStatus(offer, "CLOSED", ts);
    await mutateKv(kv => {
      kv.offers = (kv.offers || []).map((o: any) => o?.id === offer.id ? { ...o, status: "CLOSED", closedAt: ts, updatedAt: ts } : o);
      if (!wasSold) {
        kv.listings = (kv.listings || []).map((l: any) => l?.id === offer.listingId ? { ...l, status: "SOLD", soldAt: ts, updatedAt: ts } : l);
        kv.removedSoldIds = (kv.removedSoldIds || []).filter((id: string) => id !== offer.listingId);
      }
    });
  } catch (e) {
    await db.from("offer_closings").update({ outcome: "PENDING", closed_at: null, updated_at: now() }).eq("offer_id", offer.id).eq("outcome", "CLOSED");
    throw e;
  }
  if (flowRow) await logEvent("OFFER_STEP", offer.id, me.id, { step: "DEAL_CLOSED", closingDate: date, simulated: locked });
  background(sweepToursForListing(offer.listingId)); // v39 (9:58 PM): buyer's showings cancel, others drop the home
  background(notifyClosing("CLOSED", me, offer, listing, claimed, true, testFlow || locked));
  return { ok: true, closing: closingOut(claimed, true), offer: { id: offer.id, status: "CLOSED", closedAt: ts }, listing: { id: offer.listingId, status: wasSold ? listing.status : "SOLD", soldAt: wasSold ? listing.sold_at : ts } };
}
async function fellThroughOffer(me: any, b: any, lang: string) {
  const offer = await loadOfferForClosing(String(b.offerId || ""), lang);
  const flowRow = await flowRowOf(offer.id);
  const testFlow = await isTestFlow(flowRow);
  let thisHeld = true; // v39 E2E fix: a showing-flow offer only holds the home once docs + deposit are approved
  if (flowRow) {
    const role = await closingRoleOf(me, offer, flowRow);
    if (role !== "ADMIN" && role !== "SELLER") throw new HttpErr(403, "status_owner_only", es(lang, "Solo el dueño de la casa (vendedor) o el administrador pueden marcar el trato como caído.", "Only the home's owner (seller) or the administrator can mark the deal as fell through."));
    if (!isAdminRow(me)) await tourTestOrThrow(me, lang);
    const fp = (await pipelinesFor([flowRow])).get(flowRow.offer_id);
    if (!fp || fp.dead || fp.decision !== "PRE_APPROVED") throw new HttpErr(409, "not_active", es(lang, "Esta oferta no está activa.", "This offer is not active."));
    thisHeld = !!fp.approvalsDone;
    if (["CLOSED", "FELL_THROUGH"].includes(offer.status)) throw new HttpErr(400, "already_closed", es(lang, "Este trato ya fue cerrado o se cayó.", "This deal was already closed or fell through."));
    offer.status = "ACCEPTED";
  } else await requireStatusChanger(me, offer.listingId, lang); // reopens the home (Pending -> Available): Admin or seller only
  if (offer.status !== "ACCEPTED") throw new HttpErr(400, "not_accepted", es(lang, "Solo una oferta aceptada puede marcarse como caída.", "Only an accepted offer can be marked as fell through."));
  const cur = await ensureClosingRow(offer, me);
  if (cur.outcome !== "PENDING") throw new HttpErr(400, "already_closed", es(lang, "Este trato ya fue cerrado o se cayó.", "This deal was already closed or fell through."));
  const reason = clip(b.reason, 500).trim();
  const ts = now();
  const { data: claimed, error: claimErr } = await db.from("offer_closings").update({ outcome: "FELL_THROUGH", fell_through_at: ts, fell_through_reason: reason || null, agent_user_id: offer.agentId, updated_at: ts, updated_by: me.id }).eq("offer_id", offer.id).eq("outcome", "PENDING").select("*").maybeSingle();
  if (claimErr) throw new HttpErr(500, "db", claimErr.message);
  if (!claimed) throw new HttpErr(400, "already_closed", es(lang, "Este trato ya fue cerrado o se cayó.", "This deal was already closed or fell through."));
  const listing = await listingForClosing(offer.listingId);
  let listingStatus = String(listing.status || "");
  let reopened = false;
  let lockedF = false;
  try {
    // Back to AVAILABLE right away, unless another accepted offer still holds the home or it is not under contract.
    const others: any[] = (await offersFor([offer.listingId], offer.kv)).filter((o: any) => o.id !== offer.id && String(o.status || "").toUpperCase() === "ACCEPTED");
    // v39 E2E fix: another live showing-flow offer with docs + deposit approved also holds the home (its kv status stays SUBMITTED).
    if (await toursReady()) {
      const { data: fr } = await db.from("offer_doc_deadlines").select("*").eq("listing_id", offer.listingId).neq("offer_id", offer.id);
      if (fr && fr.length) { const P = await pipelinesFor(fr); for (const r of fr) { const q = P.get(r.offer_id); if (q && !q.dead && q.approvalsDone) others.push({ id: r.offer_id }); } }
    }
    if (!thisHeld) others.push({ id: "_not_holding" });
    lockedF = (testFlow && !isTestHomeId(offer.listingId)) || (await testLockedListings([offer.listingId])).has(offer.listingId);
    if (lockedF && PENDING_STATUSES.has(listingStatus.toUpperCase()) && !others.length) await logTestStatusBlocked(offer.listingId, listingStatus, "AVAILABLE", "offer_fell_through", me);
    else if (PENDING_STATUSES.has(listingStatus.toUpperCase()) && !others.length) {
      const { error } = await db.from("listings").update({ status: "AVAILABLE", updated_at: ts }).eq("id", offer.listingId);
      if (error) throw new HttpErr(500, "db", error.message);
      listingStatus = "AVAILABLE"; reopened = true;
    }
    await setOfferTableStatus(offer, "FELL_THROUGH", ts);
    await mutateKv(kv => {
      kv.offers = (kv.offers || []).map((o: any) => o?.id === offer.id ? { ...o, status: "FELL_THROUGH", fellThroughAt: ts, updatedAt: ts } : o);
      if (reopened) kv.listings = (kv.listings || []).map((l: any) => l?.id === offer.listingId ? { ...l, status: "AVAILABLE", soldAt: null, updatedAt: ts } : l);
    });
  } catch (e) {
    await db.from("offer_closings").update({ outcome: "PENDING", fell_through_at: null, fell_through_reason: null, updated_at: now() }).eq("offer_id", offer.id).eq("outcome", "FELL_THROUGH");
    throw e;
  }
  background(notifyClosing("FELL", me, offer, listing, { ...claimed, _notHolding: !thisHeld && !reopened && !PENDING_STATUSES.has(listingStatus.toUpperCase()) }, reopened, testFlow || lockedF));
  return { ok: true, closing: closingOut(claimed, true), offer: { id: offer.id, status: "FELL_THROUGH", fellThroughAt: ts }, listing: { id: offer.listingId, status: listingStatus, reopened } };
}

// ---- v20: Pending-home progress tracker ----
// Five steps, all derived from real data: offer accepted, EM receipt uploaded, inspections (or waived), closing date set, sold.
// Output is checkmarks only. Parties (Admin, the offer's agent, the buyer on the offer, the home's investor) also get their offer id and the closing date.
// Any other approved agent gets the checkmarks for each Pending home and nothing else (no offer, buyer, documents, commission).
const PROGRESS_HOME = new Set(["PENDING", "PENDING_NO_EM", "PENDING_EM"]);
async function progressReady() {
  const { error } = await db.from("offer_closings").select("offer_id,inspections_started_at").limit(1);
  return !error;
}
async function dealProgress(me: any, lang: string) {
  const { value: kv } = await getKv();
  const admin = isAdminRow(me);
  const agent = !admin && isApprovedAgent(me, kv);
  const investor = !admin && !agent && isInvestorRow(me);
  if (investor) await requireApprovedInvestor(me, lang);
  const myCos = investor ? await myCompanyIds(me) : new Set<string>();
  const ready = await progressReady();
  // Candidate offers: accepted or closed, from the table and the shared state.
  const cand = new Map<string, any>();
  for (const o of kv.offers || []) {
    const st = String(o?.status || "").toUpperCase();
    if (o?.id && o.listingId && (st === "ACCEPTED" || st === "CLOSED")) cand.set(o.id, { id: o.id, listingId: o.listingId, userId: o.userId, status: st, kv: o });
  }
  const { data: orows, error: oe } = await db.from("offers").select("id,listing_id,user_id,status,updated_at").in("status", ["ACCEPTED", "CLOSED"]).limit(2000);
  if (oe) throw new HttpErr(500, "db", oe.message);
  (orows || []).forEach((r: any) => { const k = (kv.offers || []).find((x: any) => x?.id === r.id); cand.set(r.id, { id: r.id, listingId: r.listing_id, userId: r.user_id, status: String(r.status).toUpperCase(), kv: k || null, updatedAt: r.updated_at }); });
  // A kv-only candidate may have been moved on in the table (rejected, fell through): trust the table when it has the row.
  const kvOnly = [...cand.values()].filter(c => !(orows || []).some((r: any) => r.id === c.id)).map(c => c.id);
  if (kvOnly.length) {
    const { data: other } = await db.from("offers").select("id,status").in("id", kvOnly);
    (other || []).forEach((r: any) => { if (!["ACCEPTED", "CLOSED"].includes(String(r.status).toUpperCase())) cand.delete(r.id); });
  }
  const { data: lrows, error: le } = await db.from("listings").select("id,status,investor_id,company_id,inspection_at,sold_at").limit(2000);
  if (le) throw new HttpErr(500, "db", le.message);
  const listings = new Map<string, any>((lrows || []).map((l: any) => [l.id, l]));
  const ids = [...cand.keys()];
  const closings = new Map<string, any>();
  if (ids.length) {
    const { data } = await db.from("offer_closings").select("*").in("offer_id", ids);
    (data || []).forEach((r: any) => closings.set(r.offer_id, r));
  }
  const pendingIds = [...listings.values()].filter((l: any) => PROGRESS_HOME.has(String(l.status || "").toUpperCase())).map((l: any) => l.id);
  const docIds = [...new Set([...pendingIds, ...[...cand.values()].map(c => c.listingId)])];
  const docs: any[] = [];
  if (docIds.length) {
    const { data } = await db.from("documents").select("id,user_id,listing_id,category").in("listing_id", docIds).in("category", ["EM_RECEIPT", "INSPECTION_REPORT"]);
    (data || []).forEach((d: any) => docs.push(d));
  }
  const { data: adminRows } = await db.from("app_users").select("id,email,role").or("role.eq.ADMIN," + ADMIN_EMAILS.map(e => `email.eq.${e}`).join(","));
  const adminIds = new Set((adminRows || []).map((a: any) => a.id));
  const roles = await roleMap([...cand.values()].map(c => c.userId));
  // One offer per home: the live accepted one, else the closed one.
  const byListing = new Map<string, any>();
  for (const c of cand.values()) {
    const cl = closings.get(c.id);
    if (cl?.outcome === "FELL_THROUGH") continue;
    const rank = c.status === "CLOSED" ? 2 : 1;
    const prev = byListing.get(c.listingId);
    if (!prev || rank > prev.rank || (rank === prev.rank && String(c.updatedAt || "") > String(prev.c.updatedAt || ""))) byListing.set(c.listingId, { c, rank });
  }
  const stepsFor = (listing: any, c: any | null) => {
    const cl = c ? closings.get(c.id) : null;
    const agentId = c ? resolvedAgentId({ userId: c.userId }, roles, kv) : null;
    const okUp = (uid: string) => !!c && (uid === c.userId || uid === agentId || adminIds.has(uid));
    
    const em = !!c && (docs.some(d => d.listing_id === listing.id && d.category === "EM_RECEIPT" && okUp(d.user_id))
      || (kv.documents || []).some((d: any) => d?.docType === "EM_RECEIPT" && d.offerId === c.id && (d.hasFile || d.dataUrl) && okUp(d.userId)));
    const waived = !!cl?.inspections_waived;
    const kvo = c?.kv;
    const insp = !waived && !!c && (!!cl?.inspections_started_at || (kvo?.inspectionStatus === "SCHEDULED" && !!kvo?.inspectionAt) || !!listing.inspection_at
      || docs.some(d => d.listing_id === listing.id && d.category === "INSPECTION_REPORT" && okUp(d.user_id))
      || (kv.documents || []).some((d: any) => d?.docType === "INSPECTION_REPORT" && d.offerId === c.id && (d.hasFile || d.dataUrl) && okUp(d.userId)));
    const sold = !!c && (c.status === "CLOSED" || cl?.outcome === "CLOSED");
    return { accepted: !!c, em, inspections: { waived, started: insp }, closing: { done: !!cl?.closing_date }, sold, closingDate: cl?.closing_date || null };
  };
  const out: any[] = [];
  const seen = new Set<string>();
  for (const [lid, { c }] of byListing) {
    const l = listings.get(lid); if (!l) continue;
    const lst = String(l.status || "").toUpperCase();
    const live = PROGRESS_HOME.has(lst), isSold = c.status === "CLOSED";
    if (!live && !isSold) continue;
    const agentId = resolvedAgentId({ userId: c.userId }, roles, kv);
    const cl = closings.get(c.id);
    const party = admin || (agent && (agentId === me.id || cl?.agent_user_id === me.id)) || (investor && ownsCompanyRow(myCos, l)) || (!admin && !agent && !investor && c.userId === me.id);
    const steps = stepsFor(l, c);
    if (party) { out.push({ listingId: lid, offerId: c.id, listingStatus: l.status, steps }); seen.add(lid); }
    else if (agent && live) { out.push({ listingId: lid, listingStatus: l.status, steps: { ...steps, closingDate: null } }); seen.add(lid); }
  }
  // Approved agents also see every other Pending home (checkmarks only).
  if (agent || admin) {
    for (const id of pendingIds) if (!seen.has(id)) { const l = listings.get(id); out.push({ listingId: id, listingStatus: l.status, steps: { ...stepsFor(l, null), closingDate: null } }); }
  }
  return { ok: true, ready, progress: out };
}
async function setOfferTableStatus(offer: any, status: string, ts: string) {
  if (offer.hadRow) {
    const { error } = await db.from("offers").update({ status, updated_at: ts }).eq("id", offer.id);
    if (error) throw new HttpErr(500, "db", error.message);
  } else {
    const { error } = await db.from("offers").upsert({ id: offer.id, listing_id: offer.listingId, user_id: offer.userId, status, updated_at: ts }, { onConflict: "id" });
    if (error) throw new HttpErr(500, "db", error.message);
  }
}
function closingText(kind: string, lang: string, place: string, closing: any, reopened = true) {
  const date = closing?.closing_date ? new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", { timeZone: "UTC", dateStyle: "long" }).format(new Date(closing.closing_date + "T12:00:00Z")) : "";
  if (kind === "DATE") return es(lang, `Fecha de cierre: ${date}. Propiedad: ${place}.`, `Closing date: ${date}. Property: ${place}.`);
  if (kind === "CLOSED") return es(lang, `Trato cerrado${date ? " el " + date : ""}: ${place} ahora está Vendida (3 días).`, `Deal closed${date ? " on " + date : ""}: ${place} is now Sold (3-Day).`);
  if (closing?._notHolding) return es(lang, `El trato se cayó: ${place}. La casa sigue Disponible.`, `Deal fell through: ${place}. The home is still Available.`);
  return reopened ? es(lang, `El trato se cayó: ${place} vuelve a estar Disponible.`, `Deal fell through: ${place} is Available again.`) : es(lang, `El trato se cayó: ${place}. La casa sigue bajo contrato por otra oferta.`, `Deal fell through: ${place}. The home stays under contract on another offer.`);
}
function closingMail(kind: string, lang: string, place: string) {
  // Generic on purpose: no price, name, commission, reason, or date. The details are inside the app.
  const title = kind === "DATE" ? es(lang, "Fecha de cierre actualizada", "Closing date updated") : kind === "CLOSED" ? es(lang, "Trato cerrado", "Deal closed") : es(lang, "El trato se cayó", "Deal fell through");
  const line = kind === "DATE" ? es(lang, `Se registró o cambió la fecha de cierre de ${place}.`, `A closing date was set or changed for ${place}.`) : kind === "CLOSED" ? es(lang, `${place} se marcó como cerrada.`, `${place} was marked closed.`) : es(lang, `Un trato de ${place} se cayó.`, `A deal on ${place} fell through.`);
  const open = es(lang, "Abre la app para ver los detalles.", "Open the app to see the details.");
  const text = `Legacy - Owner Finance\nBrokerage By: KLC Real Estate, LLC\n\n${title}\n\n${line}\n${open}\n${APP_URL}`;
  const html = `<div lang="${lang}" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokerage By: KLC Real Estate, LLC</p><h3>${htmlEscape(title)}</h3><p>${htmlEscape(line)}</p><p>${htmlEscape(open)}</p><p><a href="${APP_URL}" style="background:#0b1f3a;color:#f8d57e;padding:10px 18px;border-radius:8px;text-decoration:none">${htmlEscape(es(lang, "Abrir Legacy - Owner Finance", "Open Legacy - Owner Finance"))}</a></p></div>`;
  return { subject: `${title}: ${place} | Legacy - Owner Finance`, text, html };
}
// v36: close + later-document notices to the approved owning investor (listings.investor_id or the closed-deal snapshot).
// Street-and-city only: no house number, seller contact, commission, or lockbox. Email/push to real investors stay off
// unless app_private_config.investor_close_notice_email is explicitly "on". Default (and missing) is test_only:
// only fer.okc94+legacytest-* addresses are emailed or pushed. Deep link: {app}/#dashboard&deal={listingId}.
const NOTICE_DOC_THROTTLE_MS = 15 * 60e3;
const PREVIEW_APP_URL = "https://legacy-investor-preview.vercel.app";
function isLegacyTestEmail(email: unknown) {
  return /\+legacytest/i.test(String(email || ""));
}
async function investorNoticeEmailMode(): Promise<"off" | "test_only" | "on"> {
  const c = await cfg();
  const v = String(c.investor_close_notice_email || "test_only").trim().toLowerCase();
  if (v === "on" || v === "1" || v === "all") return "on";
  if (v === "off" || v === "0" || v === "false") return "off";
  return "test_only";
}
async function investorOutboundAllowed(email: unknown): Promise<boolean> {
  const mode = await investorNoticeEmailMode();
  if (mode === "off") return false;
  if (mode === "test_only") return isLegacyTestEmail(email);
  return !!String(email || "").trim();
}
async function investorNoticeAppUrl(): Promise<string> {
  const c = await cfg();
  const custom = String(c.investor_notice_app_url || "").trim().replace(/\/$/, "");
  if (/^https:\/\//i.test(custom)) return custom;
  return (await investorNoticeEmailMode()) === "test_only" ? PREVIEW_APP_URL : APP_URL;
}
function dealDeepLink(appUrl: string, listingId: string) {
  return `${appUrl.replace(/\/$/, "")}/#dashboard&deal=${encodeURIComponent(listingId)}`;
}
function noticePlace(listing: any) {
  const street = streetOnly((listing && listing.approx_location && listing.approx_location.streetOnly) || (listing && listing.address) || "");
  const city = String((listing && listing.city) || "").trim();
  return [street, city].filter(Boolean).join(", ") || "—";
}
function investorClosedMail(lang: string, place: string, url: string) {
  const title = es(lang, "Trato cerrado", "Deal closed");
  const line = es(lang, `${place} se marcó como cerrada. El registro de este trato y sus documentos quedan en Mis cierres.`, `${place} was marked closed. The record of this deal and its documents are in My closed deals.`);
  const open = es(lang, "Abre Mis cierres para ver el registro y los documentos.", "Open My closed deals to see the record and the documents.");
  const btn = es(lang, "Abrir Mis cierres", "Open My closed deals");
  const text = `Legacy - Owner Finance\nBrokerage By: KLC Real Estate, LLC\n\n${title}\n\n${line}\n${open}\n${url}`;
  const html = `<div lang="${lang}" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokerage By: KLC Real Estate, LLC</p><h3>${htmlEscape(title)}</h3><p>${htmlEscape(line)}</p><p>${htmlEscape(open)}</p><p><a href="${htmlEscape(url)}" style="background:#0b1f3a;color:#f8d57e;padding:10px 18px;border-radius:8px;text-decoration:none">${htmlEscape(btn)}</a></p></div>`;
  return { subject: `${title}: ${place} | Legacy - Owner Finance`, text, html, title, line };
}
function investorDocumentMail(lang: string, place: string, url: string) {
  const title = es(lang, "Documento listo", "Document ready");
  const line = es(lang, `Se agregó un documento a ${place}. Ábrelo en Mis cierres.`, `A document was added for ${place}. Open it in My closed deals.`);
  const open = es(lang, "Abre Mis cierres para ver el documento.", "Open My closed deals to see the document.");
  const btn = es(lang, "Abrir Mis cierres", "Open My closed deals");
  const text = `Legacy - Owner Finance\nBrokerage By: KLC Real Estate, LLC\n\n${title}\n\n${line}\n${open}\n${url}`;
  const html = `<div lang="${lang}" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokerage By: KLC Real Estate, LLC</p><h3>${htmlEscape(title)}</h3><p>${htmlEscape(line)}</p><p>${htmlEscape(open)}</p><p><a href="${htmlEscape(url)}" style="background:#0b1f3a;color:#f8d57e;padding:10px 18px;border-radius:8px;text-decoration:none">${htmlEscape(btn)}</a></p></div>`;
  return { subject: `${title}: ${place} | Legacy - Owner Finance`, text, html, title, line };
}
async function loadListingForInvestorNotice(listingId: string) {
  const { data } = await db.from("listings").select("id,address,city,status,investor_id,company_id,approx_location").eq("id", listingId).maybeSingle();
  if (data) return { ...data, archived: false };
  const { data: snap } = await db.from("investor_closed_deals").select("listing_id,investor_id,company_id,address,city,status").eq("listing_id", listingId).maybeSingle();
  if (!snap) return null;
  return { id: snap.listing_id, address: snap.address, city: snap.city, status: snap.status || "SOLD", investor_id: snap.investor_id, company_id: snap.company_id || null, approx_location: null, archived: true };
}
async function listingIsClosedDeal(listing: any) {
  const st = String(listing && listing.status || "").toUpperCase();
  if (st === "SOLD" || st === "CLOSED" || listing && listing.archived) return true;
  if (!listing || !listing.id) return false;
  const { data } = await db.from("offer_closings").select("offer_id").eq("listing_id", listing.id).eq("outcome", "CLOSED").limit(1);
  return !!(data && data.length);
}
async function notifyInvestorDealNotice(kind: "CLOSED" | "DOCUMENT", b: { listingId: string; documentId?: string | null; offerId?: string | null; actorId?: string; listing?: any; closing?: any }) {
  try {
    const listingId = String(b.listingId || "");
    if (!listingId) return;
    let listing = b.listing || await loadListingForInvestorNotice(listingId);
    if (!listing) return;
    if (!("company_id" in listing)) listing = { ...listing, company_id: ((await loadListingForInvestorNotice(listingId)) || {}).company_id || null };
    // v37: every approved member of the owning company, each in their own language.
    const members = await approvedCompanyMembers(listing.company_id);
    if (!members.length) return;
    if (kind === "DOCUMENT" && !(await listingIsClosedDeal(listing))) return;
    for (const inv of members) {
      if (kind === "DOCUMENT" && b.actorId && String(b.actorId) === inv.id) continue;
      await sendInvestorDealNotice(kind, b, listing, listingId, inv);
    }
  } catch (e) { console.error("investor deal notice failed", (e as Error).message); }
}
async function sendInvestorDealNotice(kind: "CLOSED" | "DOCUMENT", b: { documentId?: string | null; offerId?: string | null }, listing: any, listingId: string, inv: any) {
  try {
    const investorId = String(inv.id);
    const dedupe = kind === "CLOSED"
      ? `CLOSED:${listingId}:${investorId}`
      : `DOCUMENT:${listingId}:${investorId}:${String(b.documentId || "")}`;
    if (kind === "DOCUMENT") {
      const since = new Date(Date.now() - NOTICE_DOC_THROTTLE_MS).toISOString();
      const { data: recent } = await db.from("investor_deal_notices").select("id").eq("listing_id", listingId).eq("investor_id", investorId).eq("kind", "CLOSED").gte("created_at", since).limit(1);
      if (recent && recent.length) return;
    }
    const id = "idn" + crypto.randomUUID().replace(/-/g, "").slice(0, 24);
    const { error: insErr } = await db.from("investor_deal_notices").insert({
      id, kind, listing_id: listingId, investor_id: investorId,
      document_id: b.documentId ? String(b.documentId) : null,
      offer_id: b.offerId ? String(b.offerId) : null,
      dedupe_key: dedupe, status: "pending",
    });
    if (insErr) {
      if (insErr.code !== "23505") console.error("investor notice insert failed", insErr.code);
      return;
    }
    const allowed = await investorOutboundAllowed(inv.email);
    if (!allowed) {
      await db.from("investor_deal_notices").update({ status: "skipped_flag" }).eq("id", id);
      return;
    }
    const lang = inv.preferred_lang === "en" ? "en" : "es";
    const place = noticePlace(listing);
    const url = dealDeepLink(await investorNoticeAppUrl(), listingId);
    const mail = kind === "CLOSED" ? investorClosedMail(lang, place, url) : investorDocumentMail(lang, place, url);
    const patch: any = {};
    if (await emailOn()) {
      try {
        await sendMail(String(inv.email).trim(), mail.subject, mail.html, mail.text);
        patch.status = "sent";
        patch.sent_at = now();
      } catch (e) {
        patch.status = "failed";
        patch.last_error = "email: " + String((e as Error).message || "send_failed").slice(0, 200);
      }
    } else {
      patch.status = "skipped_email_off";
    }
    try {
      await pushToUser(investorId, { title: mail.title, body: mail.line, url, tag: kind === "CLOSED" ? "deal-closed-" + listingId : "deal-doc-" + listingId, lang, place: await streetFor(listingId) }, { anyMode: true });
    } catch (e) {
      const prev = patch.last_error ? patch.last_error + " | " : "";
      patch.last_error = prev + "push: " + String((e as Error).message || "push_failed").slice(0, 120);
    }
    if (!patch.status) patch.status = "skipped";
    await db.from("investor_deal_notices").update(patch).eq("id", id);
  } catch (e) { console.error("investor deal notice failed", (e as Error).message); }
}

// In-app notice to Admin(s), the owning investor and (when Admin acts) the offer's agent; one email to the owner. Never includes commission, names or the reason.
async function notifyClosing(kind: "DATE" | "CLOSED" | "FELL", me: any, offer: any, listing: any, closing: any, reopened = true, test = false) {
  try {
    // v39 (8:28 PM): legacytest offers notify only Admin and legacytest accounts; no owner email, no investor notice.
    const street = streetOnly((listing.approx_location && listing.approx_location.streetOnly) || listing.address);
    const place = [street, String(listing.city || "").trim()].filter(Boolean).join(", ") || "—";
    const ids = new Set<string>();
    const { data: admins } = await db.from("app_users").select("id,email,role,preferred_lang");
    const adminRows = (admins || []).filter((u: any) => isAdminRow(u));
    adminRows.forEach((u: any) => { if (u.id !== me.id) ids.add(u.id); });
    // v37: every approved member of the owning company gets the in-app notice.
    try { (await approvedCompanyMembers(listing.company_id)).forEach((u: any) => { if (u.id !== me.id) ids.add(u.id); }); }
    catch (_) { /* company tables optional */ }
    if (isAdminRow(me) && offer.agentId && offer.agentId !== me.id) ids.add(offer.agentId);
    // v39 E2E fix: offers from a showing also tell their agent and their client when the deal closes or falls through.
    if (kind !== "DATE") { const fr = await flowRowOf(offer.id).catch(() => null); [fr?.agent_user_id, fr?.client_user_id].forEach((u: any) => { if (u && u !== me.id) ids.add(u); }); }
    let rec = ids.size ? ((await db.from("app_users").select("id,preferred_lang,email,role").in("id", [...ids])).data || []) : [];
    if (test) rec = rec.filter((u: any) => isAdminRow(u) || isLegacyTestEmail(u.email));
    const ts = now();
    const msgs = rec.map((u: any) => { const lang = u.preferred_lang === "en" ? "en" : "es"; return { id: `closing:${kind}:${offer.id}:${u.id}:${Date.now()}`, sender_id: me.id, receiver_id: u.id, listing_id: offer.listingId, action_type: CLOSING_NOTICE, body: closingText(kind, lang, place, closing, reopened), created_at: ts }; });
    if (msgs.length) {
      const { error } = await db.from("messages").insert(msgs);
      if (error) console.error("closing notice insert failed", error.code);
      else await mutateKv(kv => { kv.messages = [...(kv.messages || []), ...msgs.map((m: any) => ({ id: m.id, fromUserId: m.sender_id, toUserId: m.receiver_id, listingId: m.listing_id, kind: CLOSING_NOTICE, body: m.body, createdAt: m.created_at }))]; });
    }
    if (!test && await emailOn()) {
      const c = await cfg();
      const to = String(c.closing_notify_to || OWNER_NOTIFY_DEFAULT).trim();
      if (to && String(me.email || "").trim().toLowerCase() !== to.toLowerCase()) {
        const owner = await rowByEmail(to.toLowerCase());
        const lang = owner?.preferred_lang === "en" ? "en" : "es";
        const mail = closingMail(kind, lang, place);
        await sendMail(to, mail.subject, mail.html, mail.text);
      }
    }
    if (kind === "CLOSED" && !test) background(notifyInvestorDealNotice("CLOSED", { listingId: offer.listingId, offerId: offer.id, actorId: me.id, listing, closing }));
  } catch (e) { console.error("closing notice failed", (e as Error).message); }
}

// ---- v17: account deletion requests (store readiness) ----
// v58: a self-service request deletes the account immediately (see requestAccountDeletion) and emails the owner an FYI.
let deletionCache: { at: number; ok: boolean } | null = null;
async function deletionReady() {
  if (deletionCache && Date.now() - deletionCache.at < 15000) return deletionCache.ok;
  const { error } = await db.from("account_deletion_requests").select("id").limit(1);
  deletionCache = { at: Date.now(), ok: !error };
  return !error;
}
function deletionMail(lang: string, u: any, reason: string) {
  const title = es(lang, "Un usuario eliminó su cuenta", "A user deleted their account");
  const rows: [string, string][] = [[es(lang, "Rol", "Role"), String(u.role || "—")], [es(lang, "Nombre", "Name"), cleanName(u.name) || "—"], [es(lang, "Correo", "Email"), String(u.email || "—").slice(0, 160)]];
  if (reason) rows.push([es(lang, "Motivo", "Reason"), reason.slice(0, 300)]);
  const how = es(lang, "La cuenta y sus datos personales ya se eliminaron desde la app (autoservicio). No tienes que hacer nada; las casas y los tratos cerrados de su compañía se conservan.", "The account and its personal data were already deleted from the app (self-service). Nothing to do; company homes and closed deals are kept.");
  const text = `Legacy - Owner Finance\nBrokerage By: KLC Real Estate, LLC\n\n${title}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${how}`;
  const html = `<div lang="${lang}" style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokerage By: KLC Real Estate, LLC</p><h3>${htmlEscape(title)}</h3><table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#555">${htmlEscape(k)}</td><td style="padding:4px 0"><b>${htmlEscape(v)}</b></td></tr>`).join("")}</table><p>${htmlEscape(how)}</p></div>`;
  return { subject: `${title}: ${cleanName(u.name) || String(u.email || "")} | Legacy - Owner Finance`, text, html };
}
async function requestAccountDeletion(me: any, b: any, lang: string) {
  if (isAdminRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Las cuentas de administrador no se pueden eliminar desde la app.", "Administrator accounts cannot be deleted from the app."));
  if (!checkPw(me, String(b.password || ""))) throw new HttpErr(400, "bad_current", es(lang, "La contraseña es incorrecta", "Password is incorrect"));
  const reason = clip(b.reason, 300).trim();
  // v58: delete now (no email / phone step).
  const selfId = String(me.id);
  const { data: row } = await db.from("app_users").select("id,email,role,name,agent_profile").eq("id", selfId).maybeSingle();
  const { value: kv0 } = await getKv();
  const ku = (kv0.users || []).find((u: any) => u?.id === selfId) || null;
  const selfEmail = String(row?.email || ku?.email || me.email || "").trim().toLowerCase();
  if (PROTECTED_ADMIN_EMAILS.has(selfEmail)) throw new HttpErr(403, "forbidden", es(lang, "Las cuentas de administrador no se pueden eliminar desde la app.", "Administrator accounts cannot be deleted from the app."));
  const apIds = new Set<string>((kv0.agentProfiles || []).filter((x: any) => x?.userId === selfId).map((x: any) => String(x.id)));
  if (row?.agent_profile?.id) apIds.add(String(row.agent_profile.id));
  if (ku?.agentProfile?.id) apIds.add(String(ku.agentProfile.id));
  const defAp = defaultAgentProfileId(kv0);
  if (apIds.has(defAp)) throw new HttpErr(403, "default_agent", es(lang, "Esta cuenta es el agente predeterminado y no se puede eliminar desde la app. Escríbenos a admin@legacyownerfinance.net.", "This account is the default agent and cannot be deleted from the app. Email admin@legacyownerfinance.net."));
  const id = uid(), ts = now();
  const testAcct = isLegacyTestEmail(selfEmail);
  await db.from("account_deletion_requests").update({ status: "DONE", handled_at: ts, handled_by: selfId, decision_note: "superseded_by_self_delete" }).eq("user_id", selfId).eq("status", "REQUESTED");
  const { error } = await db.from("account_deletion_requests").insert({ id, user_id: selfId, email: selfEmail, name: null, role: me.role, reason: reason || null, requested_at: ts, status: "DONE", kind: "SELF", handled_at: ts, handled_by: selfId, decision_note: "self_service_immediate" });
  if (error) throw new HttpErr(500, "db", error.message);
  const result = await purgeUserAccount(selfId, row, ku, kv0, apIds, defAp, selfId, { role: row?.role || ku?.role || me.role, email: selfEmail });
  if (testAcct) return { ok: true, deleted: true, removed: result.removed };
  background((async () => {
    const c = await cfg();
    const to = String(c.deletion_notify_to || OWNER_NOTIFY_DEFAULT).trim();
    if (!(await emailOn()) || !to) { await db.from("account_deletion_requests").update({ notify_error: "email_off" }).eq("id", id); return; }
    const owner = await rowByEmail(to.toLowerCase());
    const mail = deletionMail(owner?.preferred_lang === "en" ? "en" : "es", me, reason);
    try { await sendMail(to, mail.subject, mail.html, mail.text); await db.from("account_deletion_requests").update({ notified_at: now() }).eq("id", id); }
    catch (e) { await db.from("account_deletion_requests").update({ notify_error: String((e as Error).message || "send_failed").slice(0, 300) }).eq("id", id); }
  })());
  return { ok: true, deleted: true, requestedAt: ts };
}
async function listDeletionRequests(me: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden");
  const { data, error } = await db.from("account_deletion_requests").select("id,user_id,email,name,role,reason,status,requested_at,notified_at").order("requested_at", { ascending: false }).limit(200);
  if (error) throw new HttpErr(500, "db", error.message);
  return { ok: true, requests: data || [] };
}

// ---- v26: deletes (Admin offers + accounts, own read notifications) ----
// Deleted ids are kept as tombstones in the shared state (deletedIds). Every save drops tombstoned items,
// and items owned by a deleted account, so an open screen with an old copy cannot bring them back.
const TOMB_ARRAYS = ["users", "agentProfiles", "buyerProfiles", "offers", "messages", "favorites", "propertyViews", "showings", "documents", "propertyRequests"];
const TOMB_MAX = 5000;
const DEFAULT_AGENT_PROFILE_ID = "cmvrdnn1400059d7qvhmjlsxm";
const PROTECTED_ADMIN_EMAILS = new Set([MAIN_ADMIN_EMAIL]);
// Default-agent fallback when an agent account is deleted. This is the licensed
// profile (D2D-385TSN), not the main admin account.
function tombSet(kv: any) { return new Set<string>((Array.isArray(kv?.deletedIds) ? kv.deletedIds : []).map((x: unknown) => String(x))); }
function defaultAgentProfileId(kv: any) {
  const da = kv?.defaultAgent || {};
  const byCode = da.inviteCode ? (kv.agentProfiles || []).find((x: any) => x?.inviteCode === da.inviteCode) : null;
  return String((byCode && byCode.id) || da.agentProfileId || DEFAULT_AGENT_PROFILE_ID);
}
function applyTombstones(v: any) {
  const t = tombSet(v);
  if (!t.size || !v) return v;
  const hit = (x: any) => !!x && ((x.id && t.has(String(x.id))) || OWN_KEYS.some((k) => x[k] && t.has(String(x[k]))));
  for (const k of TOMB_ARRAYS) if (Array.isArray(v[k])) v[k] = v[k].filter((x: any) => !hit(x));
  const defAp = defaultAgentProfileId(v);
  const fixBp = (bp: any) => (bp && bp.agentId && t.has(String(bp.agentId)) ? { ...bp, agentId: defAp, assignedAutomatically: true } : bp);
  if (Array.isArray(v.buyerProfiles)) v.buyerProfiles = v.buyerProfiles.map(fixBp);
  if (Array.isArray(v.users)) v.users = v.users.map((u: any) => (u && u.buyerProfile && u.buyerProfile.agentId && t.has(String(u.buyerProfile.agentId)) ? { ...u, buyerProfile: fixBp(u.buyerProfile) } : u));
  if (Array.isArray(v.documents)) v.documents = v.documents.map((d: any) => (d && d.offerId && t.has(String(d.offerId)) ? { ...d, offerId: null } : d));
  return v;
}
function addTombstones(kv: any, ids: unknown[]) {
  const cur = Array.isArray(kv.deletedIds) ? kv.deletedIds.map(String) : [];
  const set = new Set<string>(cur);
  ids.forEach((x) => { if (x) set.add(String(x)); });
  kv.deletedIds = [...set].slice(-TOMB_MAX);
}
async function delWhere(table: string, col: string, vals: string[] | string) {
  const list = ([] as string[]).concat(vals).filter(Boolean);
  if (!list.length) return 0;
  const { error, count } = await db.from(table).delete({ count: "exact" }).in(col, list);
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return 0; // table not there yet
    throw new HttpErr(500, "db", `${table}: ${error.message}`);
  }
  return count || 0;
}
async function idsWhere(table: string, sel: string, col: string, val: string) {
  const { data, error } = await db.from(table).select(sel).eq(col, val).limit(5000);
  if (error) return [] as any[];
  return (data || []) as any[];
}

async function adminDeleteOffer(me: any, b: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden");
  const id = String(b.offerId || "").trim();
  if (!id) throw new HttpErr(400, "bad_offer");
  const { value: kv } = await getKv();
  const kvOffer = (kv.offers || []).find((o: any) => o?.id === id) || null;
  const { data: row } = await db.from("offers").select("id,listing_id").eq("id", id).maybeSingle();
  if (!kvOffer && !row) throw new HttpErr(404, "no_offer", es(lang, "Esa oferta ya no existe.", "That offer no longer exists."));
  // The listing's status is not touched: only the offer record and what hangs off it go away.
  const closings = await delWhere("offer_closings", "offer_id", id);
  const offers = await delWhere("offers", "id", id);
  let unlinked = 0;
  await mutateKv((k) => {
    k.offers = (k.offers || []).filter((o: any) => o?.id !== id);
    k.documents = (k.documents || []).map((d: any) => (d && d.offerId === id ? (unlinked++, { ...d, offerId: null }) : d));
    addTombstones(k, [id]);
  });
  return { ok: true, offerId: id, removed: { sharedState: !!kvOffer, offersTable: offers, closings }, documentsUnlinked: unlinked };
}



function isOwnerAdmin(r: any) {
  if (!r || !isAdminRow(r)) return false;
  if (r.is_owner === true) return true;
  return false;
}
async function ownerAdminRows() {
  const { data, error } = await db.from("app_users").select("id,email,role,name,preferred_lang,is_owner");
  if (error) throw new HttpErr(500, "db", error.message);
  const flagged = (data || []).filter((u: any) => isOwnerAdmin(u));
  if (flagged.length) return flagged;
  // Fallback only if the flag has not been seeded yet.
  return (data || []).filter((u: any) => isAdminRow(u) && PROTECTED_ADMIN_EMAILS.has(String(u.email || "").trim().toLowerCase()));
}

async function adminInvestorDeleteMode(): Promise<"off" | "test_only" | "on"> {
  const c = await cfg();
  const v = String(c.admin_investor_delete || "on").trim().toLowerCase();
  if (v === "off" || v === "0" || v === "false") return "off";
  if (v === "test_only" || v === "test") return "test_only";
  return "on";
}

function confirmInvestorDelete(b: any, email: string) {
  const want = String(email || "").trim().toLowerCase();
  const typed = String(b.confirmEmail || b.confirmText || "").trim();
  if (!typed) return false;
  if (typed.toUpperCase() === "DELETE") return true;
  return typed.toLowerCase() === want;
}

async function listInvestorDeleteRequests(me: any) {
  const { data, error } = await db.from("account_deletion_requests")
    .select("id,user_id,email,name,role,reason,status,kind,requested_by,requested_at,handled_at,handled_by,decided_at,decision_note")
    .in("kind", ["ADMIN_INVESTOR", "ADMIN_INVESTOR_DIRECT"])
    .order("requested_at", { ascending: false })
    .limit(200);
  if (error) throw new HttpErr(500, "db", error.message);
  const rows = data || [];
  const ids = [...new Set(rows.flatMap((r: any) => [r.user_id, r.requested_by, r.handled_by]).filter(Boolean))];
  const { data: users } = ids.length ? await db.from("app_users").select("id,name,email,role").in("id", ids) : { data: [] as any[] };
  const U = new Map((users || []).map((u: any) => [u.id, u]));
  const owner = isOwnerAdmin(me);
  const out = rows.map((r: any) => {
    const req = r.requested_by ? U.get(r.requested_by) : null;
    const tgt = U.get(r.user_id);
    return {
      id: r.id,
      status: r.status,
      kind: r.kind,
      requestedAt: r.requested_at,
      decidedAt: r.decided_at || r.handled_at || null,
      decisionNote: r.decision_note || null,
      target: { id: r.user_id, name: (tgt && tgt.name) || r.name || "", email: (tgt && tgt.email) || r.email || "" },
      requestedBy: req ? { id: req.id, name: req.name || "", email: req.email || "" } : (r.requested_by ? { id: r.requested_by } : null),
    };
  });
  if (owner) return out;
  return out.filter((r: any) => r.requestedBy && r.requestedBy.id === me.id);
}

async function auditInvestorDelete(row: {
  id?: string; user_id: string; email: string; name: string; role: string;
  reason: string; status: string; kind: string; requested_by: string;
  requested_at?: string; handled_at?: string | null; handled_by?: string | null;
  decided_at?: string | null; decision_note?: string | null;
}) {
  const ts = now();
  const rec: any = {
    id: row.id || ("adr" + crypto.randomUUID().replace(/-/g, "").slice(0, 24)),
    user_id: row.user_id,
    email: row.email,
    name: row.name || "",
    role: row.role || "INVESTOR",
    reason: row.reason,
    status: row.status,
    kind: row.kind,
    requested_by: row.requested_by,
    requested_at: row.requested_at || ts,
    handled_at: row.handled_at ?? null,
    handled_by: row.handled_by ?? null,
    decided_at: row.decided_at ?? null,
    decision_note: row.decision_note ?? null,
  };
  const { error } = await db.from("account_deletion_requests").insert(rec);
  if (error) throw new HttpErr(500, "db", error.message);
  return rec;
}

async function notifyOwnerInvestorDeleteRequest(req: any, target: any, requester: any) {
  const test = isLegacyTestEmail(target?.email) || isLegacyTestEmail(requester?.email);
  const owners = await ownerAdminRows();
  const who = `${target?.name || ""} <${target?.email || ""}>`.trim();
  const by = requester?.name || requester?.email || "";
  for (const o of owners) {
    if (test !== isLegacyTestEmail(o.email)) continue; // test requests never reach the real owner
    const lang = o.preferred_lang === "en" ? "en" : "es";
    background(pushToUser(o.id, {
      title: es(lang, "Solicitud para eliminar un inversionista", "Investor account deletion request"),
      body: es(lang, `${by} pide eliminar la cuenta ${who}. Revisa y aprueba o rechaza en Administración.`.slice(0, 300), `${by} asked to delete the account ${who}. Review and approve or reject it in Admin.`.slice(0, 300)),
      url: "/#admin&investdel=1",
      tag: "invdel-" + req.id,
      lang,
    }));
  }
}

// v43/v46: remove the investor's login and memberships, but keep company history.
// Never deletes companies, listings, investor_sheets, investor_closed_deals, or client documents.
async function performInvestorSafeDelete(me: any, row: any, lang: string) {
  const id = String(row.id);
  const email = String(row.email || "").trim().toLowerCase();
  const { data: memOf } = await db.from("company_members").select("company_id").eq("user_id", id);
  const companies = [...new Set((memOf || []).map((m: any) => String(m.company_id)))];
  const rePointed: string[] = [];
  for (const cid of companies) {
    const p = await syncCompanyPrimary(cid, id);
    if (p) rePointed.push(cid);
  }

  const { data: leftSheets } = await db.from("investor_sheets").select("id,company_id").eq("investor_id", id);
  const { data: leftDeals } = await db.from("investor_closed_deals").select("listing_id,company_id").eq("investor_id", id);
  if ((leftSheets || []).length || (leftDeals || []).length) {
    throw new HttpErr(400, "last_member", es(lang, "Este inversionista es el único miembro de una compañía con hojas o tratos cerrados. Agrega otro miembro primero para que el historial se quede con la compañía.", "This investor is the only member of a company with sheets or closed deals. Add another member first so the history stays with the company."));
  }

  await db.from("listings").update({ investor_id: null }).eq("investor_id", id);

  // Unlink, do not delete, client documents.
  const { count: docsUnlinked } = await db.from("documents").update({ user_id: null }, { count: "exact" }).eq("user_id", id);

  const removed: Record<string, number> = {};
  removed.company_members = await delWhere("company_members", "user_id", id);
  removed.push_subscriptions = await delWhere("push_subscriptions", "user_id", id);
  removed.native_push_tokens = await delWhere("native_push_tokens", "user_id", id);
  removed.notification_prefs = await delWhere("notification_prefs", "user_id", id);
  removed.push_outbox = await delWhere("push_outbox", "user_id", id);
  removed.push_daily_summaries = await delWhere("push_daily_summaries", "user_id", id);
  removed.contract_alert_pushes = await delWhere("contract_alert_pushes", "user_id", id);
  removed.contract_alerts = await delWhere("contract_alerts", "user_id", id);
  removed.status_digests = await delWhere("status_digests", "user_id", id);
  removed.account_notices = await delWhere("account_notices", "user_id", id);
  if (email) removed.email_verifications = await delWhere("email_verifications", "email", email);

  const { error } = await db.from("app_users").delete().eq("id", id);
  if (error) throw new HttpErr(500, "db", error.message);

  await mutateKv((k) => {
    addTombstones(k, [id]);
    applyTombstones(k);
  });

  return {
    ok: true as const,
    userId: id,
    role: "INVESTOR" as const,
    kept: ["companies", "listings", "investor_sheets", "investor_closed_deals", "documents"],
    removed: { ...removed, accountRow: 1, documentsUnlinked: docsUnlinked || 0 },
    rePointedCompanies: rePointed,
    companies,
  };
}

async function loadInvestorTarget(me: any, userId: unknown, lang: string) {
  const id = String(userId || "").trim();
  if (!id) throw new HttpErr(400, "bad_user");
  if (id === me.id) throw new HttpErr(400, "self_delete", es(lang, "No puedes eliminar tu propia cuenta.", "You cannot delete your own account."));
  const { data: row } = await db.from("app_users").select("id,email,role,name,is_owner").eq("id", id).maybeSingle();
  if (!row) throw new HttpErr(404, "no_user", es(lang, "Esa cuenta ya no existe.", "That account no longer exists."));
  const email = String(row.email || "").trim().toLowerCase();
  if (email && email === String(me.email || "").trim().toLowerCase()) throw new HttpErr(400, "self_delete", es(lang, "No puedes eliminar tu propia cuenta.", "You cannot delete your own account."));
  if (PROTECTED_ADMIN_EMAILS.has(email) || isAdminRow(row) || row.role === "ADMIN" || row.is_owner) {
    throw new HttpErr(403, "protected", es(lang, "No se puede eliminar una cuenta de administrador desde Inversionistas.", "An administrator account cannot be deleted from Investors."));
  }
  if (!isInvestorRow(row) && row.role !== "INVESTOR") {
    throw new HttpErr(400, "not_investor", es(lang, "Esa cuenta no es de un inversionista.", "That account is not an investor."));
  }
  return row;
}

async function gateInvestorDelete(me: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo administración.", "Admins only."));
  const mode = await adminInvestorDeleteMode();
  if (mode === "off") throw new HttpErr(403, "disabled", es(lang, "La eliminación de inversionistas está desactivada.", "Investor account deletion is turned off."));
  return mode;
}

// v46: owner-admin deletes immediately after confirmation; any other admin opens a pending request.
async function adminDeleteInvestor(me: any, b: any, lang: string) {
  const mode = await gateInvestorDelete(me, lang);
  const row = await loadInvestorTarget(me, b.userId, lang);
  const email = String(row.email || "").trim().toLowerCase();
  if (mode === "test_only" && !/^fer\.okc94\+legacytest-/i.test(email)) {
    throw new HttpErr(403, "test_only", es(lang, "En prueba, solo se pueden eliminar cuentas fer.okc94+legacytest-*.", "In test mode only fer.okc94+legacytest-* accounts can be deleted."));
  }

  if (isOwnerAdmin(me)) {
    if (!confirmInvestorDelete(b, email)) {
      throw new HttpErr(400, "confirm_required", es(lang, "Escribe el correo de la cuenta o DELETE para confirmar.", "Type the account email or DELETE to confirm."));
    }
    const result = await performInvestorSafeDelete(me, row, lang);
    const reason = `admin_investor_delete actor=${me.email || me.id} kind=ADMIN_INVESTOR_DIRECT companies=${result.companies.join(",") || "none"} rePointed=${result.rePointedCompanies.join(",") || "none"}`;
    await auditInvestorDelete({
      user_id: row.id, email: row.email || email, name: row.name || "", role: row.role || "INVESTOR",
      reason, status: "DONE", kind: "ADMIN_INVESTOR_DIRECT", requested_by: me.id,
      handled_at: now(), handled_by: me.id, decided_at: now(),
    });
    await db.from("account_deletion_requests").update({ status: "DONE", handled_at: now(), handled_by: me.id, decided_at: now(), decision_note: "superseded_by_owner_direct" }).eq("user_id", row.id).eq("status", "REQUESTED").eq("kind", "ADMIN_INVESTOR");
    const { companies: _c, ...rest } = result;
    return { ...rest, pending: false, immediate: true };
  }

  const { data: open } = await db.from("account_deletion_requests").select("id,status,requested_at,requested_by").eq("user_id", row.id).eq("status", "REQUESTED").eq("kind", "ADMIN_INVESTOR").maybeSingle();
  if (open) {
    return { ok: true, pending: true, requestId: open.id, userId: row.id, alreadyPending: true };
  }
  const rec = await auditInvestorDelete({
    user_id: row.id, email: row.email || email, name: row.name || "", role: row.role || "INVESTOR",
    reason: `admin_investor_delete_request actor=${me.email || me.id}`,
    status: "REQUESTED", kind: "ADMIN_INVESTOR", requested_by: me.id,
  });
  background(notifyOwnerInvestorDeleteRequest(rec, row, me));
  return { ok: true, pending: true, requestId: rec.id, userId: row.id, alreadyPending: false };
}

async function loadPendingInvestorRequest(requestId: unknown, lang: string) {
  const id = String(requestId || "").trim();
  if (!id) throw new HttpErr(400, "bad_request");
  const { data, error } = await db.from("account_deletion_requests").select("*").eq("id", id).maybeSingle();
  if (error) throw new HttpErr(500, "db", error.message);
  if (!data || data.kind !== "ADMIN_INVESTOR") throw new HttpErr(404, "no_request", es(lang, "No encontramos esa solicitud.", "We could not find that request."));
  if (data.status !== "REQUESTED") throw new HttpErr(409, "not_pending", es(lang, "Esa solicitud ya fue resuelta.", "That request has already been decided."));
  return data;
}

async function adminInvestorDeleteApprove(me: any, b: any, lang: string) {
  if (!isAdminRow(me) || !isOwnerAdmin(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo el administrador principal puede aprobar esta eliminación.", "Only the owner admin can approve this deletion."));
  await gateInvestorDelete(me, lang);
  const req = await loadPendingInvestorRequest(b.requestId, lang);
  const row = await loadInvestorTarget(me, req.user_id, lang);
  const email = String(row.email || "").trim().toLowerCase();
  if (!confirmInvestorDelete(b, email)) {
    throw new HttpErr(400, "confirm_required", es(lang, "Escribe el correo de la cuenta o DELETE para confirmar.", "Type the account email or DELETE to confirm."));
  }
  const result = await performInvestorSafeDelete(me, row, lang);
  const ts = now();
  const reason = `${req.reason || ""} approved_by=${me.email || me.id} companies=${result.companies.join(",") || "none"} rePointed=${result.rePointedCompanies.join(",") || "none"}`;
  const { error } = await db.from("account_deletion_requests").update({
    status: "DONE", handled_at: ts, handled_by: me.id, decided_at: ts, reason, decision_note: "approved",
  }).eq("id", req.id).eq("status", "REQUESTED");
  if (error) throw new HttpErr(500, "db", error.message);
  const { companies: _c, ...rest } = result;
  return { ...rest, pending: false, approved: true, requestId: req.id };
}

async function adminInvestorDeleteReject(me: any, b: any, lang: string) {
  if (!isAdminRow(me) || !isOwnerAdmin(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo el administrador principal puede rechazar esta eliminación.", "Only the owner admin can reject this deletion."));
  const req = await loadPendingInvestorRequest(b.requestId, lang);
  const ts = now();
  const note = String(b.note || "").trim().slice(0, 500) || "rejected";
  const { error } = await db.from("account_deletion_requests").update({
    status: "REJECTED", handled_at: ts, handled_by: me.id, decided_at: ts, decision_note: note,
  }).eq("id", req.id).eq("status", "REQUESTED");
  if (error) throw new HttpErr(500, "db", error.message);
  return { ok: true, pending: false, rejected: true, requestId: req.id, userId: req.user_id };
}

async function adminInvestorDeleteRequestsAction(me: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo administración.", "Admins only."));
  return { ok: true, isOwner: isOwnerAdmin(me), requests: await listInvestorDeleteRequests(me) };
}

async function adminDeleteUser(me: any, b: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden");
  const id = String(b.userId || "").trim();
  if (!id) throw new HttpErr(400, "bad_user");
  if (id === me.id) throw new HttpErr(400, "self_delete", es(lang, "No puedes eliminar tu propia cuenta.", "You cannot delete your own account."));
  const { data: row } = await db.from("app_users").select("id,email,role,name,agent_profile").eq("id", id).maybeSingle();
  const { value: kv0 } = await getKv();
  const ku = (kv0.users || []).find((u: any) => u?.id === id) || null;
  if (!row && !ku) throw new HttpErr(404, "no_user", es(lang, "Esa cuenta ya no existe.", "That account no longer exists."));
  const email = String(row?.email || ku?.email || "").trim().toLowerCase();
  if (email && email === String(me.email || "").trim().toLowerCase()) throw new HttpErr(400, "self_delete", es(lang, "No puedes eliminar tu propia cuenta.", "You cannot delete your own account."));
  if (PROTECTED_ADMIN_EMAILS.has(email)) throw new HttpErr(403, "protected", es(lang, "La cuenta principal de administrador no se puede eliminar.", "The main administrator account cannot be deleted."));
  const target = { role: row?.role || ku?.role, email };
  if (isAdminRow(target) && String(b.confirmAdmin || "").trim().toLowerCase() !== email) {
    throw new HttpErr(400, "confirm_admin", es(lang, "Para eliminar un administrador, escribe su correo para confirmar.", "To delete an administrator, type their email to confirm."));
  }
  const apIds = new Set<string>((kv0.agentProfiles || []).filter((a: any) => a?.userId === id).map((a: any) => String(a.id)));
  if (row?.agent_profile?.id) apIds.add(String(row.agent_profile.id));
  if (ku?.agentProfile?.id) apIds.add(String(ku.agentProfile.id));
  const defAp = defaultAgentProfileId(kv0);
  if (apIds.has(defAp)) throw new HttpErr(403, "default_agent", es(lang, "Esta cuenta es el agente predeterminado para clientes sin agente; no se puede eliminar.", "This account is the default agent for clients without an agent; it cannot be deleted."));
  return await purgeUserAccount(id, row, ku, kv0, apIds, defAp, me.id, target);
}
// v58: the actual purge (shared by admin_user_delete and self-service account_delete_request).
async function purgeUserAccount(id: string, row: any, ku: any, kv0: any, apIds: Set<string>, defAp: string, handledBy: string, target: any) {
  const email = String(target?.email || "").trim().toLowerCase();
  const removed: Record<string, number> = {};
  // Showings and what hangs off them.
  const shIds = (await idsWhere("showings", "id", "user_id", id)).map((r: any) => r.id);
  removed.showing_feedback = (await delWhere("showing_feedback", "showing_id", shIds)) + (await delWhere("showing_feedback", "agent_user_id", id));
  removed.showing_visits = (await delWhere("showing_visits", "showing_id", shIds)) + (await delWhere("showing_visits", "agent_user_id", id));
  removed.showings = await delWhere("showings", "id", shIds);
  // Offers made by this account (and their closing rows). A deal where this account was only the agent keeps its closing row.
  const ofIds = (await idsWhere("offers", "id", "user_id", id)).map((r: any) => r.id);
  const kvOfIds = (kv0.offers || []).filter((o: any) => o?.userId === id).map((o: any) => String(o.id));
  const allOf = [...new Set([...ofIds, ...kvOfIds])];
  removed.offer_closings = (await delWhere("offer_closings", "offer_id", allOf)) + (await delWhere("offer_closings", "buyer_user_id", id));
  await db.from("offer_closings").update({ agent_user_id: null }).eq("agent_user_id", id);
  removed.offers = await delWhere("offers", "id", ofIds);
  // Personal data.
  removed.favorites = await delWhere("favorites", "user_id", id);
  removed.property_views = await delWhere("property_views", "user_id", id);
  removed.messages = (await delWhere("messages", "sender_id", id)) + (await delWhere("messages", "receiver_id", id));
  removed.message_email_notices = (await delWhere("message_email_notices", "recipient_id", id)) + (await delWhere("message_email_notices", "sender_id", id));
  removed.message_email_throttle = await delWhere("message_email_throttle", "recipient_id", id);
  removed.push_subscriptions = await delWhere("push_subscriptions", "user_id", id);
  removed.native_push_tokens = await delWhere("native_push_tokens", "user_id", id);
  removed.notification_prefs = await delWhere("notification_prefs", "user_id", id);
  removed.push_outbox = await delWhere("push_outbox", "user_id", id);
  removed.push_daily_summaries = await delWhere("push_daily_summaries", "user_id", id);
  removed.contract_alert_pushes = await delWhere("contract_alert_pushes", "user_id", id);
  removed.contract_alert_emails = await delWhere("contract_alert_emails", "user_id", id);
  removed.contract_alerts = await delWhere("contract_alerts", "user_id", id);
  removed.status_digests = await delWhere("status_digests", "user_id", id);
  removed.account_notices = await delWhere("account_notices", "user_id", id);
  if (email) removed.email_verifications = await delWhere("email_verifications", "email", email);
  // Documents: stored files first, then the rows.
  const docs = await idsWhere("documents", "id,storage_bucket,storage_path", "user_id", id);
  const byBucket = new Map<string, string[]>();
  docs.forEach((d: any) => { if (d.storage_path) { const k = d.storage_bucket || DOC_BUCKET; byBucket.set(k, [...(byBucket.get(k) || []), d.storage_path]); } });
  let files = 0;
  for (const [bucket, paths] of byBucket) { const { data } = await db.storage.from(bucket).remove(paths); files += (data || []).length; }
  removed.document_files = files;
  removed.documents = await delWhere("documents", "user_id", id);
  // Clients of a deleted agent go back to the default agent.
  let reassigned = 0;
  for (const apId of apIds) {
    const { data: cl } = await db.from("app_users").select("id,buyer_profile").eq("buyer_profile->>agentId", apId);
    for (const c of cl || []) { await db.from("app_users").update({ buyer_profile: { ...(c as any).buyer_profile, agentId: defAp, assignedAutomatically: true } }).eq("id", (c as any).id); reassigned++; }
  }
  await db.from("account_deletion_requests").update({ status: "DONE", handled_at: now(), handled_by: handledBy }).eq("user_id", id).eq("status", "REQUESTED");
  // v37: before the row goes, point the company's homes / sheets / closed deals at another member so they stay with the company.
  try {
    const { data: memOf } = await db.from("company_members").select("company_id").eq("user_id", id);
    for (const m of memOf || []) await syncCompanyPrimary(String(m.company_id), id);
  } catch (e) { console.error("company primary handoff failed", (e as Error).message); }
  // The account row (investor profile and sheets cascade; listings keep the home with no investor).
  if (row) { const { error } = await db.from("app_users").delete().eq("id", id); if (error) throw new HttpErr(500, "db", error.message); }
  // Shared state.
  let kvRemoved = 0;
  await mutateKv((k) => {
    const before = TOMB_ARRAYS.reduce((n, a) => n + (Array.isArray(k[a]) ? k[a].length : 0), 0);
    const gone: string[] = [id, ...apIds, ...allOf];
    (k.buyerProfiles || []).forEach((x: any) => { if (x?.userId === id) gone.push(String(x.id)); });
    OWNED_ARRAYS.forEach((a) => (k[a] || []).forEach((x: any) => { if (x?.id && ownedBy(x, new Set([id]))) gone.push(String(x.id)); }));
    addTombstones(k, gone);
    applyTombstones(k);
    (k.buyerProfiles || []).forEach((x: any) => { if (x && apIds.has(String(x.agentId))) { x.agentId = defAp; x.assignedAutomatically = true; reassigned++; } });
    kvRemoved = before - TOMB_ARRAYS.reduce((n, a) => n + (Array.isArray(k[a]) ? k[a].length : 0), 0);
  });
  return { ok: true, userId: id, role: target.role || null, removed: { ...removed, sharedStateItems: kvRemoved, accountRow: row ? 1 : 0 }, clientsReassigned: reassigned };
}

async function deleteReadAlerts(me: any, b: any, lang: string) {
  const all = !!b.all;
  const id = String(b.id || "").trim();
  if (!all && !id) throw new HttpErr(400, "bad_alert");
  let q = db.from("contract_alerts").delete({ count: "exact" }).eq("user_id", me.id).not("read_at", "is", null);
  if (!all) q = q.eq("id", id);
  const r1 = await q;
  if (r1.error) throw new HttpErr(500, "db", r1.error.message);
  let dq = db.from("status_digests").delete({ count: "exact" }).eq("user_id", me.id).not("read_at", "is", null).neq("email_status", "queued").neq("push_status", "queued");
  if (!all) dq = dq.eq("id", id);
  const r2 = await dq;
  const n = (r1.count || 0) + (r2.error ? 0 : (r2.count || 0));
  if (!all && !n) throw new HttpErr(400, "not_read", es(lang, "Solo puedes borrar notificaciones que ya viste.", "You can only delete notifications you have already seen."));
  return { ok: true, deleted: n, alerts: await listAlerts(me), digests: await listDigests(me) };
}

// ===================== v39: showing cart ("carrito") + agent-claimed tours =====================
// Client with NO connected agent: up to 5 homes per appointment; every approved, licensed agent gets an anonymous push
// and the first agent to accept owns the tour (and becomes the connected agent).
// Client WITH a connected agent: any number of requests (cap 30 homes each) that go ONLY to that agent, who approves or declines.
// Rollout gate app_private_config.showing_tours_mode: "off" | "test_only" (default) | "on".
// In test_only, only fer.okc94+legacytest-* accounts can request/accept, and pushes only go to those accounts.
// Tables (migration 20261124_showing_tours.sql): showing_tours, showing_tour_feedback, offer_doc_deadlines.
const TOUR_MAX_PER_REQUEST = 5;      // client with no connected agent: max homes per appointment
const TOUR_MAX_DIRECT = 30;          // client with a connected agent: sanity cap per request
const TOUR_OFFER_DOC_HOURS = 12;
let toursOk: { at: number; ok: boolean } | null = null;
async function toursReady() {
  if (toursOk && Date.now() - toursOk.at < 15000) return toursOk.ok;
  const a = await db.from("showing_tours").select("id").limit(1);
  const b2 = a.error ? a : await db.from("offer_doc_deadlines").select("offer_id").limit(1);
  const c = b2.error ? b2 : await db.from("showing_tour_feedback").select("id").limit(1);
  toursOk = { at: Date.now(), ok: !c.error };
  return !c.error;
}
async function toursMode(): Promise<"off" | "test_only" | "on"> {
  const v = String((await cfg()).showing_tours_mode || "test_only").trim().toLowerCase();
  if (v === "on" || v === "1" || v === "all") return "on";
  if (v === "off" || v === "0" || v === "false") return "off";
  return "test_only";
}
async function tourAllowedUser(u: any) {
  const mode = await toursMode();
  if (mode === "off") return false;
  if (mode === "on") return true;
  return isLegacyTestEmail(u?.email);
}
function chicagoDayOf(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
function tourStartFrom(raw: unknown, lang: string) {
  const s = String(raw || "").trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/);
  if (!m) throw new HttpErr(400, "bad_time", es(lang, "Elige fecha y hora para la cita.", "Pick a date and time for the showing."));
  const d = chicagoLocalToDate(m[1], m[2], m[3]);
  if (d.getTime() < Date.now() + 15 * 60e3) throw new HttpErr(400, "past_time", es(lang, "Elige una hora al menos 15 minutos en el futuro.", "Pick a time at least 15 minutes from now."));
  if (d.getTime() > Date.now() + 90 * 864e5) throw new HttpErr(400, "far_time", es(lang, "Elige una fecha dentro de los próximos 90 días.", "Pick a date within the next 90 days."));
  return d;
}
function perRequestMsg(lang: string) {
  return es(lang,
    `Puedes pedir hasta ${TOUR_MAX_PER_REQUEST} casas por cita. Agenda primero estas ${TOUR_MAX_PER_REQUEST} casas, o conéctate con un agente para poder ver más.`,
    `You can request up to ${TOUR_MAX_PER_REQUEST} homes per showing. Schedule these ${TOUR_MAX_PER_REQUEST} homes first, or connect with an agent to see more.`);
}
// The client's connected agent: chosen with an invite code, or linked when an agent accepted one of their tours.
// Auto-assigned clients ("I don't have an agent, yet") have no connected agent.
async function connectedAgentRow(clientId: string, kv: any) {
  const bp = (kv.buyerProfiles || []).find((x: any) => x.userId === clientId);
  if (!bp || !bp.agentId || bp.assignedAutomatically !== false) return null;
  const ap = (kv.agentProfiles || []).find((a: any) => a.id === bp.agentId);
  if (!ap?.userId) return null;
  const { data } = await db.from("app_users").select("id,email,role,name,phone,avatar_url,brokerage,agent_profile,preferred_lang").eq("id", ap.userId).maybeSingle();
  return data && agentInGoodStanding(data, kv) ? data : null;
}
function haversineKm(a: any, b: any) {
  const R = 6371, rad = (x: number) => x * Math.PI / 180;
  const dLa = rad(b.lat - a.lat), dLo = rad(b.lng - a.lng);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function pointOf(l: any) {
  const lat = Number(l?.latitude ?? l?.approx_location?.lat), lng = Number(l?.longitude ?? l?.approx_location?.lng);
  return isFinite(lat) && isFinite(lng) && (lat || lng) ? { lat, lng } : null;
}
// Nearest-neighbour route: start at the home farthest from the group's centre, then always go to the closest unvisited home.
function routeByDistance(rows: any[]) {
  const withP = rows.map(r => ({ id: String(r.id), p: pointOf(r) }));
  const pts = withP.filter(x => x.p);
  if (pts.length < 2) return withP.map(x => x.id);
  const c = { lat: pts.reduce((s, x) => s + x.p!.lat, 0) / pts.length, lng: pts.reduce((s, x) => s + x.p!.lng, 0) / pts.length };
  let cur = pts.reduce((best, x) => haversineKm(x.p, c) > haversineKm(best.p, c) ? x : best, pts[0]);
  const left = pts.filter(x => x !== cur), out = [cur.id];
  while (left.length) {
    let bi = 0; for (let i = 1; i < left.length; i++) if (haversineKm(cur.p, left[i].p) < haversineKm(cur.p, left[bi].p)) bi = i;
    cur = left.splice(bi, 1)[0]; out.push(cur.id);
  }
  return out.concat(withP.filter(x => !x.p).map(x => x.id));
}
function routeKm(ids: string[], byId: Map<string, any>) {
  let km = 0;
  for (let i = 1; i < ids.length; i++) { const a = pointOf(byId.get(ids[i - 1])), b = pointOf(byId.get(ids[i])); if (a && b) km += haversineKm(a, b); }
  return Math.round(km * 10) / 10;
}
async function tourListings(ids: string[]) {
  const m = new Map<string, any>();
  if (!ids.length) return m;
  const { data } = await db.from("listings").select("id,slug,address,city,state,zip,status,latitude,longitude,approx_location,photo_url,photo_urls,beds,baths,company_id,investor_id,owner_of_record").in("id", [...new Set(ids)]);
  (data || []).forEach((r: any) => m.set(r.id, r));
  return m;
}
function listingSellerOwner(l: any, CO: Map<string, string>) {
  const row = l || {};
  const coId = ownerCompanyIdOf(row);
  return {
    companyId: coId,
    companyName: coId ? CO.get(coId) || "" : "",
    ownerOfRecord: String(row.owner_of_record || "").trim() || null,
    byDefault: !row.company_id && !row.investor_id,
    investorOnly: !row.company_id && !!row.investor_id,
  };
}
function agentProfileOf(kv: any, row: any) {
  const ap = (kv.agentProfiles || []).find((a: any) => a.userId === row?.id) || row?.agent_profile || null;
  return ap || null;
}
function agentInGoodStanding(row: any, kv: any) {
  if (!row || !(row.role === "AGENT" || isAgentRow(row))) return false;
  const ku = (kv.users || []).find((u: any) => u.id === row.id);
  if ((ku?.approvalStatus || "APPROVED") !== "APPROVED") return false;
  const ap = agentProfileOf(kv, row);
  if (!ap || !String(ap.licenseNumber || "").trim()) return false;
  if (ap.accessStatus && String(ap.accessStatus).toUpperCase() !== "APPROVED") return false;
  if (ap.licenseStatus && ["EXPIRED", "REVOKED", "SUSPENDED", "INACTIVE"].includes(String(ap.licenseStatus).toUpperCase())) return false;
  return true;
}
function agentCard(row: any, kv: any) {
  const ap = agentProfileOf(kv, row) || {};
  const ku = (kv.users || []).find((u: any) => u.id === row.id) || {};
  return {
    id: row.id, name: row.name || ku.name || "", email: row.email || "", phone: row.phone || ku.phone || "",
    brokerage: ap.brokerage || row.brokerage || "", licenseNumber: ap.licenseNumber || "", licenseState: ap.licenseState || "OK",
    avatarUrl: ku.avatarUrl || row.avatar_url || null, bio: String(ap.bio || "").slice(0, 600),
  };
}
// v61: every instant push goes through here (Web Push + native). Rules: pushCategory (low-value tags stay in-app only),
// the person's notification settings, lock-screen-safe text (generic title + street/city, never names or money),
// and quiet hours (9 PM-7 AM Chicago: queued for 7 AM unless urgent, e.g. a deadline warning).
async function pushToUser(userId: string, payload: any, opts: { anyMode?: boolean } = {}) {
  try {
    const cat = pushCategory(payload?.tag);
    if (!cat) return 0;
    const { data: u } = await db.from("app_users").select("id,email,role,preferred_lang").eq("id", userId).maybeSingle();
    // v39 (6:16 PM): Admin (Fernando) also gets seller notices while showings are in test_only.
    if (!u || !(opts.anyMode || isAdminRow(u) || await tourAllowedUser(u))) return 0;
    if ((await prefsFor(u))[cat] === false) return 0;
    const lang = payload.lang === "en" || payload.lang === "es" ? payload.lang : (u.preferred_lang === "en" ? "en" : "es");
    const safe = pushSafeText(payload.tag, lang, await placeForPush({ ...payload, lang }));
    const msg = { title: safe.title, body: safe.body, url: String(payload.url || "/"), tag: String(payload.tag || ""), lang, cat };
    if (!payload.urgent && !isTestUserRow(u) && inQuietHours(Date.now()) && await queueOutbox(u.id, msg)) return 0;
    return (await deliverToUser(u.id, msg)).ok;
  } catch (e) { console.error("tour push failed", (e as Error).message); return 0; }
}
async function userLang(id: string) {
  const { data } = await db.from("app_users").select("preferred_lang").eq("id", id).maybeSingle();
  return data?.preferred_lang === "en" ? "en" : "es";
}
async function tourTestOrThrow(me: any, lang: string) {
  if (!(await toursReady())) throw new HttpErr(503, "tours_off", es(lang, "Las citas con carrito todavía no están activas.", "Showing carts are not active yet."));
  if (isAdminRow(me)) return;
  if (!(await tourAllowedUser(me))) throw new HttpErr(403, "tours_test_only", es(lang, "Las citas con carrito están en prueba. Por ahora llama al (405) 338-4124.", "Showing carts are in testing. For now call (405) 338-4124."));
}
// A client connects with an agent by typing the agent's invite code (D2D-XXXXXX).
// Only clients with no connected agent can link this way; an existing agent link is never replaced here.
async function tourLinkAgent(me: any, b: any, lang: string) {
  if (me.role !== "BUYER" || isAdminRow(me)) throw new HttpErr(403, "clients_only", es(lang, "Solo las cuentas de clientes pueden conectar con un agente.", "Only client accounts can connect with an agent."));
  const code = String(b.code || "").trim().toUpperCase();
  if (!/^D2D-[A-Z0-9]{6}$/.test(code)) throw new HttpErr(400, "bad_agent_code", es(lang, "Escribe el código completo de tu agente (D2D-XXXXXX).", "Type your agent's full code (D2D-XXXXXX)."));
  const { value: kv } = await getKv();
  const bi = (kv.buyerProfiles || []).findIndex((x: any) => x.userId === me.id);
  if (bi < 0) throw new HttpErr(400, "no_profile", es(lang, "No encontramos tu perfil de cliente.", "We could not find your client profile."));
  if (await connectedAgentRow(me.id, kv)) throw new HttpErr(409, "already_connected", es(lang, "Ya tienes un agente conectado.", "You already have a connected agent."));
  const ap = (kv.agentProfiles || []).find((x: any) => String(x.inviteCode || "").toUpperCase() === code);
  const { data: row } = ap?.userId ? await db.from("app_users").select("id,email,role,name,phone,avatar_url,brokerage,agent_profile,preferred_lang").eq("id", ap.userId).maybeSingle() : { data: null };
  if (!ap || !row || !agentInGoodStanding(row, kv)) throw new HttpErr(404, "bad_agent_code", es(lang, "Ese código no es de un agente activo. Revísalo o contáctanos al (405) 338-4124.", "That code does not belong to an active agent. Check it or contact us at (405) 338-4124."));
  const ts = now();
  kv.buyerProfiles[bi] = { ...kv.buyerProfiles[bi], agentId: ap.id, assignedAutomatically: false, linkedByCode: ts };
  await putKv(kv);
  await db.from("app_users").update({ buyer_profile: kv.buyerProfiles[bi], updated_at: ts }).eq("id", me.id);
  return { ok: true, connectedAgent: agentCard(row, kv) };
}
function hasConnectedAgent(bp: any) {
  const id = bp && bp.agentId != null ? String(bp.agentId).trim() : "";
  return !!(id && id !== "0" && bp.assignedAutomatically === false);
}
// Client removes their connected agent. A written reason is required and stored for Admin.
async function clientRemoveAgent(me: any, b: any, lang: string) {
  if (me.role !== "BUYER" || isAdminRow(me)) throw new HttpErr(403, "clients_only", es(lang, "Solo las cuentas de clientes pueden quitar a su agente.", "Only client accounts can remove their agent."));
  const reason = String(b.reason || "").trim().slice(0, 2000);
  if (!reason) throw new HttpErr(400, "reason_required", es(lang, "Escribe el motivo para quitar a tu agente.", "Write a reason to remove your agent."));
  const { value: kv } = await getKv();
  const bi = (kv.buyerProfiles || []).findIndex((x: any) => x.userId === me.id);
  if (bi < 0) throw new HttpErr(400, "no_profile", es(lang, "No encontramos tu perfil de cliente.", "We could not find your client profile."));
  const bp = kv.buyerProfiles[bi];
  if (!hasConnectedAgent(bp)) throw new HttpErr(409, "no_agent", es(lang, "No tienes un agente conectado.", "You do not have a connected agent."));
  const ap = (kv.agentProfiles || []).find((a: any) => a.id === bp.agentId);
  const ts = now();
  const rid = uid();
  const { error } = await db.from("agent_removals").insert({
    id: rid, client_user_id: me.id, agent_user_id: ap?.userId || null, agent_profile_id: bp.agentId || null,
    agent_name: ap?.licenseHolderName || ap?.brokerage || null, reason, created_at: ts,
  });
  if (error) throw new HttpErr(500, "db", error.message);
  kv.buyerProfiles[bi] = { ...bp, agentId: null, assignedAutomatically: true, linkedByCode: undefined, linkedByTour: undefined, agentRemovedAt: ts, agentRemovedId: rid };
  await putKv(kv);
  await db.from("app_users").update({ buyer_profile: kv.buyerProfiles[bi], updated_at: ts }).eq("id", me.id);
  // Open direct requests to the removed agent no longer apply.
  await db.from("showing_tours").update({ status: "CANCELLED", decline_reason: "AGENT_REMOVED", updated_at: ts }).eq("client_user_id", me.id).eq("status", "REQUESTED").eq("direct", true);
  const test = isLegacyTestEmail(me.email);
  const { data: admins } = await db.from("app_users").select("id,email,role,preferred_lang,name");
  for (const a of admins || []) {
    if (!isAdminRow(a)) continue;
    if (test !== isLegacyTestEmail(a.email)) continue; // test removals never reach the real Admin
    const al = a.preferred_lang === "en" ? "en" : "es";
    background(pushToUser(a.id, {
      title: es(al, "Un cliente quitó a su agente", "A client removed their agent"),
      body: es(al, `${me.name || "Un cliente"} quitó a su agente. Motivo: ${reason}`.slice(0, 300), `${me.name || "A client"} removed their agent. Reason: ${reason}`.slice(0, 300)),
      url: "/#admin&removals=1", tag: "agent-rm-" + rid, lang: al,
    }));
  }
  return { ok: true, connectedAgent: null };
}
async function adminAgentRemovals(me: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden");
  const { data, error } = await db.from("agent_removals").select("id,client_user_id,agent_user_id,agent_profile_id,agent_name,reason,created_at").order("created_at", { ascending: false }).limit(200);
  if (error) throw new HttpErr(500, "db", error.message);
  const ids = [...new Set((data || []).flatMap((r: any) => [r.client_user_id, r.agent_user_id]).filter(Boolean))];
  const { data: users } = ids.length ? await db.from("app_users").select("id,name,email,role").in("id", ids) : { data: [] as any[] };
  const U = new Map((users || []).map((u: any) => [u.id, u]));
  const out = (data || []).map((r: any) => {
    const c = U.get(r.client_user_id), a = r.agent_user_id ? U.get(r.agent_user_id) : null;
    return {
      id: r.id, createdAt: r.created_at, reason: r.reason, agentName: r.agent_name || (a && a.name) || "",
      client: c ? { id: c.id, name: c.name || "", email: c.email || "" } : { id: r.client_user_id },
      agent: a ? { id: a.id, name: a.name || "", email: a.email || "" } : (r.agent_user_id ? { id: r.agent_user_id } : null),
    };
  });
  return { ok: true, removals: out };
}
async function notifyTourTaken(tourId: string, winnerId: string, test: boolean) {
  const { value: kv } = await getKv();
  const { data: agents } = await db.from("app_users").select("id,email,role,name,agent_profile,preferred_lang").eq("role", "AGENT");
  for (const a of agents || []) {
    if (a.id === winnerId) continue;
    if (!agentInGoodStanding(a, kv)) continue;
    if (test !== isLegacyTestEmail(a.email)) continue;
    const lang = a.preferred_lang === "en" ? "en" : "es";
    await pushToUser(a.id, {
      title: es(lang, "Esta cita ya fue aceptada", "This showing was already taken"),
      body: es(lang, "Otro agente ya aceptó esta solicitud. Ya no está disponible.", "Another agent already accepted this request. It is no longer available."),
      url: "/#tours&tour=" + encodeURIComponent(tourId), tag: "tour-" + tourId, lang,
    });
  }
}
async function tourRequest(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  if (me.role !== "BUYER" && !isAdminRow(me)) throw new HttpErr(403, "clients_only", es(lang, "Solo las cuentas de clientes pueden pedir citas con carrito.", "Only client accounts can request cart showings."));
  const ids = [...new Set((Array.isArray(b.listingIds) ? b.listingIds : []).map((x: unknown) => String(x || "").trim()).filter(Boolean))] as string[];
  if (!ids.length) throw new HttpErr(400, "empty_cart", es(lang, "Agrega al menos una casa a tu carrito.", "Add at least one home to your cart."));
  const { value: kvR } = await getKv();
  const agentRow = await connectedAgentRow(me.id, kvR);
  if (!agentRow && ids.length > TOUR_MAX_PER_REQUEST) throw new HttpErr(400, "tour_limit", perRequestMsg(lang));
  if (agentRow && ids.length > TOUR_MAX_DIRECT) throw new HttpErr(400, "tour_limit", es(lang, `Máximo ${TOUR_MAX_DIRECT} casas por solicitud.`, `Up to ${TOUR_MAX_DIRECT} homes per request.`));
  const start = tourStartFrom(b.startsAt, lang);
  const day = chicagoDayOf(start);
  const L = await tourListings(ids);
  const okIds = ids.filter(id => { const l = L.get(id); return l && !["SOLD", "CLOSED"].includes(String(l.status || "").toUpperCase()); });
  if (!okIds.length) throw new HttpErr(400, "no_homes", es(lang, "Esas casas ya no están disponibles.", "Those homes are no longer available."));
  const route = routeByDistance(okIds.map(id => L.get(id)));
  if (agentRow && await agentBusy(agentRow.id, start, route.length, me.id, null)) throw new HttpErr(409, "agent_busy", busyMsg(lang));
  const id = uid(), ts = now();
  const { error } = await db.from("showing_tours").insert({ id, client_user_id: me.id, agent_user_id: agentRow ? agentRow.id : null, direct: !!agentRow, status: "REQUESTED", starts_at: start.toISOString(), tour_day: day, listing_ids: route, notes: String(b.notes || "").slice(0, 1000), created_at: ts, updated_at: ts });
  if (error) throw new HttpErr(500, "db", error.message);
  let sameDayBase: any = null;
  if (agentRow) {
    const { data: sd } = await db.from("showing_tours").select("id,listing_ids").eq("client_user_id", me.id).eq("agent_user_id", agentRow.id).eq("tour_day", day).eq("status", "ACCEPTED").neq("id", id).limit(1);
    sameDayBase = sd && sd[0] || null;
  }
  if (agentRow) {
    // Only the connected agent hears about it; they approve or decline (schedule, lockbox / access, availability).
    const al = agentRow.preferred_lang === "en" ? "en" : "es";
    background(pushToUser(agentRow.id, { title: es(al, `📅 ${me.name || "Tu cliente"} quiere ver casas`, `📅 ${me.name || "Your client"} wants to see homes`), body: es(al, `${route.length} ${route.length === 1 ? "casa" : "casas"} el ${whenText(al, start)}. Aprueba o rechaza según tu agenda y el acceso a las casas.` + (sameDayBase ? " Si apruebas, se agregan a la ruta que ya tienen ese día." : ""), `${route.length} ${route.length === 1 ? "home" : "homes"} on ${whenText(al, start)}. Approve or decline based on your schedule and access to the homes.` + (sameDayBase ? " If you approve, they are added to your existing route that day." : "")), url: "/#tours&tour=" + encodeURIComponent(id), tag: "tour-" + id, lang: al }));
  } else background(notifyAgentsOfTour(id, route.length, start, isLegacyTestEmail(me.email)));
  return { ok: true, addsToTour: sameDayBase ? sameDayBase.id : null, tour: (await tourList(me, lang)).tours.find((t: any) => t.id === id) || null };
}
function whenText(lang: string, d: Date) {
  try { return new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", { timeZone: "America/Chicago", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d); } catch { return d.toISOString(); }
}
async function notifyAgentsOfTour(tourId: string, n: number, start: Date, test = false) {
  const { value: kv } = await getKv();
  const { data: agents } = await db.from("app_users").select("id,email,role,name,phone,agent_profile,preferred_lang").eq("role", "AGENT");
  for (const a of agents || []) {
    if (!agentInGoodStanding(a, kv)) continue;
    if (test !== isLegacyTestEmail(a.email)) continue; // test requests reach only legacytest agents; real requests never reach them
    const lang = a.preferred_lang === "en" ? "en" : "es";
    await pushToUser(a.id, {
      title: es(lang, "🏠 Un cliente quiere ver casas", "🏠 A client wants to see homes"),
      body: es(lang, `Un cliente quiere ver ${n} ${n === 1 ? "propiedad" : "propiedades"} el ${whenText(lang, start)}. El primer agente que acepte se queda con la cita.`, `A client wants to see ${n} ${n === 1 ? "property" : "properties"} on ${whenText(lang, start)}. The first agent to accept gets the showing.`),
      url: "/#tours&tour=" + encodeURIComponent(tourId), tag: "tour-" + tourId, lang,
    });
  }
}
async function tourAccept(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { value: kv } = await getKv();
  if (!agentInGoodStanding(me, kv)) throw new HttpErr(403, "agent_only", es(lang, "Solo agentes aprobados con licencia registrada pueden aceptar citas.", "Only approved agents with a registered license can accept showings."));
  const id = String(b.tourId || "");
  const ts = now();
  const { data: pre } = await db.from("showing_tours").select("id,direct,agent_user_id,status").eq("id", id).maybeSingle();
  if (pre && pre.direct && pre.agent_user_id !== me.id) throw new HttpErr(403, "forbidden", es(lang, "Esta solicitud es para otro agente.", "This request is for another agent."));
  if (pre && !isAdminRow(me)) { const { data: cl } = await db.from("showing_tours").select("client_user_id").eq("id", id).maybeSingle(); const ct = !!cl && (await testUserIds([cl.client_user_id])).size > 0; if (ct !== isLegacyTestEmail(me.email)) throw new HttpErr(403, "forbidden", es(lang, "Esta solicitud no está disponible.", "This request is not available.")); }
  if (pre && pre.status === "REQUESTED") { const { data: full } = await db.from("showing_tours").select("client_user_id,starts_at,listing_ids").eq("id", id).maybeSingle(); if (full && await agentBusy(me.id, new Date(full.starts_at), (full.listing_ids || []).length, full.client_user_id, id)) throw new HttpErr(409, "agent_busy_self", es(lang, "Ya tienes otra cita a esa hora. Propón otra fecha u hora.", "You already have another showing at that time. Propose another date or time.")); }
  let uq = db.from("showing_tours").update({ status: "ACCEPTED", agent_user_id: me.id, accepted_at: ts, updated_at: ts }).eq("id", id).eq("status", "REQUESTED");
  uq = pre && pre.direct ? uq.eq("agent_user_id", me.id) : uq.is("agent_user_id", null);
  const { data, error } = await uq.select("*");
  if (error) throw new HttpErr(500, "db", error.message);
  if (!data || !data.length) throw new HttpErr(409, "tour_taken", es(lang, "Otro agente ya aceptó esta cita.", "Another agent already accepted this showing."));
  let t = data[0], mergedInto: any = null;
  // Same-day extra homes from a connected client: fold them into that client's existing accepted showing with this agent
  // (one combined route, re-sorted by distance, still editable). Stored with existing columns: the request row becomes
  // CANCELLED with decline_reason "MERGED:<tour id>" so no schema change is needed.
  if (t.direct) {
    const { data: same } = await db.from("showing_tours").select("*").eq("client_user_id", t.client_user_id).eq("agent_user_id", me.id).eq("tour_day", t.tour_day).eq("status", "ACCEPTED").neq("id", t.id).order("accepted_at", { ascending: true }).limit(1);
    const base = same && same[0];
    if (base) {
      const union = [...new Set([...(base.listing_ids || []).map(String), ...(t.listing_ids || []).map(String)])];
      if (union.length <= TOUR_MAX_DIRECT) {
        const LM = await tourListings(union);
        const route = routeByDistance(union.map(x => LM.get(x) || { id: x }));
        const { error: me1 } = await db.from("showing_tours").update({ listing_ids: route, updated_at: ts }).eq("id", base.id).eq("status", "ACCEPTED");
        if (!me1) {
          await db.from("showing_tours").update({ status: "CANCELLED", decline_reason: "MERGED:" + base.id, updated_at: ts }).eq("id", t.id);
          mergedInto = { ...base, listing_ids: route, added: route.length - (base.listing_ids || []).length };
        }
      }
    }
  }
  // First agent to accept an unassigned request becomes this client's agent going forward (not only for this showing).
  try {
    const ap = (kv.agentProfiles || []).find((a: any) => a.userId === me.id);
    const bi = (kv.buyerProfiles || []).findIndex((x: any) => x.userId === t.client_user_id);
    if (ap && bi >= 0 && !hasConnectedAgent(kv.buyerProfiles[bi])) {
      kv.buyerProfiles[bi] = { ...kv.buyerProfiles[bi], agentId: ap.id, assignedAutomatically: false, linkedByTour: id };
      await putKv(kv);
      await db.from("app_users").update({ buyer_profile: kv.buyerProfiles[bi], updated_at: ts }).eq("id", t.client_user_id);
    }
  } catch (e) { console.error("tour link failed", (e as Error).message); }
  if (!t.direct) {
    const { data: clRow } = await db.from("app_users").select("email").eq("id", t.client_user_id).maybeSingle();
    background(notifyTourTaken(id, me.id, isLegacyTestEmail(clRow?.email)));
  }
  const cl = await userLang(t.client_user_id);
  const card = agentCard(me, kv);
  if (mergedInto) {
    const added = mergedInto.added;
    background(pushToUser(t.client_user_id, {
      title: es(cl, "✅ Tu agente agregó casas a tu ruta", "✅ Your agent added homes to your route"),
      body: es(cl, `${card.name} aprobó ${added} ${added === 1 ? "casa más" : "casas más"}. Tu ruta del ${whenText(cl, new Date(mergedInto.starts_at))} ahora tiene ${mergedInto.listing_ids.length} casas.`, `${card.name} approved ${added} more ${added === 1 ? "home" : "homes"}. Your route on ${whenText(cl, new Date(mergedInto.starts_at))} now has ${mergedInto.listing_ids.length} homes.`),
      url: "/#tours&tour=" + encodeURIComponent(mergedInto.id), tag: "tour-acc-" + mergedInto.id, lang: cl,
    }));
    const tl = await tourList(me, lang);
    return { ok: true, merged: true, mergedInto: mergedInto.id, tour: tl.tours.find((x: any) => x.id === mergedInto.id) || null };
  }
  background(pushToUser(t.client_user_id, {
    title: t.direct ? es(cl, "✅ Tu agente aprobó tu cita", "✅ Your agent approved your showing") : es(cl, "✅ Un agente aceptó tu cita", "✅ An agent accepted your showing"),
    body: es(cl, `${card.name} (${card.brokerage}, licencia ${card.licenseNumber}) te acompañará el ${whenText(cl, new Date(t.starts_at))}.`, `${card.name} (${card.brokerage}, license ${card.licenseNumber}) will show you the homes on ${whenText(cl, new Date(t.starts_at))}.`),
    url: "/#tours&tour=" + encodeURIComponent(id), tag: "tour-acc-" + id, lang: cl,
  }));
  return { ok: true, tour: (await tourList(me, lang)).tours.find((x: any) => x.id === id) || null };
}
async function tourDecline(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const id = String(b.tourId || "");
  const reason = String(b.reason || "").trim().slice(0, 300);
  const { data, error } = await db.from("showing_tours").update({ status: "DECLINED", decline_reason: reason || null, updated_at: now() }).eq("id", id).eq("status", "REQUESTED").eq("direct", true).eq("agent_user_id", me.id).select("*");
  if (error) throw new HttpErr(500, "db", error.message);
  if (!data || !data.length) throw new HttpErr(409, "not_open", es(lang, "Esta solicitud ya no está abierta.", "This request is no longer open."));
  const t = data[0], cl = await userLang(t.client_user_id);
  background(pushToUser(t.client_user_id, { title: es(cl, "Tu agente no puede en ese horario", "Your agent can’t make that time"), body: (reason ? reason + " · " : "") + es(cl, "Abre la app para pedir otra fecha u hora.", "Open the app to request another date or time."), url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-dec-" + t.id, lang: cl }));
  return { ok: true };
}
async function tourOwnOrThrow(me: any, id: string, lang: string) {
  const { data: t } = await db.from("showing_tours").select("*").eq("id", id).maybeSingle();
  if (!t) throw new HttpErr(404, "no_tour", es(lang, "No encontramos esa cita.", "We could not find that showing."));
  const role = isAdminRow(me) ? "ADMIN" : t.client_user_id === me.id ? "CLIENT" : t.agent_user_id === me.id ? "AGENT" : null;
  if (!role) throw new HttpErr(403, "forbidden");
  return { t, role };
}
async function tourRouteSave(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { t } = await tourOwnOrThrow(me, String(b.tourId || ""), lang);
  if (!["REQUESTED", "ACCEPTED"].includes(t.status)) throw new HttpErr(400, "closed", es(lang, "Esta cita ya terminó.", "This showing is over."));
  const cur = (t.listing_ids || []).map(String);
  let next: string[];
  if (b.auto) next = routeByDistance([...(await tourListings(cur)).values()].filter(Boolean));
  else next = (Array.isArray(b.order) ? b.order : []).map(String);
  if (next.length !== cur.length || next.some(x => !cur.includes(x))) throw new HttpErr(400, "bad_order", es(lang, "La ruta debe tener las mismas casas.", "The route must keep the same homes."));
  const { error } = await db.from("showing_tours").update({ listing_ids: next, updated_at: now() }).eq("id", t.id);
  if (error) throw new HttpErr(500, "db", error.message);
  return { ok: true, tour: (await tourList(me, lang)).tours.find((x: any) => x.id === t.id) || null };
}
// Client cancellation reasons. Stored in the existing decline_reason column as "CANCEL:<CODE>|<text>" (no schema change).
const CANCEL_REASONS: Record<string, [string, string]> = {
  FOUND_OTHER: ["Ya encontré otra casa", "I already found another home"],
  SCHEDULE: ["Cambio de horario / no puedo a esa hora", "Schedule change / I can’t make that time"],
  EMERGENCY: ["Emergencia personal o familiar", "Personal or family emergency"],
  NOT_INTERESTED: ["Ya no me interesa la propiedad", "I’m no longer interested in the property"],
  FINANCING: ["Problemas de financiamiento / presupuesto", "Financing / budget issues"],
  OTHER: ["Otra razón", "Other reason"],
  PURCHASED: ["Cliente compró", "Client bought"], // v39 (9:58 PM): system-only auto-cancel codes
  HOME_SOLD: ["La casa se vendió", "The home sold"],
};
function cancelReasonOf(raw: unknown) {
  const s = String(raw || ""); if (!s.startsWith("CANCEL:")) return null;
  const [code, ...rest] = s.slice(7).split("|"); const text = rest.join("|");
  const lbl = CANCEL_REASONS[code] || CANCEL_REASONS.OTHER;
  if (code === "PURCHASED" || code === "HOME_SOLD") return { code, text: "", auto: true, labelEs: `${lbl[0]} ${text}`.trim(), labelEn: `${lbl[1]} ${text}`.trim() };
  return { code: CANCEL_REASONS[code] ? code : "OTHER", text, labelEs: lbl[0], labelEn: lbl[1] };
}
async function tourCancel(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { t, role } = await tourOwnOrThrow(me, String(b.tourId || ""), lang);
  if (role === "AGENT") throw new HttpErr(403, "forbidden", es(lang, "Solo el cliente o el administrador pueden cancelar.", "Only the client or the admin can cancel."));
  if (!["REQUESTED", "ACCEPTED"].includes(t.status)) return { ok: true };
  const code0 = String(b.reasonCode || "").toUpperCase(); const code = code0 === "PURCHASED" || code0 === "HOME_SOLD" ? "OTHER" : code0;
  const text = String(b.reasonText || "").replace(/[|\r\n]+/g, " ").trim().slice(0, 500);
  if (role === "CLIENT") {
    if (!CANCEL_REASONS[code]) throw new HttpErr(400, "reason_required", es(lang, "Elige la razón de la cancelación.", "Choose the reason for cancelling."));
    if (code === "OTHER" && text.length < 3) throw new HttpErr(400, "reason_text_required", es(lang, "Escribe la razón de la cancelación.", "Write the reason for cancelling."));
  }
  const stored = CANCEL_REASONS[code] ? `CANCEL:${code}|${text}` : (role === "ADMIN" ? `CANCEL:OTHER|${text || "Admin"}` : null);
  const { data: upd } = await db.from("showing_tours").update({ status: "CANCELLED", decline_reason: stored, updated_at: now() }).eq("id", t.id).in("status", ["REQUESTED", "ACCEPTED"]).select("id");
  if (!upd || !upd.length) return { ok: true };
  const r = cancelReasonOf(stored);
  const L = await tourListings((t.listing_ids || []).map(String));
  const homes = (t.listing_ids || []).map((x: any) => L.get(String(x))).filter(Boolean);
  const { data: cu } = await db.from("app_users").select("name").eq("id", t.client_user_id).maybeSingle();
  const targets = new Set<string>();
  if (t.agent_user_id) targets.add(t.agent_user_id);
  const { data: admins } = await db.from("app_users").select("id,email,role").or("role.eq.ADMIN,email.in.(" + ADMIN_EMAILS.join(",") + ")");
  (admins || []).forEach((a: any) => targets.add(a.id));
  targets.delete(me.id);
  for (const u of targets) {
    const ul = await userLang(u);
    const why = r ? (ul === "en" ? r.labelEn : r.labelEs) + (r.text ? ": " + r.text : "") : "";
    background(pushToUser(u, {
      title: es(ul, `❌ Cita cancelada${cu?.name ? " · " + cu.name : ""}`, `❌ Showing cancelled${cu?.name ? " · " + cu.name : ""}`),
      body: es(ul, `${homes.length} ${homes.length === 1 ? "casa" : "casas"} el ${whenText(ul, new Date(t.starts_at))}. Razón: ${why || "—"}`, `${homes.length} ${homes.length === 1 ? "home" : "homes"} on ${whenText(ul, new Date(t.starts_at))}. Reason: ${why || "—"}`),
      url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-can-" + t.id, lang: ul,
    }));
  }
  return { ok: true, reason: r };
}
const FB_INTERESTS = new Set(["NOT_INTERESTED", "SOMEWHAT", "INTERESTED", "VERY_INTERESTED"]);
async function tourFeedback(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { t, role } = await tourOwnOrThrow(me, String(b.tourId || ""), lang);
  if (role === "ADMIN") throw new HttpErr(403, "forbidden");
  if (t.status !== "ACCEPTED" && t.status !== "COMPLETED") throw new HttpErr(400, "not_accepted", es(lang, "La cita no fue aceptada.", "The showing was not accepted."));
  if (Date.now() < new Date(t.starts_at).getTime()) throw new HttpErr(400, "too_early", es(lang, "Podrás dejar comentarios cuando empiece la cita.", "You can leave feedback once the showing starts."));
  const listingId = String(b.listingId || "");
  if (!(t.listing_ids || []).map(String).includes(listingId)) throw new HttpErr(400, "bad_home");
  if (role === "AGENT") {
    const { data: dl } = await db.from("offer_doc_deadlines").select("offer_id").eq("tour_id", t.id).eq("listing_id", listingId).limit(1);
    if (dl && dl.length) throw new HttpErr(409, "offer_chosen", es(lang, "Ya hiciste una oferta en esta casa; no se deja comentario.", "You already made an offer on this home, so no feedback is needed."));
  }
  const rating = Math.max(1, Math.min(5, Number(b.rating || 0) || 0)) || null;
  const interest = FB_INTERESTS.has(String(b.interest || "")) ? String(b.interest) : null;
  const comments = String(b.comments || "").trim().slice(0, 2000);
  if (!rating && !comments) throw new HttpErr(400, "empty", es(lang, "Escribe un comentario o da una calificación.", "Write a comment or give a rating."));
  const L = await tourListings([listingId]); const l = L.get(listingId);
  const members = ownerCompanyIdOf(l) ? await approvedCompanyMembers(ownerCompanyIdOf(l)) : [];
  const sellers = members.filter((u: any) => !isAdminRow(u));
  const routed = ["admin", ...sellers.map((u: any) => "user:" + u.id)];
  const flag = sellers.length ? null : "NO_SELLER_CONTACT";
  const row = { id: uid(), tour_id: t.id, listing_id: listingId, author_user_id: me.id, author_role: role, rating, interest, comments, routed_to: routed, seller_flag: flag, created_at: now() };
  const { error } = await db.from("showing_tour_feedback").upsert(row, { onConflict: "tour_id,listing_id,author_user_id" });
  if (error) throw new HttpErr(500, "db", error.message);
  if (t.status === "ACCEPTED" && Date.now() > new Date(t.starts_at).getTime() + 30 * 60e3) await db.from("showing_tours").update({ status: "COMPLETED", updated_at: now() }).eq("id", t.id).eq("status", "ACCEPTED");
  const street = streetOnly(l?.approx_location?.streetOnly || l?.address), who = role === "CLIENT" ? ["Cliente", "Client"] : ["Agente", "Agent"];
  const targets = new Set<string>();
  const { data: admins } = await db.from("app_users").select("id,email,role").or("role.eq.ADMIN,email.in.(" + ADMIN_EMAILS.join(",") + ")");
  (admins || []).forEach((a: any) => targets.add(a.id));
  sellers.forEach((u: any) => targets.add(u.id));
  if (isLegacyTestEmail(me.email)) await keepTestOnly(targets);
  for (const uidT of targets) {
    const ul = await userLang(uidT);
    background(pushToUser(uidT, { title: es(ul, `💬 Comentario de ${who[0]}: ${street}`, `💬 ${who[1]} feedback: ${street}`), body: (rating ? "★".repeat(rating) + " " : "") + comments.slice(0, 140), url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-fb-" + row.id, lang: ul }));
  }
  return { ok: true, sellerFlag: flag };
}
// v39: an offer written by the tour's agent on one of its homes starts the 12-hour documents clock.
async function linkTourOffers(me: any, items: any[]) {
  if (!items.length || !(await toursReady())) return;
  for (const it of items) {
    const o = it.item || {}; const listingId = String(o.listing_id || o.listingId || ""); const offerId = String(o.id || "");
    if (!listingId || !offerId) continue;
    const { data: tours } = await db.from("showing_tours").select("*").eq("agent_user_id", me.id).in("status", ["ACCEPTED", "COMPLETED"]).order("starts_at", { ascending: false }).limit(20);
    // v39 (5:36 PM): prefer a showing that already happened (the offer comes after the visit), else the newest one.
    const cands = (tours || []).filter((x: any) => (x.listing_ids || []).map(String).includes(listingId) && new Date(x.starts_at).getTime() > Date.now() - 14 * 864e5);
    const hint = String(it.tourId || o.tourId || o.tour_id || "");
    const t = (hint && cands.find((x: any) => x.id === hint)) || cands.find((x: any) => new Date(x.starts_at).getTime() <= Date.now()) || cands[0];
    if (!hint && new Set(cands.map((x: any) => x.client_user_id)).size > 1) console.warn("offer link ambiguous (several clients)", offerId);
    if (!t) continue;
    const due = new Date(Date.now() + TOUR_OFFER_DOC_HOURS * 3600e3);
    const { error } = await db.from("offer_doc_deadlines").insert({ offer_id: offerId, tour_id: t.id, listing_id: listingId, agent_user_id: me.id, client_user_id: t.client_user_id, due_at: due.toISOString(), created_at: now() });
    if (error) { if (!String(error.message).includes("duplicate")) console.error("deadline insert", error.message); continue; }
    background(announceTourOffer({ offer_id: offerId, tour_id: t.id, listing_id: listingId, agent_user_id: me.id, client_user_id: t.client_user_id }));
    const al = await userLang(me.id), cl = await userLang(t.client_user_id);
    await pushToUser(me.id, { title: es(al, "📤 Oferta enviada al dueño", "📤 Offer sent to the owner"), body: es(al, "Cuando el dueño la pre-apruebe empiezan los plazos: 12 horas para los documentos y 72 horas para el depósito de $1,000.", "Once the owner pre-approves it the clocks start: 12 hours for the documents and 72 hours for the $1,000 deposit."), url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-offer-" + offerId, lang: al });
    await pushToUser(t.client_user_id, { title: es(cl, "📝 Tu agente hizo una oferta", "📝 Your agent made an offer"), body: es(cl, "Cuando el dueño la pre-apruebe tendrán 12 horas para los documentos y 72 horas para el depósito de $1,000. Puedes subir los tuyos en la app.", "Once the owner pre-approves it you will have 12 hours for the documents and 72 hours for the $1,000 deposit. You can upload yours in the app."), url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-offer-c-" + offerId, lang: cl });
  }
}
async function markTourDocs(me: any, listingId: string | null) {
  if (!listingId || !(await toursReady())) return;
  const { data } = await db.from("offer_doc_deadlines").select("offer_id,agent_user_id,client_user_id").eq("listing_id", listingId).is("docs_uploaded_at", null).is("invalidated_at", null);
  for (const d of data || []) if (d.agent_user_id === me.id || (await isOfferClient(d, me.id))) await db.from("offer_doc_deadlines").update({ docs_uploaded_at: now() }).eq("offer_id", d.offer_id).is("docs_uploaded_at", null);
}

// ---------- v39 (Nov 24, 5:36 PM): condition 1 "Entregar documentos" = ID slot + income slot ----------
const DOC_SLOT_OF: Record<string, string> = { OFFER_ID: "ID", CLIENT_ID: "ID", PHOTO_ID: "ID", ID: "ID", OFFER_INCOME: "INCOME", PROOF_OF_INCOME: "INCOME", INCOME: "INCOME" };
// doc-slots:begin
// v60: each buyer can keep up to DOC_SLOT_MAX ID files and DOC_SLOT_MAX income files per offer; every document may carry a short optional description.
const DOC_SLOT_MAX = 3;
const DOC_DESC_MAX = 120;
function cleanDocDescription(v: unknown): string {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, DOC_DESC_MAX);
}
// Folds one DOC_SLOT event into a buyer's slot set. `IDS` holds every current ID file; `ID` is the newest one (older app versions read it).
// Events written before v60 have no `multi` flag: an ID upload then replaced the previous ID, and it still does.
function applyDocSlot(S0: any, e: any) {
  if (!Array.isArray(S0.IDS)) S0.IDS = S0.ID ? [S0.ID] : [];
  const f = { docId: e.docId, name: e.name || "", at: e.at, by: e.role || "", owner: String(e.for || e.by || ""), upBy: String(e.by || ""), desc: cleanDocDescription(e.desc) };
  if (e.slot === "ID") { if (e.multi === true && !e.replace) S0.IDS.push(f); else S0.IDS = [f]; }
  else if (e.slot === "INCOME") { if (e.replace) S0.INCOME = []; S0.INCOME.push(f); }
  S0.ID = S0.IDS.length ? S0.IDS[S0.IDS.length - 1] : null;
}
function removeDocSlot(S0: any, docId: string): any {
  if (!Array.isArray(S0.IDS)) S0.IDS = S0.ID ? [S0.ID] : [];
  const hit = S0.IDS.find((x: any) => x.docId === docId) || S0.INCOME.find((x: any) => x.docId === docId);
  if (!hit) return null;
  const slot = S0.IDS.includes(hit) ? "ID" : "INCOME";
  S0.IDS = S0.IDS.filter((x: any) => x.docId !== docId); S0.INCOME = S0.INCOME.filter((x: any) => x.docId !== docId);
  S0.ID = S0.IDS.length ? S0.IDS[S0.IDS.length - 1] : null;
  return { hit, slot };
}
function restoreDocSlot(S0: any, sl: string, f: any) {
  if (!Array.isArray(S0.IDS)) S0.IDS = S0.ID ? [S0.ID] : [];
  if (sl === "ID") { S0.IDS.push(f); S0.IDS.sort((a: any, b: any) => String(a.at).localeCompare(String(b.at))); S0.ID = S0.IDS[S0.IDS.length - 1]; }
  else S0.INCOME.push(f);
}
// doc-slots:end
async function recordDocSlot(me: any, listingId: string | null, offerId: string, slot: string, docId: string, name: string, replace: boolean, forUserId = "", desc = "", multi = false) {
  if (!(await toursReady())) return null;
  let q = db.from("offer_doc_deadlines").select("*").is("invalidated_at", null);
  q = offerId ? q.eq("offer_id", offerId) : listingId ? q.eq("listing_id", listingId) : q.eq("offer_id", "__none__");
  const { data: rows } = await q;
  const mine: any[] = [];
  for (const d of rows || []) if (d.agent_user_id === me.id || (await isOfferClient(d, me.id)) || (isAdminRow(me) && forUserId)) mine.push(d);
  const out: any[] = [];
  for (const d of mine) {
    const p0 = (await pipelinesFor([d])).get(d.offer_id);
    if (!p0 || p0.archivedAt || p0.decision === "DENIED" || p0.docsApprovedAt) continue;
    // v54: the slot belongs to the uploader; only the offer's agent may file it for one of the offer's buyers.
    // v54: Admin may also file for a buyer (and only for a buyer on this offer).
    const helper = d.agent_user_id === me.id || isAdminRow(me);
    const owner = forUserId && forUserId !== me.id && helper && (await isOfferClient(d, forUserId)) ? forUserId : String(me.id);
    if (owner === String(me.id) && !(d.agent_user_id === me.id || (await isOfferClient(d, me.id)))) continue;
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "DOC_SLOT", slot, docId, name: name.slice(0, 120), desc: cleanDocDescription(desc), multi: slot === "ID" && multi === true, replace: !!replace, role: d.agent_user_id === me.id ? "AGENT" : isAdminRow(me) && !(await isOfferClient(d, me.id)) ? "ADMIN" : "CLIENT", for: owner });
    const p = (await pipelinesFor([d])).get(d.offer_id);
    let completed = false;
    if (!p.docsMissing.length && !p.docsUploadedAt) {
      const { data: upd } = await db.from("offer_doc_deadlines").update({ docs_uploaded_at: now() }).eq("offer_id", d.offer_id).is("invalidated_at", null).select("offer_id");
      completed = !!(upd && upd.length);
      if (completed) background(tellSellersDocsReady(d));
    }
    if (p.docsMissing.length) background(tellSellersDocSlot(d, slot, p.docsMissing));
    out.push({ offerId: d.offer_id, missing: p.docsMissing, completed: completed || !!p.docsUploadedAt, owner, mine: (p.docPeople || []).find((x: any) => x.userId === owner) || null });
  }
  return out;
}
// v54: Admin or the offer's own agent removes (soft) or restores one buyer's step-1 file. Other agents, co-buyers, sellers: refused.
// The file and its documents row stay; documents.deleted_at / deleted_by mark it and the step log keeps who and when.
async function offerDocRemove(me: any, b: any, lang: string, restore: boolean) {
  const offerId = String(b.offerId || ""), docId = String(b.docId || "");
  const d = offerId ? await flowRowOf(offerId) : null;
  if (!d) throw new HttpErr(404, "no_offer", es(lang, "No encontramos esa oferta.", "We could not find that offer."));
  const role = isAdminRow(me) ? "ADMIN" : d.agent_user_id === me.id ? "AGENT" : null;
  if (!role) throw new HttpErr(403, "forbidden", es(lang, "Solo el Admin o el agente de esta oferta pueden hacerlo.", "Only Admin or this offer's agent can do this."));
  const p = (await pipelinesFor([d])).get(d.offer_id);
  if (!p || p.docsApprovedAt || p.invalidatedAt || p.archivedAt || p.decision === "DENIED") throw new HttpErr(409, "locked", es(lang, "Los documentos de esta oferta ya no se pueden cambiar.", "This offer's documents can no longer be changed."));
  let owner = "", slot = "", name = "";
  if (restore) { const r = (p.docRemoved || []).find((x: any) => x.docId === docId); if (r) { owner = r.owner; slot = r.slot; name = r.name; } }
  else for (const x of p.docPeople || []) { const fi = (x.IDS || (x.ID ? [x.ID] : [])).find((y: any) => y.docId === docId); if (fi) { owner = x.userId; slot = "ID"; name = fi.name; } const f = (x.INCOME || []).find((y: any) => y.docId === docId); if (f) { owner = x.userId; slot = "INCOME"; name = f.name; } }
  if (!owner) throw new HttpErr(404, "no_doc", es(lang, "Ese archivo no está en los documentos de esta oferta.", "That file is not in this offer's documents."));
  await logEvent("OFFER_STEP", d.offer_id, me.id, { step: restore ? "DOC_SLOT_RESTORE" : "DOC_SLOT_REMOVE", docId, for: owner, slot, name: String(name || "").slice(0, 120), role });
  try { await db.from("documents").update(restore ? { deleted_at: null, deleted_by: null } : { deleted_at: now(), deleted_by: me.id }).eq("id", docId); } catch (_) { /* audit columns are best-effort */ }
  const after = (await pipelinesFor([d])).get(d.offer_id);
  return { ok: true, removed: !restore, restored: restore, owner, slot, person: (after.docPeople || []).find((x: any) => x.userId === owner) || null, missing: after.docsMissing, inReview: !!after.docsUploadedAt };
}
async function tellSellersDocsReady(d: any) {
  const where = await streetFor(d.listing_id);
  await tellSellers(d, ["🔎 Documentos en revisión", "🔎 Documents in review"], [`${where}: ya están la identificación y los comprobantes de ingreso. Revísalos y apruébalos (o recházalos con la razón) en la app.`, `${where}: the ID and proof of income are both in. Review and approve them (or reject them with a reason) in the app.`], "/#tours&offer=" + encodeURIComponent(d.offer_id), "offer-docs");
}
// v39 (6:16 PM): lighter notice for each single upload while the other document is still missing.
async function tellSellersDocSlot(d: any, slot: string, missing: string[]) {
  const where = await streetFor(d.listing_id);
  const lbl = (k: string): [string, string] => k === "ID" ? ["Identificación", "ID"] : ["Comprobantes de ingreso", "Proof of income"];
  const up = lbl(slot), miss = missing.map(lbl);
  await tellSellers(d, [`📎 Se subió ${up[0]}`, `📎 ${up[1]} uploaded`], [`Se subió ${up[0]} para ${where}${miss.length ? " — falta " + miss.map(m => m[0]).join(" y ") : ""}. Te avisamos cuando estén los dos para revisarlos.`, `${up[1]} was uploaded for ${where}${miss.length ? " — still missing: " + miss.map(m => m[1]).join(" and ") : ""}. We will let you know when both are in for review.`], "/#tours&offer=" + encodeURIComponent(d.offer_id), "offer-slot");
}
async function offerDocsReject(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, p, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (role !== "SELLER" && role !== "ADMIN") throw new HttpErr(403, "forbidden");
  if (!p.docsUploadedAt) throw new HttpErr(409, "no_docs", es(lang, "Todavía no se suben los documentos.", "The documents are not uploaded yet."));
  if (p.docsApprovedAt) throw new HttpErr(409, "already_approved", es(lang, "Los documentos ya fueron aprobados.", "The documents were already approved."));
  const note = String(b.note || "").trim().slice(0, 300);
  if (note.length < 3) throw new HttpErr(400, "need_reason", es(lang, "Escribe la razón para que el comprador sepa qué corregir.", "Write the reason so the buyer knows what to fix."));
  await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "DOCS_REJECTED", note });
  await db.from("offer_doc_deadlines").update({ docs_uploaded_at: null }).eq("offer_id", d.offer_id);
  const where = await streetFor(d.listing_id);
  await tellBuyerSide(d, ["↩️ El vendedor pidió corregir los documentos", "↩️ The seller asked to fix the documents"], [`${where}: ${note} Vuelve a subir la identificación y los comprobantes de ingreso (tienes 12 horas).`, `${where}: ${note} Upload the ID and proof of income again (you have 12 hours).`], "offer-docs-rej");
  return { ok: true };
}
// A document attached to a tour offer (uploaded by its client or agent) opens for that client, that agent, the home's seller(s) and Admin.
async function docOfferParty(me: any, d: any) {
  if (!d.listingId || !d.userId) return false;
  try {
    const { data: rows } = await db.from("offer_doc_deadlines").select("offer_id,agent_user_id,client_user_id,listing_id").eq("listing_id", d.listingId);
    const F = await offerFollowerMap((rows || []).map((r: any) => r.offer_id)); // v48: added clients are buyer-side parties too
    const party = (r: any, u: string) => r.agent_user_id === u || r.client_user_id === u || (F.get(r.offer_id) || []).some((x: any) => x.client_user_id === u);
    if (d.docType === "TOUR_FINAL_CONTRACT") {
      // Only the parties of the exact offer the contract was filed on (found through the step log).
      const E = await eventsFor(["OFFER_STEP"], (rows || []).map((r: any) => r.offer_id));
      const r = (rows || []).find((x: any) => (E.get(x.offer_id) || []).some((e: any) => e.step === "CONTRACT_DOC" && e.docId === d.id));
      if (!r) return false;
      if (party(r, me.id)) return true;
      return (await sellersFor(d.listingId)).some((u: any) => u.id === me.id) || (await isListingSeller(me, d.listingId));
    }
    let hit = (rows || []).filter((r: any) => party(r, d.userId));
    if (!hit.length && ["OFFER_ID", "OFFER_INCOME"].includes(d.docType)) { // v54: Admin uploaded it into a buyer's slot
      const E = await eventsFor(["OFFER_STEP"], (rows || []).map((r: any) => r.offer_id));
      hit = (rows || []).filter((r: any) => (E.get(r.offer_id) || []).some((e: any) => e.step === "DOC_SLOT" && e.docId === d.id));
    }
    if (!hit.length) return false;
    // v49 (Fernando): co-buyers share files: everyone on the buyer side of the offer (agent, main client, added clients) sees them.
    if (hit.some((r: any) => party(r, me.id))) return true;
    const sellers = await sellersFor(d.listingId);
    return sellers.some((u: any) => u.id === me.id);
  } catch (_) { return false; }
}
async function setOfferStatusEverywhere(offerId: string, status: string) {
  await db.from("offers").update({ status, updated_at: now() }).eq("id", offerId).not("status", "in", "(CLOSED,FELL_THROUGH)");
  const { value: kv } = await getKv();
  let changed = false;
  kv.offers = (kv.offers || []).map((o: any) => { if (o?.id === offerId && !TERMINAL_OFFER.has(String(o.status || "").toUpperCase())) { changed = true; return { ...o, status, updatedAt: now() }; } return o; });
  if (changed) await putKv(kv);
}
// v39: auto-void. Runs in the cron (drainTours) and lazily whenever offers are read, so the preview can test it.
async function voidExpired(rows: any[], bg = true) {
  const live = (rows || []).filter((r: any) => !r.invalidated_at);
  if (!live.length) return 0;
  const P = await pipelinesFor(live); let n = 0;
  for (const d of live) {
    const p = P.get(d.offer_id); if (!p || !p.voidDue || p.decision !== "PRE_APPROVED") continue;
    const at = now();
    const { data: claim } = await db.from("offer_doc_deadlines").update({ invalidated_at: at }).eq("offer_id", d.offer_id).is("invalidated_at", null).select("offer_id");
    if (!claim || !claim.length) continue;
    d.invalidated_at = at; n++;
    let prevStatus = "";
    try { const { data: so } = await db.from("offers").select("status").eq("id", d.offer_id).maybeSingle(); prevStatus = String(so?.status || "").toUpperCase(); } catch (_) { /* best effort: used only to restore the stage after an approved extension */ }
    await logEvent("OFFER_STEP", d.offer_id, "legacy-system", { step: "VOID", reason: p.voidDue, prevStatus });
    await setOfferStatusEverywhere(d.offer_id, "INVALIDATED");
    if (bg) background(notifyVoid(d, p.voidDue)); else await notifyVoid(d, p.voidDue);
  }
  return n;
}
async function notifyVoid(d: any, reason: string) {
  try {
    const where = await streetFor(d.listing_id);
    const why: [string, string] = reason === "DEPOSIT" ? ["no se subió el comprobante del depósito de $1,000 dentro de 72 horas desde la pre-aprobación", "the $1,000 deposit proof was not uploaded within 72 hours of the pre-approval"] : ["no se subieron los documentos dentro de 12 horas desde la pre-aprobación", "the documents were not uploaded within 12 hours of the pre-approval"];
    const title: [string, string] = ["❌ Oferta anulada (vencida)", "❌ Offer voided (expired)"];
    const body: [string, string] = [`${where}: la oferta se anuló automáticamente porque ${why[0]}. El agente puede pedirle más tiempo al dueño (si lo aprueba, la oferta vuelve donde estaba), reanudarla (revisarla y volver a enviarla) o eliminarla.`, `${where}: the offer was voided automatically because ${why[1]}. The agent can ask the owner for more time (if approved, the offer goes back to where it was), resume it (review and re-send it) or delete it.`];
    await tellBuyerSide(d, title, body, "offer-void");
    const mode = await toursMode();
    const { data: us } = await db.from("app_users").select("id,email,preferred_lang").in("id", [d.agent_user_id, d.client_user_id].filter(Boolean));
    for (const u of us || []) {
      if (!(isLegacyTestEmail(u.email) || mode === "on")) continue; // test_only: email only legacytest accounts
      const l = u.preferred_lang === "en" ? "en" : "es", link = `${mode === "on" ? APP_URL : "https://legacy-showings-preview.vercel.app"}/#tours&offer=${encodeURIComponent(d.offer_id)}`;
      const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;padding:24px"><h2 style="color:#0b1f3a">${es(l, title[0], title[1])}</h2><p>${es(l, body[0], body[1])}</p><p><a href="${link}" style="background:#0b1f3a;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px">${es(l, "Abrir la oferta", "Open the offer")}</a></p></div>`;
      try { await sendMail(u.email, es(l, "Oferta anulada (vencida) · Legacy - Owner Finance", "Offer voided (expired) · Legacy - Owner Finance"), html); } catch (e) { console.error("void mail failed", (e as Error).message); }
    }
  } catch (e) { console.error("void notify failed", (e as Error).message); }
}
async function offerResume(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, p, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (role !== "AGENT") throw new HttpErr(403, "forbidden", es(lang, "Solo el agente puede reanudar la oferta.", "Only the agent can resume the offer."));
  if (!p.invalidatedAt) throw new HttpErr(409, "not_void", es(lang, "Esta oferta no está anulada.", "This offer is not voided."));
  if (p.archivedAt) throw new HttpErr(409, "archived", es(lang, "Esta oferta fue eliminada.", "This offer was deleted."));
  const cents = (v: any) => Math.round(Number(v) * 100);
  const price = cents(b.offerPrice), down = cents(b.downPayment), monthly = cents(b.monthlyPayment);
  if (!(price > 0)) throw new HttpErr(400, "bad_price", es(lang, "Escribe el precio de la oferta.", "Enter the offer price."));
  if (!(down >= 0) || !(monthly >= 0)) throw new HttpErr(400, "bad_terms", es(lang, "Revisa el enganche y el pago mensual.", "Check the down payment and the monthly payment."));
  if (down > price) throw new HttpErr(400, "down_big", es(lang, "El enganche no puede ser mayor que el precio.", "The down payment cannot be more than the price."));
  const inspections = b.inspections === true || String(b.inspections).toUpperCase() === "YES";
  const notes = String(b.notes || "").trim().slice(0, 1000);
  await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "RESUME", prev: p.amount, offerPrice: price, downPayment: down, monthlyPayment: monthly, inspections, notes });
  await db.from("offer_doc_deadlines").update({ invalidated_at: null, docs_uploaded_at: null, due_at: new Date(Date.now() + TOUR_OFFER_DOC_HOURS * 3600e3).toISOString() }).eq("offer_id", d.offer_id);
  await db.from("offers").update({ offered_price: price, down_payment: down, monthly_payment: monthly, notes, status: "SUBMITTED", updated_at: now() }).eq("id", d.offer_id);
  const { value: kv } = await getKv(); let ch = false;
  kv.offers = (kv.offers || []).map((o: any) => { if (o?.id !== d.offer_id) return o; ch = true; return { ...o, offerPrice: price, downPayment: down, monthlyPayment: monthly, notes, inspections, status: "SUBMITTED", updatedAt: now(), resumedAt: now() }; });
  if (ch) await putKv(kv);
  await announceTourOffer(d, true);
  return { ok: true };
}
// ---------- Document-deadline extension: request (agent / client) and answer (owner / Admin) ----------
// No schema change: requests and answers are OFFER_STEP events in the same step log as every other offer step.
async function offerDocsExtRequest(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, p, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (role !== "AGENT" && role !== "CLIENT") throw new HttpErr(403, "forbidden", es(lang, "Solo el agente o el cliente de la oferta pueden pedir más tiempo.", "Only the offer's agent or client can ask for more time."));
  const hours = parseExtHours(b.hours);
  if (hours == null) throw new HttpErr(400, "bad_hours", es(lang, `Escribe un número entero de horas entre ${DOCS_EXT_MIN_HOURS} y ${DOCS_EXT_MAX_HOURS}.`, `Enter a whole number of hours between ${DOCS_EXT_MIN_HOURS} and ${DOCS_EXT_MAX_HOURS}.`));
  if (p.docsExt && p.docsExt.status === "OPEN") throw new HttpErr(409, "ext_pending", es(lang, "Ya hay una solicitud de más tiempo esperando la respuesta del dueño.", "There is already a request for more time waiting for the owner's answer."));
  if ((p.docsExtCount || 0) >= DOCS_EXT_MAX_PER_ROUND) throw new HttpErr(409, "ext_limit", es(lang, "Ya se pidió más tiempo el máximo de veces para esta oferta. Usa Reanudar oferta.", "More time was already requested the maximum number of times for this offer. Use Resume offer."));
  if (!docsExtEligible(p, Date.now())) throw new HttpErr(409, "ext_not_allowed", es(lang, "Ahora no se puede pedir más tiempo para los documentos en esta oferta. Si ya venció todo, usa Reanudar oferta.", "More time for the documents cannot be requested on this offer right now. If everything has expired, use Resume offer."));
  const note = String(b.note || "").trim().slice(0, 300);
  const n = p.docsExtCount || 0, round = ((await eventsFor(["OFFER_STEP"], [d.offer_id])).get(d.offer_id) || []).filter((e: any) => e.step === "RESUME").length;
  const { error: le } = await db.from("messages").insert({ id: `dxq-${d.offer_id}-${round}-${n}`, sender_id: me.id, receiver_id: LOG_RECEIVER, listing_id: d.offer_id, action_type: "OFFER_STEP", body: JSON.stringify({ step: "DOCS_EXT_REQUEST", hours, role, note }), created_at: now() });
  if (le && le.code === "23505") throw new HttpErr(409, "ext_pending", es(lang, "Ya hay una solicitud de más tiempo esperando la respuesta del dueño.", "There is already a request for more time waiting for the owner's answer."));
  if (le) throw new HttpErr(500, "db", le.message);
  const where = await streetFor(d.listing_id);
  const who: [string, string] = role === "AGENT" ? ["El agente", "The agent"] : ["El cliente", "The client"];
  const voided = !!p.invalidatedAt;
  await tellSellers(d, ["⏱️ Piden más tiempo para los documentos", "⏱️ More time requested for the documents"],
    [`${where}: ${who[0]} pide ${hours} ${hours === 1 ? "hora" : "horas"} más para subir los documentos${voided ? " (la oferta se anuló por el plazo de 12 horas; si lo apruebas vuelve a donde estaba, sin pedirte pre-aprobarla otra vez)" : ""}.${note ? " Nota: " + note : ""} Apruébalo o recházalo en la app.`,
     `${where}: ${who[1]} asks for ${hours} more ${hours === 1 ? "hour" : "hours"} to upload the documents${voided ? " (the offer was voided at the 12-hour limit; if you approve it goes back to where it was, with no new pre-approval needed)" : ""}.${note ? " Note: " + note : ""} Approve or decline it in the app.`],
    "/#tours&offer=" + encodeURIComponent(d.offer_id), "offer-docs-ext");
  return { ok: true, hours, pending: true };
}
async function offerDocsExtAnswer(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, p, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (role !== "SELLER" && role !== "ADMIN") throw new HttpErr(403, "forbidden", es(lang, "Solo el dueño de la casa o el administrador pueden responder.", "Only the home's owner or the admin can answer."));
  const decision = String(b.decision || "");
  if (decision !== "approve" && decision !== "reject") throw new HttpErr(400, "bad_decision", es(lang, "Elige aprobar o rechazar.", "Choose approve or decline."));
  if (!p.docsExt || p.docsExt.status !== "OPEN") throw new HttpErr(409, "no_request", es(lang, "No hay una solicitud de más tiempo esperando respuesta.", "There is no request for more time waiting for an answer."));
  const note = String(b.note || "").trim().slice(0, 300);
  const nowMs = Date.now(), approve = decision === "approve";
  const round = ((await eventsFor(["OFFER_STEP"], [d.offer_id])).get(d.offer_id) || []).filter((e: any) => e.step === "RESUME").length;
  const id = `dxa-${d.offer_id}-${round}-${(p.docsExtCount || 1) - 1}`;
  const where = await streetFor(d.listing_id);
  if (!approve) {
    const { error } = await db.from("messages").insert({ id, sender_id: me.id, receiver_id: LOG_RECEIVER, listing_id: d.offer_id, action_type: "OFFER_STEP", body: JSON.stringify({ step: "DOCS_EXT_REJECT", note }), created_at: now() });
    if (error && error.code === "23505") return { ok: true, already: true };
    if (error) throw new HttpErr(500, "db", error.message);
    await tellBuyerSide(d, ["❌ El dueño no aprobó más tiempo", "❌ The owner did not approve more time"], [`${where}: el plazo de los documentos no cambia.${note ? " " + note : ""}${p.invalidatedAt ? " Si quieres seguir, usa Reanudar oferta." : ""}`, `${where}: the document deadline does not change.${note ? " " + note : ""}${p.invalidatedAt ? " To keep going, use Resume offer." : ""}`], "offer-docs-ext-no");
    return { ok: true, approved: false };
  }
  if (p.docsUploadedAt || p.docsApprovedAt) throw new HttpErr(409, "docs_in", es(lang, "Los documentos ya se subieron. No hace falta más tiempo.", "The documents are already uploaded. No more time is needed."));
  if (p.invalidatedAt && (p.voidReason !== "DOCS" || (p.depositDueAt && !p.depositProofAt && nowMs > new Date(p.depositDueAt).getTime()))) throw new HttpErr(409, "ext_not_allowed", es(lang, "Esta oferta ya no se puede reactivar con más tiempo. El agente puede usar Reanudar oferta.", "This offer can no longer be revived with more time. The agent can use Resume offer."));
  if (p.dead || p.archivedAt) throw new HttpErr(409, "closed", es(lang, "Esta oferta ya no está activa.", "This offer is no longer active."));
  const until = docsExtNewDue(p.invalidatedAt ? null : p.docsDueAt, nowMs, p.docsExt.hours);
  const revive = !!p.invalidatedAt;
  const { error } = await db.from("messages").insert({ id, sender_id: me.id, receiver_id: LOG_RECEIVER, listing_id: d.offer_id, action_type: "OFFER_STEP", body: JSON.stringify({ step: "DOCS_EXT_APPROVE", note, hours: p.docsExt.hours, until, revived: revive }), created_at: now() });
  if (error && error.code === "23505") return { ok: true, already: true };
  if (error) throw new HttpErr(500, "db", error.message);
  // Pre-approval is not touched: the decision and the 72 h deposit clock stay as they were.
  await db.from("offer_doc_deadlines").update({ due_at: until, ...(revive ? { invalidated_at: null } : {}) }).eq("offer_id", d.offer_id);
  if (revive) await restoreOfferStatus(d.offer_id);
  const hrs = p.docsExt.hours;
  await tellBuyerSide(d, ["✅ El dueño aprobó más tiempo", "✅ The owner approved more time"], [`${where}: ${hrs} ${hrs === 1 ? "hora" : "horas"} más. Nuevo plazo para los documentos: ${whenText("es", new Date(until))}.${revive ? " La oferta volvió a estar activa." : ""}`, `${where}: ${hrs} more ${hrs === 1 ? "hour" : "hours"}. New document deadline: ${whenText("en", new Date(until))}.${revive ? " The offer is active again." : ""}`], "offer-docs-ext-yes");
  return { ok: true, approved: true, until, revived: revive };
}
// An approved extension revives a voided offer at the stage it had before the void (status saved in the VOID step; "SUBMITTED" for older voids).
async function restoreOfferStatus(offerId: string) {
  const E = (await eventsFor(["OFFER_STEP"], [offerId])).get(offerId) || [];
  const v = [...E].reverse().find((e: any) => e.step === "VOID");
  const prev = String(v?.prevStatus || "").toUpperCase();
  const status = prev && !["INVALIDATED", "CLOSED", "FELL_THROUGH"].includes(prev) ? prev : "SUBMITTED";
  await db.from("offers").update({ status, updated_at: now() }).eq("id", offerId).eq("status", "INVALIDATED");
  const { value: kv } = await getKv(); let ch = false;
  kv.offers = (kv.offers || []).map((o: any) => { if (o?.id === offerId && String(o.status || "").toUpperCase() === "INVALIDATED") { ch = true; return { ...o, status, updatedAt: now() }; } return o; });
  if (ch) await putKv(kv);
}
async function offerArchive(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, p, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (role !== "AGENT") throw new HttpErr(403, "forbidden", es(lang, "Solo el agente puede eliminar la oferta.", "Only the agent can delete the offer."));
  if (!p.invalidatedAt && p.decision !== "DENIED") throw new HttpErr(409, "active", es(lang, "Solo se eliminan ofertas anuladas o negadas.", "Only voided or denied offers can be deleted."));
  if (!p.archivedAt) await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "ARCHIVE" }); // kept in the audit log; hidden for the agent
  return { ok: true };
}
// Runs every 5 minutes from the existing legacy-dispatch-alerts cron (drainAll).
async function drainTours() {
  if (!(await toursReady())) return { skipped: true };
  const n = Date.now(); let reminders = 0, prompts = 0, expired = 0, invalidated = 0;
  const { data: soon } = await db.from("showing_tours").select("*").eq("status", "ACCEPTED").is("reminder_sent_at", null).lte("starts_at", new Date(n + 30 * 60e3).toISOString()).gte("starts_at", new Date(n - 30 * 60e3).toISOString());
  for (const t of soon || []) {
    const { data: claim } = await db.from("showing_tours").update({ reminder_sent_at: now() }).eq("id", t.id).is("reminder_sent_at", null).select("id");
    if (!claim || !claim.length) continue;
    for (const u of [t.client_user_id, t.agent_user_id].filter(Boolean)) { const l = await userLang(u); await pushToUser(u, { title: es(l, "⏰ Tu cita empieza en 30 minutos", "⏰ Your showing starts in 30 minutes"), body: es(l, `${(t.listing_ids || []).length} casas · ${whenText(l, new Date(t.starts_at))}. Abre la ruta en la app.`, `${(t.listing_ids || []).length} homes · ${whenText(l, new Date(t.starts_at))}. Open the route in the app.`), url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-rem-" + t.id, lang: l }); }
    reminders++;
  }
  const { data: after } = await db.from("showing_tours").select("*").eq("status", "ACCEPTED").is("feedback_prompt_sent_at", null).lte("starts_at", new Date(n - 30 * 60e3).toISOString());
  for (const t of after || []) {
    const { data: claim } = await db.from("showing_tours").update({ feedback_prompt_sent_at: now() }).eq("id", t.id).is("feedback_prompt_sent_at", null).select("id");
    if (!claim || !claim.length) continue;
    const cl = await userLang(t.client_user_id);
    await pushToUser(t.client_user_id, { title: es(cl, "⭐ ¿Qué te parecieron las casas?", "⭐ How were the homes?"), body: es(cl, "Déjanos tus comentarios; le llegan al instante al equipo y al vendedor.", "Leave your feedback; it goes straight to the team and the seller."), url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-fbp-" + t.id, lang: cl });
    if (t.agent_user_id) { const al = await userLang(t.agent_user_id); await pushToUser(t.agent_user_id, { title: es(al, "📝 Comentarios u oferta", "📝 Feedback or offer"), body: es(al, "Para cada casa: deja tus comentarios o haz una oferta (una cosa o la otra).", "For each home: leave feedback or make an offer (one or the other)."), url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-fbpa-" + t.id, lang: al }); }
    prompts++;
  }
  const { data: stale } = await db.from("showing_tours").update({ status: "EXPIRED", updated_at: now() }).eq("status", "REQUESTED").lte("starts_at", new Date(n).toISOString()).select("id,client_user_id,starts_at");
  for (const t of stale || []) { const cl = await userLang(t.client_user_id); await pushToUser(t.client_user_id, { title: es(cl, "Tu cita no fue aceptada", "Your showing was not accepted"), body: es(cl, "Ningún agente la aceptó a tiempo. Llama al (405) 338-4124 o pide otra fecha.", "No agent accepted it in time. Call (405) 338-4124 or request another date."), url: "/#tours", tag: "tour-exp-" + t.id, lang: cl }); expired++; }
  const { data: liveOffers } = await db.from("offer_doc_deadlines").select("*").is("invalidated_at", null).gte("created_at", new Date(n - 120 * 864e5).toISOString()).limit(300);
  invalidated = await voidExpired(liveOffers || [], false);
  const warnings = await warnDeadlines(liveOffers || []).catch((e) => { console.error("deadline warnings failed", (e as Error).message); return 0; });
  const flow = await drainOfferFlow();
  return { reminders, prompts, expired, invalidated, warnings, fundsReminders: flow.reminders, thanks: flow.thanks };
}
function icsDate(d: Date) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); }
// v39 (9:58 PM): a home that closed (deal closed in the showing flow, or listing Sold) leaves every upcoming showing.
// - The buyer's own upcoming showings with that home are cancelled ("Cliente compró <street>"); agent + client are notified.
// - Other clients' upcoming showings drop that home from the route (cancelled only if it was the only home); their agent is notified.
// In test_only only legacytest clients' showings are touched, and pushes only reach legacytest accounts (pushToUser rules).
// Rows are only updated (status / listing_ids); nothing is deleted. Runs after a close and lazily on tour_list (self-healing).
async function closedHomesFor(listingIds: string[]) {
  const out = new Map<string, { buyers: Set<string>; at: string | null }>();
  const ids = [...new Set(listingIds.map(String))]; if (!ids.length) return out;
  const L = await tourListings(ids);
  for (const [id, l] of L) if (["SOLD", "CLOSED"].includes(String(l.status || "").toUpperCase())) out.set(id, { buyers: new Set(), at: null });
  const { data: flows } = await db.from("offer_doc_deadlines").select("offer_id,listing_id,client_user_id").in("listing_id", ids);
  if (flows && flows.length) {
    const EV = await eventsFor(["OFFER_STEP"], flows.map((f: any) => f.offer_id));
    for (const f of flows) {
      const evs = EV.get(f.offer_id) || []; let ri = -1; evs.forEach((e: any, i: number) => { if (e.step === "RESUME") ri = i; });
      const closed = evs.slice(ri + 1).find((e: any) => e.step === "DEAL_CLOSED"); if (!closed) continue;
      const cur = out.get(f.listing_id) || { buyers: new Set<string>(), at: closed.at };
      if (f.client_user_id) cur.buyers.add(f.client_user_id); out.set(f.listing_id, cur);
    }
  }
  return out;
}
async function sweepClosedHomeTours(tours: any[]) {
  try {
    const nowMs = Date.now();
    // v39 E2E fix: also the buyer's showing that already happened (still "Confirmada") is closed out as Terminada.
    const up = (tours || []).filter((t: any) => (t.listing_ids || []).length && (["REQUESTED", "ACCEPTED"].includes(String(t.status || "").toUpperCase()) && new Date(t.starts_at).getTime() > nowMs || String(t.status || "").toUpperCase() === "ACCEPTED" && new Date(t.starts_at).getTime() <= nowMs));
    if (!up.length) return 0;
    const C = await closedHomesFor(up.flatMap((t: any) => (t.listing_ids || []).map(String)));
    if (!C.size) return 0;
    const mode = await toursMode();
    const cids = [...new Set(up.map((t: any) => t.client_user_id).filter(Boolean))];
    const { data: cu } = cids.length ? await db.from("app_users").select("id,email,name").in("id", cids) : { data: [] as any[] };
    const CU = new Map((cu || []).map((u: any) => [u.id, u]));
    const L = await tourListings([...C.keys()]);
    const street = (id: string) => String(L.get(id)?.address || "").split(",")[0].trim() || "—";
    let changed = 0;
    for (const t of up) {
      const route = (t.listing_ids || []).map(String);
      const hit = route.filter((id: string) => C.has(id)); if (!hit.length) continue;
      const client: any = CU.get(t.client_user_id);
      if (mode !== "on" && !isLegacyTestEmail(client?.email)) continue; // test_only: real clients' showings are never touched
      const bought = hit.filter((id: string) => C.get(id)!.buyers.has(t.client_user_id));
      const rest = route.filter((id: string) => !C.has(id));
      const ts = now();
      if (new Date(t.starts_at).getTime() <= nowMs) { // past showing: only the buyer's, marked done silently
        if (!bought.length) continue;
        const { data: upd } = await db.from("showing_tours").update({ status: "COMPLETED", updated_at: ts }).eq("id", t.id).eq("status", "ACCEPTED").select("id");
        if (upd && upd.length) { t.status = "COMPLETED"; changed++; try { await logEvent("TOUR_AUTO_DONE", t.id, LOG_RECEIVER, { homes: bought, by: "system" }); } catch (_) { /* log only */ } }
        continue;
      }
      if (bought.length || !rest.length) {
        const reason = bought.length ? `CANCEL:PURCHASED|${street(bought[0])}` : `CANCEL:HOME_SOLD|${street(hit[0])}`;
        const { data: upd } = await db.from("showing_tours").update({ status: "CANCELLED", decline_reason: reason, updated_at: ts }).eq("id", t.id).in("status", ["REQUESTED", "ACCEPTED"]).select("id");
        if (!upd || !upd.length) continue;
        t.status = "CANCELLED"; t.decline_reason = reason; changed++;
        try { await logEvent("TOUR_AUTO_CANCEL", t.id, LOG_RECEIVER, { reason, homes: hit, by: "system" }); } catch (_) { /* log only */ }
        const to = [t.agent_user_id, bought.length ? t.client_user_id : null].filter(Boolean) as string[];
        for (const u of to) {
          const ul = await userLang(u);
          background(pushToUser(u, {
            title: es(ul, `❌ Cita cancelada automáticamente${client?.name ? " · " + client.name : ""}`, `❌ Showing cancelled automatically${client?.name ? " · " + client.name : ""}`),
            body: bought.length ? es(ul, `El cliente compró ${street(bought[0])}. La cita del ${whenText(ul, new Date(t.starts_at))} se canceló.`, `The client bought ${street(bought[0])}. The showing on ${whenText(ul, new Date(t.starts_at))} was cancelled.`)
              : es(ul, `${street(hit[0])} se vendió y era la única casa de la cita del ${whenText(ul, new Date(t.starts_at))}.`, `${street(hit[0])} sold and was the only home of the showing on ${whenText(ul, new Date(t.starts_at))}.`),
            url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-auto-" + t.id, lang: ul,
          }));
        }
      } else {
        const { data: upd } = await db.from("showing_tours").update({ listing_ids: rest, updated_at: ts }).eq("id", t.id).in("status", ["REQUESTED", "ACCEPTED"]).eq("updated_at", t.updated_at).select("id");
        if (!upd || !upd.length) continue;
        t.listing_ids = rest; t.updated_at = ts; changed++;
        try { await logEvent("TOUR_HOME_DROPPED", t.id, LOG_RECEIVER, { homes: hit, by: "system" }); } catch (_) { /* log only */ }
        if (t.agent_user_id) {
          const ul = await userLang(t.agent_user_id);
          const names = hit.map(street).join(", ");
          background(pushToUser(t.agent_user_id, {
            title: es(ul, `🏠 Casa quitada de la ruta${client?.name ? " · " + client.name : ""}`, `🏠 Home removed from the route${client?.name ? " · " + client.name : ""}`),
            body: es(ul, `${names} ya se vendió. La cita del ${whenText(ul, new Date(t.starts_at))} sigue con ${rest.length} ${rest.length === 1 ? "casa" : "casas"}.`, `${names} already sold. The showing on ${whenText(ul, new Date(t.starts_at))} continues with ${rest.length} ${rest.length === 1 ? "home" : "homes"}.`),
            url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-drop-" + t.id, lang: ul,
          }));
        }
      }
    }
    return changed;
  } catch (e) { console.warn("closed-home sweep failed", (e as Error).message); return 0; }
}
let sweptAllAt = 0;
async function sweepToursForListing(listingId: string) {
  const { data } = await db.from("showing_tours").select("*").in("status", ["REQUESTED", "ACCEPTED"]).gte("starts_at", new Date(Date.now() - 60 * 86400000).toISOString()).contains("listing_ids", [listingId]);
  return sweepClosedHomeTours(data || []);
}
async function tourList(me: any, lang: string) {
  if (!(await toursReady())) return { unavailable: true, tours: [], open: [] };
  const mode = await toursMode();
  const { value: kv } = await getKv();
  const isAdm = isAdminRow(me);
  const goodAgent = agentInGoodStanding(me, kv);
  const allowed = isAdm || await tourAllowedUser(me);
  let mine: any[] = [];
  if (isAdm) { const { data } = await db.from("showing_tours").select("*").order("starts_at", { ascending: false }).limit(200); mine = data || []; }
  else {
    const { data } = await db.from("showing_tours").select("*").or(`client_user_id.eq.${me.id},agent_user_id.eq.${me.id}`).order("starts_at", { ascending: false }).limit(100);
    mine = data || [];
  }
  await sweepClosedHomeTours(mine); // v39 (9:58 PM)
  if (!sweptAllAt || Date.now() - sweptAllAt > 60e3) { sweptAllAt = Date.now(); const { data: allUp } = await db.from("showing_tours").select("*").in("status", ["REQUESTED", "ACCEPTED"]).gte("starts_at", now()).limit(300); if (await sweepClosedHomeTours(allUp || [])) { const { data: again } = await db.from("showing_tours").select("*").in("id", mine.map((t: any) => t.id)); const A = new Map((again || []).map((x: any) => [x.id, x])); mine = mine.map((t: any) => A.get(t.id) || t); } }
  let open: any[] = [];
  if (goodAgent && allowed) {
    const { data } = await db.from("showing_tours").select("id,starts_at,tour_day,listing_ids,status,created_at").eq("status", "REQUESTED").is("agent_user_id", null).gte("starts_at", now()).order("starts_at", { ascending: true }).limit(50);
    open = data || [];
    {
      const cids = (await db.from("showing_tours").select("id,client_user_id").in("id", open.map((t: any) => t.id))).data || [];
      const { data: cu } = cids.length ? await db.from("app_users").select("id,email").in("id", cids.map((c: any) => c.client_user_id)) : { data: [] as any[] };
      const testC = new Set((cu || []).filter((u: any) => isLegacyTestEmail(u.email)).map((u: any) => u.id));
      const okT = new Set(cids.filter((c: any) => testC.has(c.client_user_id)).map((c: any) => c.id));
      const meTestO = isLegacyTestEmail(me.email);
      open = open.filter((t: any) => isAdm || okT.has(t.id) === meTestO); // legacytest requests only for legacytest agents (and Admin), real ones never for them
    }
  }
  const allIds = [...mine, ...open].flatMap((t: any) => (t.listing_ids || []).map(String));
  const L = await tourListings(allIds);
  const CO = new Map((await companiesByIds([...new Set(allIds.map((id: string) => ownerCompanyIdOf(L.get(id))).filter(Boolean) as string[])])).map((c: any) => [c.id, c.name]));
  const homeOut = (id: string, full: boolean) => { const l = L.get(id); if (!l) return { id, missing: true }; const p = pointOf(l); return { id, address: full ? l.address : streetOnly(l.approx_location?.streetOnly || l.address), city: l.city, state: l.state || "OK", zip: full ? l.zip : "", status: l.status, photo: (Array.isArray(l.photo_urls) && l.photo_urls[0]) || l.photo_url || null, lat: p?.lat ?? null, lng: p?.lng ?? null }; };
  const userIds = [...new Set(mine.flatMap((t: any) => [t.client_user_id, t.agent_user_id]).filter(Boolean))];
  const { data: users } = userIds.length ? await db.from("app_users").select("id,email,name,phone,role,avatar_url,brokerage,agent_profile").in("id", userIds) : { data: [] as any[] };
  const U = new Map((users || []).map((u: any) => [u.id, u]));
  const tids = mine.map((t: any) => t.id);
  const [{ data: fbs }, { data: dls }] = tids.length ? await Promise.all([
    db.from("showing_tour_feedback").select("*").in("tour_id", tids),
    db.from("offer_doc_deadlines").select("*").in("tour_id", tids),
  ]) : [{ data: [] as any[] }, { data: [] as any[] }];
  const PE = await eventsFor(["TOUR_PROPOSAL", "TOUR_PROPOSAL_DONE"], tids);
  await voidExpired(dls || []);
  const PL = await pipelinesFor(dls || []);
  const liveOf = (tid: string) => (dls || []).filter((d: any) => d.tour_id === tid && !PL.get(d.offer_id)?.dead).length;
  const deadTours = mine.filter((t: any) => tourIsDead(t, liveOf(t.id)));
  const deadTourIds = new Set(deadTours.map((t: any) => t.id));
  const tours = mine.filter((t: any) => !deadTourIds.has(t.id)).map((t: any) => {
    const role = isAdm ? "ADMIN" : t.client_user_id === me.id ? "CLIENT" : "AGENT";
    const ids = (t.listing_ids || []).map(String);
    const start = new Date(t.starts_at), end = new Date(start.getTime() + Math.max(1, ids.length) * 30 * 60e3);
    const homes = ids.map((id: string) => homeOut(id, true));
    const cU = U.get(t.client_user_id), aU = t.agent_user_id ? U.get(t.agent_user_id) : null;
    const showClient = role === "ADMIN" || (role === "AGENT");
    const title = es(lang, `Cita para ver ${ids.length} ${ids.length === 1 ? "casa" : "casas"} · Legacy - Owner Finance`, `Showing: ${ids.length} ${ids.length === 1 ? "home" : "homes"} · Legacy - Owner Finance`);
    const details = homes.map((h: any, i: number) => `${i + 1}. ${h.address || ""}, ${h.city || ""}`).join("\n");
    const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${icsDate(start)}/${icsDate(end)}&details=${encodeURIComponent(details + "\n" + APP_URL + "/#tours")}&location=${encodeURIComponent(homes[0] ? `${homes[0].address}, ${homes[0].city}, OK` : "Oklahoma")}`;
    return {
      id: t.id, role, status: t.status, direct: !!t.direct, declineReason: String(t.decline_reason || "").startsWith("CANCEL:") || String(t.decline_reason || "").startsWith("MERGED:") ? "" : (t.decline_reason || ""), cancelReason: cancelReasonOf(t.decline_reason), mergedInto: String(t.decline_reason || "").startsWith("MERGED:") ? String(t.decline_reason).slice(7) : null, startsAt: t.starts_at, endsAt: end.toISOString(), day: t.tour_day, notes: t.notes || "",
      homes, routeKm: routeKm(ids, L), acceptedAt: t.accepted_at,
      client: showClient && cU ? { id: cU.id, name: cU.name, phone: cU.phone, email: cU.email } : role === "CLIENT" ? { id: me.id } : null,
      agent: aU ? agentCard(aU, kv) : null,
      feedbackDue: (t.status === "ACCEPTED" || t.status === "COMPLETED") && Date.now() >= start.getTime(),
      feedback: (fbs || []).filter((f: any) => f.tour_id === t.id && (role === "ADMIN" || f.author_user_id === me.id)).map((f: any) => ({ id: f.id, listingId: f.listing_id, authorRole: f.author_role, rating: f.rating, interest: f.interest, comments: f.comments, sellerFlag: f.seller_flag, createdAt: f.created_at })),
      offers: (dls || []).filter((d: any) => d.tour_id === t.id && !PL.get(d.offer_id)?.dead).map((d: any) => { const raw = PL.get(d.offer_id) || null; const pipe = role === "CLIENT" ? clientPipeline(raw) : raw; return { offerId: d.offer_id, listingId: d.listing_id, dueAt: d.due_at, docsUploadedAt: d.docs_uploaded_at, invalidatedAt: d.invalidated_at, pipeline: pipe ? { ...pipe, owner: listingSellerOwner(L.get(d.listing_id), CO) } : pipe }; }),
      proposal: (() => { const last = proposalsState(PE.get(t.id) || []).pending; return last && ["REQUESTED", "ACCEPTED"].includes(t.status) ? { pid: last.pid, startsAt: last.startsAt, note: last.note || "", at: last.at, by: "CLIENT", from: last.from || t.starts_at } : null; })(),
      calendar: { google: gcal, icsTitle: title, icsDetails: details },
    };
  });
  const openOut = open.map((t: any) => ({ id: t.id, startsAt: t.starts_at, count: (t.listing_ids || []).length, homes: (t.listing_ids || []).map((id: string) => homeOut(String(id), false)) }));
  // Sellers (company members) see client/agent feedback on their own homes.
  let sellerFeedback: any[] = [];
  if (isInvestorRow(me)) {
    const cos = await myCompanyIds(me);
    if (cos.size) {
      const { data: hs0 } = await db.from("listings").select("id,address,city,company_id").in("company_id", [...cos]);
      const hs: any[] = [...(hs0 || [])];
      if (cos.has(DEFAULT_SELLER_COMPANY_ID)) { const { data: un } = await db.from("listings").select("id,address,city,company_id").is("company_id", null).is("investor_id", null); hs.push(...(un || [])); }
      const hid = hs.map((h: any) => h.id);
      if (hid.length) { const { data } = await db.from("showing_tour_feedback").select("*").in("listing_id", hid).order("created_at", { ascending: false }).limit(100); const HM = new Map((hs || []).map((h: any) => [h.id, h])); let fr0: any[] = data || []; if (!isAdm && !isLegacyTestEmail(me.email)) { const T = await testUserIds(fr0.map((f: any) => f.author_user_id)); fr0 = fr0.filter((f: any) => !T.has(f.author_user_id)); } sellerFeedback = fr0.map((f: any) => ({ listingId: f.listing_id, address: streetOnly((HM.get(f.listing_id) as any)?.address), city: (HM.get(f.listing_id) as any)?.city, authorRole: f.author_role, rating: f.rating, interest: f.interest, comments: f.comments, createdAt: f.created_at })); }
    }
  }
  const conn = me.role === "BUYER" ? await connectedAgentRow(me.id, kv) : null;
  const so = allowed || isInvestorRow(me) ? await sellerOffersFor(me, true) : [];
  // Ids of dead offers this account could see, so legacy offer lists (Admin, Mi cuenta) hide them too.
  const deadOfferIds = [...new Set([...(dls || []).filter((d: any) => PL.get(d.offer_id)?.dead).map((d: any) => d.offer_id), ...so.filter((x: any) => x.dead).map((x: any) => x.offerId)])];
  if (isAdm) { const { data: allD } = await db.from("offer_doc_deadlines").select("*").order("created_at", { ascending: false }).limit(300); const PA = await pipelinesFor(allD || []); (allD || []).forEach((d: any) => { if (PA.get(d.offer_id)?.dead && !deadOfferIds.includes(d.offer_id)) deadOfferIds.push(d.offer_id); }); }
  const archive = isAdm ? [
    ...so.filter((x: any) => x.dead).map((x: any) => ({ kind: "OFFER", id: x.offerId, address: x.address, city: x.city, reason: x.dead, at: x.archivedAt || x.decisionAt || x.invalidatedAt || x.offerAt })),
    ...deadTours.slice(0, 60).map((t: any) => { const h = homeOut(String((t.listing_ids || [])[0] || ""), false); return { kind: "SHOWING", id: t.id, address: h.address || "", city: h.city || "", reason: String(t.decline_reason || "").startsWith("MERGED:") ? "MERGED" : String(t.status || "").toUpperCase() === "REQUESTED" ? "EXPIRED" : t.status, at: t.starts_at, homes: (t.listing_ids || []).length }; }),
  ].sort((a: any, b: any) => String(b.at || "").localeCompare(String(a.at || ""))) : undefined;
  return { ok: true, mode, deadOfferIds, archive, hiddenShowings: deadTours.length, maxPerRequest: conn ? TOUR_MAX_DIRECT : TOUR_MAX_PER_REQUEST, offerHours: TOUR_OFFER_DOC_HOURS, connectedAgent: conn ? agentCard(conn, kv) : null, canRequest: (me.role === "BUYER" || isAdm) && allowed, canAccept: goodAgent && allowed, tours, open: openOut, sellerFeedback, sellerOffers: so.filter((x: any) => !x.dead), depositAmount: DEPOSIT_AMOUNT, ...(await offerClientsPayload(me, isAdm, tours)) };
}
// ---------- v39c: event log (existing `messages` table, receiver "legacy-log", never shown to anyone) ----------
// Used for agent time proposals and the offer pipeline, so no schema change is needed.
const LOG_RECEIVER = "legacy-log";
async function logEvent(kind: string, refId: string, actorId: string, body: any) {
  const { error } = await db.from("messages").insert({ id: uid(), sender_id: actorId, receiver_id: LOG_RECEIVER, listing_id: refId, action_type: kind, body: JSON.stringify(body || {}), created_at: now() });
  if (error) throw new HttpErr(500, "db", error.message);
}
async function eventsFor(kinds: string[], refIds: string[]) {
  const m = new Map<string, any[]>();
  if (!refIds.length) return m;
  const { data } = await db.from("messages").select("id,sender_id,listing_id,action_type,body,created_at").eq("receiver_id", LOG_RECEIVER).in("action_type", kinds).in("listing_id", [...new Set(refIds)]).order("created_at", { ascending: true }).limit(2000);
  for (const r of data || []) { let b: any = {}; try { b = JSON.parse(r.body || "{}"); } catch { /* ignore */ } const arr = m.get(r.listing_id) || []; arr.push({ kind: r.action_type, by: r.sender_id, at: r.created_at, ...b }); m.set(r.listing_id, arr); }
  return m;
}
// In-app notice in the person's Messages (existing confirmation mechanism), only for users allowed by the rollout gate.
async function noticeTo(userId: string, listingId: string | null, kind: "OFFER_CONFIRMATION" | "SHOWING_CONFIRMATION", body: string, id?: string) {
  try {
    const { data: u } = await db.from("app_users").select("id,email,role").eq("id", userId).maybeSingle();
    if (!u || !(isAdminRow(u) || await tourAllowedUser(u))) return;
    await db.from("messages").insert({ id: id || uid(), sender_id: "legacy-system", receiver_id: userId, listing_id: listingId, action_type: kind, body: body.slice(0, 4000), created_at: now() });
  } catch (e) { console.error("notice failed", (e as Error).message); }
}
// ---------- agent calendar conflicts (in-app showings; external calendars are not connected yet) ----------
const SLOT_MIN = 30;
async function agentBusy(agentId: string, start: Date, homes: number, exceptClientId: string | null, exceptTourId: string | null) {
  const end = start.getTime() + Math.max(1, homes) * SLOT_MIN * 60e3;
  const { data } = await db.from("showing_tours").select("id,client_user_id,starts_at,listing_ids").eq("agent_user_id", agentId).eq("status", "ACCEPTED").gte("starts_at", new Date(start.getTime() - 16 * 3600e3).toISOString()).lte("starts_at", new Date(end).toISOString());
  return (data || []).find((t: any) => {
    if (t.id === exceptTourId || (exceptClientId && t.client_user_id === exceptClientId)) return false;
    const s = new Date(t.starts_at).getTime(), e = s + Math.max(1, (t.listing_ids || []).length) * SLOT_MIN * 60e3;
    return s < end && start.getTime() < e;
  }) || null;
}
function busyMsg(lang: string) { return es(lang, "Tu agente ya tiene una cita a esa hora. Comunícate con él para coordinar otro horario.", "Your agent already has a showing at that time. Contact them to set up another time."); }
// ---------- v39 (Fernando 2:39 PM): only the CLIENT changes the date/time; the agent approves or declines ----------
// Old agent-made proposals (no `by`) are ignored. Nothing changes and the seller hears nothing until the agent approves.
// v39 (4:51 PM): one pending request per showing. A newer client request supersedes the older open ones
// (TOUR_PROPOSAL_DONE {superseded:true, pid}); their agent notice is marked resolved. A DONE without pid closes everything before it.
function proposalsState(ev: any[]) {
  const open: any[] = [];
  for (const e of ev || []) {
    if (e.kind === "TOUR_PROPOSAL") { if (e.by === "CLIENT") open.push({ ...e, pid: e.pid || "at:" + e.at }); }
    else if (e.kind === "TOUR_PROPOSAL_DONE") {
      if (e.pid) { const i = open.findIndex((x: any) => x.pid === e.pid); if (i >= 0) open.splice(i, 1); }
      else open.length = 0;
    }
  }
  return { pending: open.length ? open[open.length - 1] : null, stale: open.slice(0, -1) };
}
const propNoticeId = (pid: string) => "tour-prop-notice:" + pid;
async function resolveProposalNotice(pid: string | undefined, prefix: string) {
  if (!pid || pid.startsWith("at:")) return;
  try {
    const id = propNoticeId(pid);
    const { data } = await db.from("messages").select("id,body").eq("id", id).maybeSingle();
    if (!data || String(data.body || "").startsWith(prefix)) return;
    await db.from("messages").update({ body: (prefix + " " + String(data.body || "")).slice(0, 4000), read_at: now() }).eq("id", id);
  } catch (e) { console.error("resolve notice failed", (e as Error).message); }
}
async function supersedeStale(tourId: string, actorId: string, stale: any[], byPid: string | null) {
  for (const e of stale) {
    await logEvent("TOUR_PROPOSAL_DONE", tourId, actorId, { superseded: true, pid: e.pid, supersededBy: byPid, startsAt: e.startsAt, from: e.from || null });
    await resolveProposalNotice(e.pid, "⏭️ [Reemplazada por una solicitud más reciente / Replaced by a newer request]");
  }
}
async function pendingProposal(tourId: string, actorId?: string) {
  const ev = (await eventsFor(["TOUR_PROPOSAL", "TOUR_PROPOSAL_DONE"], [tourId])).get(tourId) || [];
  const st = proposalsState(ev);
  if (actorId && st.stale.length) await supersedeStale(tourId, actorId, st.stale, st.pending ? st.pending.pid || null : null);
  return st.pending;
}
function agentChangeMsg(lang: string) { return es(lang, "Para cambiar la cita, comunícate con el cliente; solo el cliente puede cambiar la hora.", "To change the showing, contact the client; only the client can change the time."); }
async function tourPropose(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { t, role } = await tourOwnOrThrow(me, String(b.tourId || ""), lang);
  if (role === "AGENT") throw new HttpErr(403, "client_only", agentChangeMsg(lang));
  if (role !== "CLIENT") throw new HttpErr(403, "forbidden");
  if (!t.agent_user_id || !(t.status === "ACCEPTED" || (t.status === "REQUESTED" && t.direct))) throw new HttpErr(400, "closed", es(lang, "Esta cita ya no se puede modificar.", "This showing can no longer be changed."));
  if (Date.now() > new Date(t.starts_at).getTime()) throw new HttpErr(400, "closed", es(lang, "Esta cita ya empezó.", "This showing already started."));
  const start = tourStartFrom(b.startsAt, lang);
  if (Math.abs(start.getTime() - new Date(t.starts_at).getTime()) < 60e3) throw new HttpErr(400, "same_time", es(lang, "Elige una fecha u hora diferente.", "Pick a different date or time."));
  if (await agentBusy(t.agent_user_id, start, (t.listing_ids || []).length, t.client_user_id, t.id)) throw new HttpErr(409, "agent_busy", busyMsg(lang));
  const note = String(b.note || "").trim().slice(0, 300);
  const pid = uid();
  await logEvent("TOUR_PROPOSAL", t.id, me.id, { pid, startsAt: start.toISOString(), note, by: "CLIENT", from: t.starts_at });
  // Close every older open request (also covers two requests racing): only the newest stays pending.
  await pendingProposal(t.id, me.id);
  const al = await userLang(t.agent_user_id), whenA = whenText(al, start).replace(/\.$/, ""), wasA = whenText(al, new Date(t.starts_at)).replace(/\.$/, "");
  const text = es(al, `Cambio de cita solicitado por el cliente: ${whenA} (ahora: ${wasA}).${note ? " " + note : ""} Ábrela en Citas para aprobarlo o rechazarlo.`, `Showing change requested by the client: ${whenA} (now: ${wasA}).${note ? " " + note : ""} Open it in Showings to approve or decline.`);
  background(pushToUser(t.agent_user_id, { title: es(al, "📅 Cambio de cita solicitado", "📅 Showing change requested"), body: text, url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-prop-" + t.id, lang: al }));
  await noticeTo(t.agent_user_id, null, "SHOWING_CONFIRMATION", text, propNoticeId(pid));
  return { ok: true, pid, tour: (await tourList(me, lang)).tours.find((x: any) => x.id === t.id) || null };
}
async function tourProposalAnswer(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { t, role } = await tourOwnOrThrow(me, String(b.tourId || ""), lang);
  if (role !== "AGENT" && role !== "ADMIN") throw new HttpErr(403, "forbidden", es(lang, "Solo el agente aprueba el cambio.", "Only the agent approves the change."));
  const p = await pendingProposal(t.id, me.id);
  if (!p) throw new HttpErr(409, "no_proposal", es(lang, "Ya no hay un cambio pendiente.", "There is no pending change."));
  // The agent can only answer the most recent request; an older one (superseded) is refused.
  if (b.pid && p.pid && String(b.pid) !== String(p.pid)) throw new HttpErr(409, "superseded", es(lang, "El cliente mandó una solicitud más reciente. Revisa la nueva hora.", "The client sent a newer request. Check the new time."));
  if (!["REQUESTED", "ACCEPTED"].includes(t.status)) throw new HttpErr(400, "closed", es(lang, "Esta cita ya no se puede modificar.", "This showing can no longer be changed."));
  const accept = b.accept !== false;
  const start = new Date(p.startsAt), oldStart = new Date(t.starts_at);
  if (accept) {
    if (start.getTime() < Date.now() + 15 * 60e3) throw new HttpErr(400, "too_late", es(lang, "Ese horario ya pasó. Pídele al cliente otra hora.", "That time has passed. Ask the client for another time."));
    if (t.agent_user_id && await agentBusy(t.agent_user_id, start, (t.listing_ids || []).length, t.client_user_id, t.id)) throw new HttpErr(409, "agent_busy_self", es(lang, "Ya tienes otra cita a esa hora. Rechaza el cambio o comunícate con el cliente.", "You already have another showing at that time. Decline the change or contact the client."));
    const ts = now();
    // New time: the 30-minute reminder and the feedback prompt are re-armed; calendar links are built from starts_at.
    const { error } = await db.from("showing_tours").update({ starts_at: start.toISOString(), tour_day: chicagoDayOf(start), status: "ACCEPTED", accepted_at: t.accepted_at || ts, reminder_sent_at: null, feedback_prompt_sent_at: null, updated_at: ts }).eq("id", t.id).in("status", ["REQUESTED", "ACCEPTED"]);
    if (error) throw new HttpErr(500, "db", error.message);
  }
  await logEvent("TOUR_PROPOSAL_DONE", t.id, me.id, { pid: p.pid || null, accepted: accept, startsAt: p.startsAt, from: oldStart.toISOString() });
  await resolveProposalNotice(p.pid, accept ? "✅ [Aprobada / Approved]" : "✕ [Rechazada / Declined]");
  const cl = await userLang(t.client_user_id);
  const cText = accept ? es(cl, `Tu agente aprobó el cambio. Nueva fecha y hora: ${whenText(cl, start)}`, `Your agent approved the change. New date and time: ${whenText(cl, start)}`) : es(cl, `Tu agente no aprobó el cambio; la cita sigue el ${whenText(cl, oldStart)}`, `Your agent did not approve the change; the showing stays on ${whenText(cl, oldStart)}`);
  background(pushToUser(t.client_user_id, { title: accept ? es(cl, "✅ Cambio de cita aprobado", "✅ Showing change approved") : es(cl, "Cambio de cita no aprobado", "Showing change not approved"), body: cText, url: "/#tours&tour=" + encodeURIComponent(t.id), tag: "tour-propd-" + t.id, lang: cl }));
  background(noticeTo(t.client_user_id, null, "SHOWING_CONFIRMATION", cText));
  let sellersNotified = 0;
  if (accept) sellersNotified = await notifyShowingMoved(t, oldStart, start);
  return { ok: true, sellersNotified, tour: (await tourList(me, lang)).tours.find((x: any) => x.id === t.id) || null };
}
// After the agent approves: the seller(s) of each home (legacytest only while test_only; Admin when a home has none).
async function notifyShowingMoved(t: any, oldStart: Date, start: Date) {
  let n = 0;
  try {
    const ids = (t.listing_ids || []).map(String);
    const L = await tourListings(ids);
    const to = new Map<string, string[]>();
    for (const id of ids) {
      const sellers = await sellersFor(id);
      const l = L.get(id); const street = [streetOnly(l?.approx_location?.streetOnly || l?.address), l?.city].filter(Boolean).join(", ");
      for (const u of await sellerTargets(sellers)) { if (u === t.agent_user_id || u === t.client_user_id) continue; to.set(u, [...(to.get(u) || []), street]); }
    }
    for (const [u, streets] of to) {
      const l = await userLang(u);
      const body = es(l, `Cita para ver ${streets.join(" · ")}: cambió del ${whenText(l, oldStart)} al ${whenText(l, start)}`, `Showing for ${streets.join(" · ")}: moved from ${whenText(l, oldStart)} to ${whenText(l, start)}`);
      background(pushToUser(u, { title: es(l, "🕒 Cambio de cita", "🕒 Showing time changed"), body: body.slice(0, 300), url: "/#tours", tag: "tour-moved-" + t.id, lang: l }));
      background(noticeTo(u, ids[0] || null, "SHOWING_CONFIRMATION", body));
      n++;
    }
  } catch (e) { console.error("showing moved notify failed", (e as Error).message); }
  return n;
}
// ---------- offer pipeline (tour offers) ----------
const OFFER_DEPOSIT_HOURS = 72, OFFER_OTHER_HOURS = 72, DEPOSIT_AMOUNT = 1000;
const MANUAL_STEPS = ["INSPECTIONS", "TRR", "CLOSING", "OPTION_FEE", "PAID"];
const OPTIONAL_STEPS = new Set(["INSPECTIONS", "TRR"]);
// v39 (Fernando 9:08 PM): clients never see step 7 'Get paid' (only the agent and the seller get paid). Clients get 6 steps.
function clientPipeline(p: any) {
  if (!p) return p;
  const { thanksAt: _t, ...rest } = p;
  return { ...rest, checklist: (p.checklist || []).filter((c: any) => c.key !== "PAID"), stepsTotal: 6 };
}
function checklistTextClient(lang: string) {
  return es(lang,
    "Próximos pasos:\n1) Entregar documentación (12 horas desde la pre-aprobación del dueño)\n2) Depósito de garantía $1,000.00 (72 horas desde la pre-aprobación)\n3) Coordinar inspecciones (si se elige)\n4) Negociar TRR (opcional)\n5) Coordinar cierre\n6) Depositar option fee / down payment",
    "Next steps:\n1) Deliver the documents (12 hours from the owner's pre-approval)\n2) $1,000.00 earnest deposit (72 hours from the pre-approval)\n3) Schedule inspections (if chosen)\n4) Negotiate TRR (optional)\n5) Coordinate closing\n6) Pay the option fee / down payment");
}
function checklistText(lang: string) {
  return es(lang,
    "Próximos pasos:\n1) Entregar documentación (12 horas desde la pre-aprobación del dueño)\n2) Depósito de garantía $1,000.00 (72 horas desde la pre-aprobación)\n3) Coordinar inspecciones (si se elige)\n4) Negociar TRR (opcional)\n5) Coordinar cierre\n6) Depositar option fee / down payment\n7) Get paid",
    "Next steps:\n1) Deliver the documents (12 hours from the owner's pre-approval)\n2) $1,000.00 earnest deposit (72 hours from the pre-approval)\n3) Schedule inspections (if chosen)\n4) Negotiate TRR (optional)\n5) Coordinate closing\n6) Pay the option fee / down payment\n7) Get paid");
}
function money(cents: any) { const v = Number(cents) / 100; return Number.isFinite(v) && v > 0 ? "$" + v.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) : ""; }
const VOID_GRACE_HOURS = 48; // auto-voided offers stay 48 h so the agent can still Reanudar / Eliminar
const DEAD_TABLE_STATUS = new Set(["FELL_THROUGH", "WITHDRAWN", "CANCELLED", "CANCELED", "DELETED", "EXPIRED", "DECLINED"]);
const DEAD_TOUR = new Set(["CANCELLED", "CANCELED", "DECLINED", "EXPIRED", "NO_SHOW"]);
function deadReasonOf(p: any, nowMs = Date.now()) {
  if (p.archivedAt) return "ARCHIVED";
  if (p.decision === "DENIED") return "DENIED";
  if (p.invalidatedAt && nowMs >= new Date(Math.max(new Date(p.invalidatedAt).getTime(), p.docsExt && p.docsExt.status === "OPEN" ? new Date(p.docsExt.requestedAt).getTime() : 0) + VOID_GRACE_HOURS * 3600e3).getTime()) return "VOIDED"; // an open extension request keeps the voided offer visible 48 h from the request
  if (DEAD_TABLE_STATUS.has(String(p.tableStatus || ""))) return p.tableStatus === "FELL_THROUGH" ? "FELL_THROUGH" : "WITHDRAWN";
  return null;
}
// A showing is dead when it was canceled / declined / expired / merged, or its time passed while still unanswered, and no live offer hangs on it.
function tourIsDead(t: any, liveOffers = 0, nowMs = Date.now()) {
  if (liveOffers > 0) return false;
  if (String(t.decline_reason || "").startsWith("MERGED:")) return true;
  if (DEAD_TOUR.has(String(t.status || "").toUpperCase())) return true;
  return String(t.status || "").toUpperCase() === "REQUESTED" && new Date(t.starts_at).getTime() < nowMs;
}
// ---------- Document-deadline extension (agent/client asks the owner for more time) ----------
// DOCS-EXT-BEGIN (pure helpers, unit-tested in docs-extension.test.js; keep free of db / network calls)
const DOCS_EXT_MIN_HOURS = 1, DOCS_EXT_MAX_HOURS = 72, DOCS_EXT_DEFAULT_HOURS = 6, DOCS_EXT_MAX_PER_ROUND = 3;
function parseExtHours(v: any): number | null {
  const n = Number(String(v ?? "").trim().replace(",", "."));
  if (!Number.isFinite(n) || n < DOCS_EXT_MIN_HOURS || n > DOCS_EXT_MAX_HOURS || Math.floor(n) !== n) return null;
  return n;
}
// Folds the DOCS_EXT_* events of the current round (events after the last RESUME) into the request history.
function foldDocsExt(evs: any[]) {
  const history: any[] = []; let until: string | null = null;
  for (const e of evs || []) {
    if (e.step === "DOCS_EXT_REQUEST") {
      history.push({ status: "OPEN", hours: Number(e.hours) || DOCS_EXT_DEFAULT_HOURS, requestedAt: e.at, requestedRole: e.role || "", note: e.note || "", answeredAt: null, answerNote: "", until: null });
    } else if (e.step === "DOCS_EXT_APPROVE" || e.step === "DOCS_EXT_REJECT") {
      const open = history.length && history[history.length - 1].status === "OPEN" ? history[history.length - 1] : null;
      if (!open) continue;
      open.answeredAt = e.at; open.answerNote = e.note || "";
      if (e.step === "DOCS_EXT_APPROVE") {
        open.status = "APPROVED"; open.until = e.until || new Date(new Date(e.at).getTime() + open.hours * 3600e3).toISOString();
        if (!until || new Date(open.until).getTime() > new Date(until).getTime()) until = open.until;
      } else open.status = "REJECTED";
    }
  }
  const last = history.length ? history[history.length - 1] : null;
  return { history, last, until, count: history.length };
}
// New document deadline: "N more hours" counted from the later of the current deadline and now (an expired deadline counts from now).
function docsExtNewDue(currentDue: string | null, nowMs: number, hours: number) {
  const cur = currentDue ? new Date(currentDue).getTime() : NaN;
  const base = Number.isFinite(cur) && cur > nowMs ? cur : nowMs;
  return new Date(base + hours * 3600e3).toISOString();
}
// Can the buyer side ask for more document time right now? (the owner pre-approved, documents are missing, only the 12 h documents clock was missed)
function docsExtEligible(p: any, nowMs: number) {
  if (!p || p.decision !== "PRE_APPROVED" || p.dead || p.archivedAt || p.docsApprovedAt || p.docsUploadedAt) return false;
  if (p.invalidatedAt && p.voidReason !== "DOCS") return false;
  if (p.invalidatedAt && p.depositDueAt && !p.depositProofAt && nowMs > new Date(p.depositDueAt).getTime()) return false; // the deposit clock also ran out: Reanudar instead
  if (p.docsExt && p.docsExt.status === "OPEN") return false;
  if ((p.docsExtCount || 0) >= DOCS_EXT_MAX_PER_ROUND) return false;
  return true;
}
// DOCS-EXT-END
function pipelineOf(d: any, o: any, allEvs: any[]) {
  // Reanudar (RESUME) restarts the whole process: only events after the last RESUME count.
  let ri = -1; (allEvs || []).forEach((e: any, i: number) => { if (e.step === "RESUME") ri = i; });
  const evs = (allEvs || []).slice(ri + 1);
  const offerAt = ri >= 0 ? allEvs[ri].at : d.created_at;
  const p: any = {
    offerId: d.offer_id, listingId: d.listing_id, tourId: d.tour_id, offerAt,
    amount: o ? { price: o.offerPrice ?? null, down: o.downPayment ?? null, monthly: o.monthlyPayment ?? null } : null,
    docsDueAt: null as any, docsUploadedAt: d.docs_uploaded_at, invalidatedAt: d.invalidated_at, depositDueAt: null as any,
    voidReason: null as any, archivedAt: null as any, homeStatus: null as any, resumes: (allEvs || []).filter((e: any) => e.step === "RESUME").length,
    notes: o ? o.notes || "" : "",
    decision: null, decisionAt: null, decisionNote: "", docsApprovedAt: null, depositProofAt: null, depositDocId: null, depositApprovedAt: null,
    inspectionsChosen: !!(o && o.inspections === true), inspectionRequestedAt: null, inspectionAt: null, inspectionReportAt: null, inspectionReportDocId: null,
    trr: { status: "NONE", text: "", sellerNote: "", counterText: "", at: null, history: [] as any[] },
    closing: null as any, closingHistory: [] as any[],
    fundsReceiptAt: null, fundsDocId: null, fundsApprovedAt: null, fundsReminderAt: null, completeAt: null, thanksAt: null, experience: [] as any[],
    docSlots: { ID: null as any, IDS: [] as any[], INCOME: [] as any[] }, docSlotsBy: {} as Record<string, any>, docRemoved: [] as any[], docsRejectedAt: null as any, docsRejectNote: "", docsRejects: 0,
    counter: null as any,
    inspectionWaivedAt: null as any, inspectionStartedAt: null as any, contractDocs: [] as any[], dealClosedAt: null as any, dealClosingDate: null as any, // v39 (8:29 PM): closing block writes the same step log
    depositDocs: [] as any[], // v39 (7:25 PM): every $1,000 proof file; opened only through document_url (2-minute private link)
  };
  for (const e of evs || []) {
    switch (e.step) {
      case "PREAPPROVE": if (!p.decision) { p.decision = "PRE_APPROVED"; p.decisionAt = e.at; p.decisionNote = e.note || ""; } break;
      case "DENY": if (!p.decision) { p.decision = "DENIED"; p.decisionAt = e.at; p.decisionNote = e.note || ""; } break;
      case "DOCS_APPROVED": p.docsApprovedAt = p.docsApprovedAt || e.at; break;
      case "DEPOSIT_PROOF": p.depositProofAt = p.depositProofAt || e.at; p.depositDocId = e.docId || p.depositDocId; if (e.docId && !p.depositDocs.some((x: any) => x.docId === e.docId)) p.depositDocs.push({ docId: e.docId, name: e.name || "", at: e.at, by: e.role || "", upBy: String(e.by || "") }); break;
      case "DEPOSIT_APPROVED": p.depositApprovedAt = p.depositApprovedAt || e.at; break;
      case "INSPECTION_REQUEST": p.inspectionRequestedAt = p.inspectionRequestedAt || e.at; break;
      case "INSPECTION_SCHEDULE": p.inspectionAt = e.when; break;
      case "INSPECTION_WAIVE": p.inspectionWaivedAt = e.at; break;
      case "INSPECTION_UNWAIVE": p.inspectionWaivedAt = null; break;
      case "INSPECTION_START": p.inspectionStartedAt = p.inspectionStartedAt || e.at; p.inspectionWaivedAt = null; break;
      case "INSPECTION_STOP": p.inspectionStartedAt = null; break;
      case "CONTRACT_DOC": if (e.docId && !p.contractDocs.some((x: any) => x.docId === e.docId)) p.contractDocs.push({ docId: e.docId, name: e.name || "", at: e.at, by: e.role || "" }); break;
      case "DEAL_CLOSED": p.dealClosedAt = p.dealClosedAt || e.at; if (e.closingDate && /^\d{4}-\d{2}-\d{2}$/.test(String(e.closingDate).slice(0, 10))) p.dealClosingDate = String(e.closingDate).slice(0, 10); break;
      case "INSPECTION_REPORT": p.inspectionReportAt = p.inspectionReportAt || e.at; p.inspectionReportDocId = e.docId || p.inspectionReportDocId; break;
      case "TRR_SUBMIT": p.trr = { ...p.trr, status: "REVIEW", text: e.text || "", sellerNote: "", counterText: "", at: e.at }; p.trr.history.push({ kind: "SUBMIT", at: e.at, text: e.text || "" }); break;
      case "TRR_WAIVE": p.trr = { ...p.trr, status: "WAIVED", at: e.at }; p.trr.history.push({ kind: "WAIVE", at: e.at }); break;
      case "TRR_ACCEPT": p.trr = { ...p.trr, status: "ACCEPTED", sellerNote: e.note || "", at: e.at }; p.trr.history.push({ kind: "ACCEPT", at: e.at, text: e.note || "" }); break;
      case "TRR_REJECT": p.trr = { ...p.trr, status: "REJECTED", sellerNote: e.note || "", at: e.at }; p.trr.history.push({ kind: "REJECT", at: e.at, text: e.note || "" }); break;
      case "TRR_COUNTER": p.trr = { ...p.trr, status: "COUNTERED", counterText: e.text || "", at: e.at }; p.trr.history.push({ kind: "COUNTER", at: e.at, text: e.text || "" }); break;
      case "TRR_ACCEPT_COUNTER": p.trr = { ...p.trr, status: "ACCEPTED", at: e.at }; p.trr.history.push({ kind: "ACCEPT_COUNTER", at: e.at }); break;
      case "CLOSING_PROPOSE": p.closing = { at: e.when, by: e.role, proposedAt: e.at, reasonCode: e.reasonCode || "", reasonText: e.reasonText || "", approvals: { [e.role]: e.at } }; p.closingHistory.push({ when: e.when, by: e.role, at: e.at, reasonCode: e.reasonCode || "", reasonText: e.reasonText || "" }); break;
      case "CLOSING_APPROVE": if (p.closing && e.when === p.closing.at) p.closing.approvals[e.role] = e.at; break;
      case "FUNDS_RECEIPT": p.fundsReceiptAt = p.fundsReceiptAt || e.at; p.fundsDocId = e.docId || p.fundsDocId; break;
      case "FUNDS_APPROVED": p.fundsApprovedAt = p.fundsApprovedAt || e.at; p.completeAt = p.completeAt || e.at; break;
      case "FUNDS_REMINDER": p.fundsReminderAt = e.at; break;
      case "THANKS_SENT": p.thanksAt = p.thanksAt || e.at; break;
      case "EXPERIENCE": p.experience.push({ role: e.role, text: e.text || "", at: e.at }); break;
      case "VOID": p.voidReason = e.reason || "DOCS"; break;
      case "HOME_PENDING": p.homeStatus = { status: e.to || "PENDING", from: e.from || "", simulated: !!e.simulated, at: e.at }; break;
      case "ARCHIVE": p.archivedAt = e.at; break;
      // v39 (Nov 24, 5:36 PM): condition 1 = two slots (ID + income). Only ids/names/times are kept here; files stay private.
      // v54: slots are kept per buyer (owner = e.for, or the uploader for events written before v54). Replace only touches that buyer's own files.
      case "DOC_SLOT": { const ow = String(e.for || e.by || ""); const S0 = p.docSlotsBy[ow] || (p.docSlotsBy[ow] = { ID: null, IDS: [] as any[], INCOME: [] as any[] }); applyDocSlot(S0, e); break; }
      // v54: soft delete / restore by Admin or the offer's agent (file and row are kept).
      case "DOC_SLOT_REMOVE": { const ow = String(e.for || ""); const S0 = p.docSlotsBy[ow]; if (!S0) break;
        const r0 = removeDocSlot(S0, String(e.docId)); if (!r0) break;
        p.docRemoved = p.docRemoved.filter((x: any) => x.docId !== e.docId); p.docRemoved.push({ ...r0.hit, slot: e.slot || r0.slot, removedAt: e.at, removedBy: String(e.by || ""), removedRole: e.role || "" }); break; }
      case "DOC_SLOT_RESTORE": { const r = p.docRemoved.find((x: any) => x.docId === e.docId); if (!r) break;
        p.docRemoved = p.docRemoved.filter((x: any) => x.docId !== e.docId);
        const S0 = p.docSlotsBy[r.owner] || (p.docSlotsBy[r.owner] = { ID: null, IDS: [] as any[], INCOME: [] as any[] }); const { slot: sl, removedAt: _a, removedBy: _b, removedRole: _c, ...f } = r;
        restoreDocSlot(S0, sl, f); break; }
      case "COUNTER": if (!p.decision) p.counter = { price: e.price ?? null, down: e.down ?? null, monthly: e.monthly ?? null, note: e.note || "", at: e.at, status: "OPEN", answeredAt: null }; break;
      case "COUNTER_ACCEPT": if (p.counter && p.counter.status === "OPEN") { p.counter.status = "ACCEPTED"; p.counter.answeredAt = e.at; p.amount = { price: p.counter.price, down: p.counter.down, monthly: p.counter.monthly }; } break;
      case "COUNTER_DECLINE": if (p.counter && p.counter.status === "OPEN") { p.counter.status = "DECLINED"; p.counter.answeredAt = e.at; p.counter.answerNote = e.note || ""; } break;
      case "DOCS_REJECTED": p.docsRejectedAt = e.at; p.docsRejectNote = e.note || ""; p.docsRejects++; p.docSlots = { ID: null, IDS: [], INCOME: [] }; p.docSlotsBy = {}; p.docRemoved = []; break;
    }
  }
  const nowMs = Date.now(), tm = (x: any) => new Date(x).getTime();
  const dx = foldDocsExt(evs || []);
  p.docsExt = dx.last ? { status: dx.last.status, hours: dx.last.hours, requestedAt: dx.last.requestedAt, requestedRole: dx.last.requestedRole, note: dx.last.note, answeredAt: dx.last.answeredAt, answerNote: dx.last.answerNote, until: dx.last.until } : null;
  p.docsExtCount = dx.count;
  // v54: combined view (older app versions + the unchanged step-1 rule): newest ID of any buyer, every buyer's current income files.
  { const sets = Object.values(p.docSlotsBy) as any[]; const ids = sets.map((x: any) => x.ID).filter(Boolean).sort((a: any, b: any) => String(a.at).localeCompare(String(b.at)));
    p.docSlots = { ID: ids.length ? ids[ids.length - 1] : null, IDS: sets.flatMap((x: any) => x.IDS || (x.ID ? [x.ID] : [])).sort((a: any, b: any) => String(a.at).localeCompare(String(b.at))), INCOME: sets.flatMap((x: any) => x.INCOME).sort((a: any, b: any) => String(a.at).localeCompare(String(b.at))) }; }
  p.docsMissing = [!p.docSlots.ID ? "ID" : "", !p.docSlots.INCOME.length ? "INCOME" : ""].filter(Boolean);
  const conds = [p.docsApprovedAt, p.depositApprovedAt].filter(Boolean).sort();
  p.underContract = p.decision === "PRE_APPROVED" && conds.length > 0;
  // Both clocks start when the seller pre-approves the initial offer: documents 12 h, $1,000 deposit 72 h.
  p.clocksStartAt = p.decision === "PRE_APPROVED" ? p.decisionAt : null;
  if (p.clocksStartAt) { p.docsDueAt = new Date(tm(p.clocksStartAt) + TOUR_OFFER_DOC_HOURS * 3600e3).toISOString(); p.depositDueAt = new Date(tm(p.clocksStartAt) + OFFER_DEPOSIT_HOURS * 3600e3).toISOString(); }
  // After the seller sends the documents back, the buyer side gets a fresh 12 h window to upload them again.
  if (p.clocksStartAt && p.docsRejectedAt && tm(p.docsRejectedAt) + TOUR_OFFER_DOC_HOURS * 3600e3 > tm(p.docsDueAt)) p.docsDueAt = new Date(tm(p.docsRejectedAt) + TOUR_OFFER_DOC_HOURS * 3600e3).toISOString();
  if (p.clocksStartAt && dx.until && (!p.docsDueAt || tm(dx.until) > tm(p.docsDueAt))) p.docsDueAt = dx.until; // owner-approved extension
  if (p.docsUploadedAt && p.docsRejectedAt && tm(p.docsUploadedAt) <= tm(p.docsRejectedAt)) p.docsUploadedAt = null;
  p.otherDueAt = null; p.otherPending = null;
  const docsOk = !!p.docsUploadedAt && (!p.docsDueAt || tm(p.docsUploadedAt) <= tm(p.docsDueAt));
  const depOk = !!p.depositProofAt && (!p.depositDueAt || tm(p.depositProofAt) <= tm(p.depositDueAt));
  p.voidDue = !p.invalidatedAt && p.clocksStartAt ? (!docsOk && nowMs > tm(p.docsDueAt) ? "DOCS" : !depOk && nowMs > tm(p.depositDueAt) ? "DEPOSIT" : null) : null;
  if (p.invalidatedAt && !p.voidReason) p.voidReason = "DOCS";
  p.voided = !!p.invalidatedAt;
  // Inspections open when docs + $1,000 proof are uploaded and at least 2 of the first 3 conditions are approved by the seller.
  p.sellerApprovals = [p.decision === "PRE_APPROVED", !!p.docsApprovedAt, !!p.depositApprovedAt].filter(Boolean).length;
  p.inspectionUnlocked = !!p.docsUploadedAt && !!p.depositProofAt && p.sellerApprovals >= 2;
  p.approvalsDone = p.decision === "PRE_APPROVED" && !!p.docsApprovedAt && !!p.depositApprovedAt;
  p.inspectionWanted = !p.inspectionWaivedAt && (p.inspectionsChosen || !!p.inspectionRequestedAt || !!p.inspectionStartedAt);
  p.inspectionWaived = !!p.inspectionWaivedAt && !p.inspectionReportAt;
  p.inspectionDone = !!p.inspectionReportAt;
  p.trrDone = ["ACCEPTED", "WAIVED"].includes(p.trr.status);
  // "inspection done and TRR approved / not negotiated": not negotiating = the agent taps "No negociar TRR" (TRR_WAIVE).
  p.closingUnlocked = p.approvalsDone && (!p.inspectionWanted || (p.inspectionDone && p.trrDone));
  if (p.closing) { const a = p.closing.approvals; p.closing.agreed = !!(a.CLIENT && a.AGENT && a.SELLER); }
  p.closingAt = p.closing && p.closing.agreed ? p.closing.at : null;
  p.fundsDueAt = p.closingAt ? new Date(new Date(p.closingAt).getTime() - 24 * 3600e3).toISOString() : null;
  const st = (done: any, approved: any, due: string | null) => approved ? "APPROVED" : done ? "SUBMITTED" : (due && nowMs > new Date(due).getTime() ? "LATE" : "PENDING");
  const inspSt = !p.inspectionWanted ? "NA" : !p.inspectionUnlocked ? "LOCKED" : p.inspectionDone ? "DONE" : (p.inspectionAt || p.inspectionStartedAt) ? "SCHEDULED" : "TO_SCHEDULE";
  const trrSt = !p.inspectionWanted ? "NA" : !p.inspectionDone ? "LOCKED" : p.trr.status === "NONE" ? "AVAILABLE" : p.trr.status;
  const closeSt = p.dealClosedAt ? "DONE" : !p.closingUnlocked ? "LOCKED" : p.closingAt ? (nowMs > new Date(p.closingAt).getTime() ? "DONE" : "AGREED") : p.closing ? "PROPOSED" : "TO_SCHEDULE";
  const fundsSt = !p.closingAt ? "LOCKED" : p.fundsApprovedAt ? "APPROVED" : p.fundsReceiptAt ? "SUBMITTED" : nowMs > new Date(p.fundsDueAt).getTime() ? "LATE" : "PENDING";
  const paidSt = p.fundsApprovedAt && p.closingAt && nowMs > new Date(p.closingAt).getTime() ? "DONE" : p.fundsApprovedAt ? "PENDING" : "LOCKED";
  // v39 (Nov 24, 7:09 PM): dead offers disappear from every view automatically (hidden, never deleted).
  p.tableStatus = o ? String(o.status || "").toUpperCase() : "";
  p.voidHideAt = p.invalidatedAt ? new Date(Math.max(tm(p.invalidatedAt), p.docsExt && p.docsExt.status === "OPEN" ? tm(p.docsExt.requestedAt) : 0) + VOID_GRACE_HOURS * 3600e3).toISOString() : null;
  p.dead = deadReasonOf(p, nowMs);
  p.docsExtEligible = docsExtEligible(p, nowMs);
  p.checklist = [
    { key: "DOCS", n: 1, status: p.invalidatedAt && p.voidReason === "DOCS" ? "INVALIDATED" : st(p.docsUploadedAt, p.docsApprovedAt, p.docsDueAt), dueAt: p.docsDueAt },
    { key: "DEPOSIT", n: 2, status: p.invalidatedAt && p.voidReason === "DEPOSIT" ? "INVALIDATED" : st(p.depositProofAt, p.depositApprovedAt, p.depositDueAt), dueAt: p.depositDueAt, amount: DEPOSIT_AMOUNT },
    { key: "INSPECTIONS", n: 3, status: inspSt, at: p.inspectionAt, optional: true },
    { key: "TRR", n: 4, status: trrSt, optional: true },
    { key: "CLOSING", n: 5, status: closeSt, at: p.closing ? p.closing.at : null },
    { key: "OPTION_FEE", n: 6, status: fundsSt, dueAt: p.fundsDueAt },
    { key: "PAID", n: 7, status: paidSt },
  ];
  return p;
}
async function sellersFor(listingId: string) {
  const { data: l } = await db.from("listings").select("id,company_id,investor_id").eq("id", listingId).maybeSingle();
  const co = ownerCompanyIdOf(l);
  const members = co ? await approvedCompanyMembers(co) : [];
  const ids = new Set<string>(members.filter((u: any) => !isAdminRow(u)).map((u: any) => u.id));
  if (l?.investor_id) ids.add(String(l.investor_id));
  const { data: rows } = ids.size ? await db.from("app_users").select("id,email,role").in("id", [...ids]) : { data: [] as any[] };
  const mode = await toursMode();
  // In test_only, real owners/investors never see or hear about test offers: only legacytest sellers do, else Admin.
  const out = (rows || []).filter((u: any) => mode === "on" || isLegacyTestEmail(u.email));
  if (mode !== "on" && SIM_SELLER_HOMES.includes(listingId)) for (const u of await simSellerMembers()) if (!out.some((x: any) => x.id === u.id)) out.push(u);
  return out;
}
// Who hears seller-side notices: the home's seller(s); Admin too while tours are test_only (else Admin only when there is no seller).
async function sellerTargets(sellers: any[]) {
  const ids = new Set<string>((sellers || []).map((u: any) => String(u.id)));
  if (!ids.size || (await toursMode()) !== "on") (await adminIds()).forEach((x: string) => ids.add(x));
  return [...ids];
}
async function tellSellers(d: any, title: [string, string], body: [string, string], url: string, tag: string) {
  try {
    let to = await sellerTargets(await sellersFor(d.listing_id));
    if (await isTestFlow(d)) to = await scopeToTest(to);
    const place = to.length ? await streetFor(d.listing_id) : "";
    for (const u of to) {
      if (u === d.agent_user_id || u === d.client_user_id) continue;
      const l = await userLang(u);
      background(pushToUser(u, { title: es(l, title[0], title[1]), body: es(l, body[0], body[1]).slice(0, 300), url, tag: tag + "-" + d.offer_id, lang: l, place }));
      background(noticeTo(u, d.listing_id, "OFFER_CONFIRMATION", es(l, title[0], title[1]) + "\n" + es(l, body[0], body[1])));
    }
  } catch (e) { console.error("seller notice failed", (e as Error).message); }
}
async function adminIds() {
  const { data: admins } = await db.from("app_users").select("id,email,role").or("role.eq.ADMIN,email.in.(" + ADMIN_EMAILS.join(",") + ")");
  return (admins || []).map((a: any) => a.id);
}
async function pipelinesFor(rows: any[]) {
  if (!rows.length) return new Map<string, any>();
  const { value: kv } = await getKv();
  const offs = await offersFor([...new Set(rows.map((r: any) => r.listing_id))], kv);
  const O = new Map(offs.map((o: any) => [o.id, o]));
  const E = await eventsFor(["OFFER_STEP"], rows.map((r: any) => r.offer_id));
  await syncAdminOfferDecisions(rows, O, E);
  const insp = new Map((kv.offers || []).filter((o: any) => o?.id).map((o: any) => [o.id, o.inspections]));
  const out = new Map(rows.map((r: any) => [r.offer_id, pipelineOf(r, O.get(r.offer_id) ? { ...O.get(r.offer_id), inspections: insp.get(r.offer_id) } : null, E.get(r.offer_id) || [])]));
  await addDocPeople(rows, out);
  const need = [...new Set([...out.values()].flatMap((p: any) => (p.depositDocs || []).filter((x: any) => !x.name).map((x: any) => x.docId)))];
  if (need.length) { const { data: dn } = await db.from("documents").select("id,file_name").in("id", need); const N = new Map((dn || []).map((x: any) => [x.id, x.file_name])); out.forEach((p: any) => (p.depositDocs || []).forEach((x: any) => { if (!x.name) x.name = N.get(x.docId) || ""; })); }
  return out;
}
// v54: every buyer on the offer (showing client, added clients / co-buyers / family) with their own ID + income slots, in the order they joined.
// Anyone else who filed a slot (the agent, before v54) is listed after them. Names are short (first name + last initial).
function shortPersonName(n: unknown) { const w = String(n || "").trim().split(/\s+/).filter(Boolean); return w.length ? (w[0] + (w.length > 1 ? " " + w[w.length - 1][0] + "." : "")) : ""; }
async function addDocPeople(rows: any[], out: Map<string, any>) {
  try {
    const F = await offerFollowerMap(rows.map((r: any) => r.offer_id));
    const per = new Map<string, string[]>();
    for (const r of rows) {
      const p = out.get(r.offer_id); if (!p) continue;
      const ids: string[] = [];
      const push = (u: any) => { if (u && !ids.includes(String(u))) ids.push(String(u)); };
      push(r.client_user_id); (F.get(r.offer_id) || []).forEach((x: any) => push(x.client_user_id)); Object.keys(p.docSlotsBy || {}).forEach(push);
      per.set(r.offer_id, ids);
    }
    const all = [...new Set([...per.values()].flat())];
    const { data: us } = all.length ? await db.from("app_users").select("id,name").in("id", all) : { data: [] as any[] };
    const N = new Map((us || []).map((u: any) => [u.id, shortPersonName(u.name)]));
    for (const r of rows) {
      const p = out.get(r.offer_id); if (!p) continue;
      p.docPeople = (per.get(r.offer_id) || []).map((u: string) => { const s0 = (p.docSlotsBy || {})[u] || { ID: null, IDS: [], INCOME: [] };
        return { userId: u, name: N.get(u) || "", kind: u === r.agent_user_id ? "AGENT" : "CLIENT", ID: s0.ID, IDS: s0.IDS || (s0.ID ? [s0.ID] : []), INCOME: s0.INCOME, missing: [!s0.ID ? "ID" : "", !s0.INCOME.length ? "INCOME" : ""].filter(Boolean) }; });
      delete p.docSlotsBy;
    }
  } catch (e) { console.error("docPeople", (e as Error).message); out.forEach((p: any) => { delete p.docSlotsBy; }); }
}
async function offerCtx(me: any, offerId: string, lang: string) {
  const { data: d } = await db.from("offer_doc_deadlines").select("*").eq("offer_id", offerId).maybeSingle();
  if (!d) throw new HttpErr(404, "no_offer", es(lang, "No encontramos esa oferta.", "We could not find that offer."));
  await voidExpired([d]);
  const sellers = await sellersFor(d.listing_id);
  const isAdm = isAdminRow(me), isSeller = sellers.some((u: any) => u.id === me.id);
  const role = isAdm ? "ADMIN" : isSeller ? "SELLER" : d.agent_user_id === me.id ? "AGENT" : (await isOfferClient(d, me.id)) ? "CLIENT" : null;
  if (!role) throw new HttpErr(403, "forbidden");
  const p = (await pipelinesFor([d])).get(d.offer_id);
  return { d, p, role, sellers };
}
async function streetFor(listingId: string) { const L = await tourListings([listingId]); const l = L.get(listingId); return [streetOnly(l?.approx_location?.streetOnly || l?.address), l?.city].filter(Boolean).join(", "); }
async function tellBuyerSide(d: any, title: [string, string], body: [string, string], tag: string, opts: { urgent?: boolean; place?: string } = {}) {
  const ids = await buyerSideIds(d);
  if (opts.place == null && ids.length) opts = { ...opts, place: await streetFor(d.listing_id) };
  for (const u of ids) {
    const l = await userLang(u);
    background(pushToUser(u, { title: es(l, title[0], title[1]), body: es(l, body[0], body[1]).slice(0, 300), url: d.tour_id ? "/#tours&tour=" + encodeURIComponent(d.tour_id) : "/#tours&offer=" + encodeURIComponent(d.offer_id), tag: tag + "-" + d.offer_id, lang: l, urgent: !!opts.urgent, ...(opts.place != null ? { place: opts.place } : {}) }));
    background(noticeTo(u, d.listing_id, "OFFER_CONFIRMATION", es(l, title[0], title[1]) + "\n" + es(l, body[0], body[1])));
  }
}
async function offerDecide(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, p, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (role !== "SELLER" && role !== "ADMIN") throw new HttpErr(403, "forbidden", es(lang, "Solo el dueño de la casa o el administrador pueden decidir.", "Only the home's owner or the admin can decide."));
  if (p.decision) throw new HttpErr(409, "decided", es(lang, "Esta oferta ya tiene una decisión.", "This offer already has a decision."));
  if (p.invalidatedAt) throw new HttpErr(409, "invalidated", es(lang, "Esta oferta ya fue invalidada.", "This offer was already invalidated."));
  const approve = String(b.decision || "") === "approve";
  if (approve) { // v39 E2E fix: no pre-approval once the home is sold
    const { data: hl } = await db.from("listings").select("status").eq("id", d.listing_id).maybeSingle();
    if (hl && ["SOLD", "CLOSED"].includes(String(hl.status || "").toUpperCase())) throw new HttpErr(409, "home_sold", es(lang, "Esta casa ya se vendió.", "This home is already sold."));
  }
  const note = String(b.note || "").trim().slice(0, 300);
  await applyOfferDecision(d, me.id, approve, note, null);
  return { ok: true };
}
// v39 (6:16 PM): one place for the owner's decision, used by the seller/Admin buttons in Showings AND by the Admin
// offers screen (Aceptar / Rechazar on the offer itself), so both start the 12 h / 72 h clocks and update every view.
async function applyOfferDecision(d: any, actorId: string, approve: boolean, note: string, atIso: string | null) {
  const at = atIso && Number.isFinite(new Date(atIso).getTime()) && new Date(atIso).getTime() <= Date.now() ? new Date(atIso) : new Date();
  // One decision per round of the offer: a fixed id makes a double tap or two screens syncing at once a no-op.
  const round = ((await eventsFor(["OFFER_STEP"], [d.offer_id])).get(d.offer_id) || []).filter((e: any) => e.step === "RESUME").length;
  const { error: le } = await db.from("messages").insert({ id: `dec-${d.offer_id}-${round}`, sender_id: actorId, receiver_id: LOG_RECEIVER, listing_id: d.offer_id, action_type: "OFFER_STEP", body: JSON.stringify({ step: approve ? "PREAPPROVE" : "DENY", note }), created_at: at.toISOString() });
  if (le && le.code === "23505") return false;
  if (le) throw new HttpErr(500, "db", le.message);
  const where = await streetFor(d.listing_id);
  if (approve) {
    // Both clocks start at the decision: documents 12 h, $1,000 deposit 72 h. Missing either one voids the offer automatically.
    const dDue = new Date(at.getTime() + TOUR_OFFER_DOC_HOURS * 3600e3), pDue = new Date(at.getTime() + OFFER_DEPOSIT_HOURS * 3600e3);
    await db.from("offer_doc_deadlines").update({ due_at: dDue.toISOString() }).eq("offer_id", d.offer_id);
    for (const u of await buyerSideIds(d)) {
      const l = await userLang(u);
      const t = es(l, "✅ El dueño pre-aprobó la oferta", "✅ The owner pre-approved the offer");
      const body = es(l, `${where}. Desde ahora tienen 12 horas para subir los documentos (hasta el ${whenText("es", dDue)}) y 72 horas para depositar la garantía de $1,000 y subir el comprobante (hasta el ${whenText("es", pDue)}). Si falta cualquiera de los dos a tiempo, la oferta se anula automáticamente. La casa pasa a Pendiente cuando el vendedor apruebe las 3 condiciones (oferta, documentos y depósito).`,
        `${where}. From now you have 12 hours to upload the documents (until ${whenText("en", dDue)}) and 72 hours to make the $1,000 earnest deposit and upload the proof (until ${whenText("en", pDue)}). If either one is missing in time, the offer is voided automatically. The home goes to Pending once the seller approves all 3 conditions (offer, documents and deposit).`);
      background(pushToUser(u, { title: t, body: body.slice(0, 300), url: "/#tours&offer=" + encodeURIComponent(d.offer_id), tag: "offer-pre-" + d.offer_id, lang: l }));
      background(noticeTo(u, d.listing_id, "OFFER_CONFIRMATION", t + "\n" + body));
    }
  }
  else await tellBuyerSide(d, ["❌ El dueño no aceptó la oferta", "❌ The owner did not accept the offer"], [`${where}.${note ? " " + note : ""}`, `${where}.${note ? " " + note : ""}`], "offer-deny");
}
// Admin "Aceptar" / "Rechazar" on the offer (offers table or shared state) counts as the owner's pre-approval / denial.
// Only when the decision came after the current round of the offer (a Reanudar starts a new round that needs a new decision).
const syncingDecision = new Set<string>();
async function syncAdminOfferDecisions(rows: any[], O: Map<string, any>, E: Map<string, any[]>) {
  for (const r of rows) {
    if (r.invalidated_at || syncingDecision.has(r.offer_id)) continue;
    const o = O.get(r.offer_id); if (!o) continue;
    const evs = E.get(r.offer_id) || [];
    let ri = -1; evs.forEach((e: any, i: number) => { if (e.step === "RESUME") ri = i; });
    const cur = evs.slice(ri + 1);
    if (cur.some((e: any) => e.step === "PREAPPROVE" || e.step === "DENY" || e.step === "ARCHIVE")) continue;
    const roundAt = ri >= 0 ? new Date(evs[ri].at).getTime() : new Date(r.created_at).getTime();
    // Admin "Counter Offer" on the offer = the owner's counteroffer in the showing flow (once per round and per terms).
    if (String(o.status || "").toUpperCase() === "COUNTERED" && Number(o.counterPrice) > 0 && (!o.tableRespondedAt || new Date(o.tableRespondedAt).getTime() >= roundAt)) {
      const lastC = [...cur].reverse().find((e: any) => e.step === "COUNTER");
      if (!lastC || Number(lastC.price) !== Number(o.counterPrice) || Number(lastC.down || 0) !== Number(o.counterDown || 0) || Number(lastC.monthly || 0) !== Number(o.counterMonthly || 0)) {
        const cid = `ctr-${r.offer_id}-${ri + 1}-${Number(o.counterPrice)}-${Number(o.counterDown || 0)}-${Number(o.counterMonthly || 0)}`;
        const { error: ce } = await db.from("messages").insert({ id: cid, sender_id: "legacy-admin-offers", receiver_id: LOG_RECEIVER, listing_id: r.offer_id, action_type: "OFFER_STEP", body: JSON.stringify({ step: "COUNTER", price: Number(o.counterPrice), down: o.counterDown ? Number(o.counterDown) : null, monthly: o.counterMonthly ? Number(o.counterMonthly) : null, note: String(o.adminNotes || "").slice(0, 300) }), created_at: now() });
        if (!ce) {
          const where = await streetFor(r.listing_id);
          const amt = [money(o.counterPrice), o.counterDown ? "enganche/down " + money(o.counterDown) : "", o.counterMonthly ? money(o.counterMonthly) + "/mes" : ""].filter(Boolean).join(" · ");
          await tellBuyerSide(r, ["↩️ El dueño hizo una contraoferta", "↩️ The owner made a counteroffer"], [`${where}: ${amt}. Ábrela para Aceptar o Rechazar.`, `${where}: ${amt}. Open it to Accept or Decline.`], "offer-counter");
          const fresh = await eventsFor(["OFFER_STEP"], [r.offer_id]); E.set(r.offer_id, fresh.get(r.offer_id) || []);
        }
      }
      continue;
    }
    const cands = [[String(o.status || "").toUpperCase(), o.tableRespondedAt], [String(o.kvStatus || "").toUpperCase(), o.kvRespondedAt]] as [string, string | null][];
    const hit = cands.find(([st, at]) => (st === "ACCEPTED" || st === "REJECTED") && (!at || new Date(at).getTime() >= roundAt));
    if (!hit) continue;
    syncingDecision.add(r.offer_id);
    try {
      const approve = hit[0] === "ACCEPTED";
      await applyOfferDecision(r, "legacy-admin-offers", approve, approve ? "Aprobada en Admin › Ofertas" : "Rechazada en Admin › Ofertas", hit[1]);
      const fresh = await eventsFor(["OFFER_STEP"], [r.offer_id]);
      E.set(r.offer_id, fresh.get(r.offer_id) || []);
      if (approve) { const { data: dd } = await db.from("offer_doc_deadlines").select("due_at").eq("offer_id", r.offer_id).maybeSingle(); if (dd) r.due_at = dd.due_at; }
    } catch (e) { console.error("offer decision sync failed", (e as Error).message); }
    finally { syncingDecision.delete(r.offer_id); }
  }
}
async function offerConditionApprove(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, p, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (role !== "SELLER" && role !== "ADMIN") throw new HttpErr(403, "forbidden");
  if (p.decision !== "PRE_APPROVED") throw new HttpErr(409, "not_preapproved", es(lang, "Primero pre-aprueba la oferta inicial.", "Pre-approve the initial offer first."));
  const which = String(b.which || "");
  if (which === "docs") { if (!p.docsUploadedAt) throw new HttpErr(409, "no_docs", es(lang, "Todavía no se suben los documentos.", "The documents are not uploaded yet.")); if (p.docsApprovedAt) return { ok: true }; }
  else if (which === "deposit") { if (!p.depositProofAt) throw new HttpErr(409, "no_proof", es(lang, "Todavía no se sube el comprobante del depósito.", "The deposit proof is not uploaded yet.")); if (p.depositApprovedAt) return { ok: true }; }
  else throw new HttpErr(400, "bad_condition");
  await logEvent("OFFER_STEP", d.offer_id, me.id, { step: which === "docs" ? "DOCS_APPROVED" : "DEPOSIT_APPROVED" });
  let after = (await pipelinesFor([d])).get(d.offer_id);
  if (after.approvalsDone) { await homePendingForTourOffer(d, me); after = (await pipelinesFor([d])).get(d.offer_id); }
  const where = await streetFor(d.listing_id);
  const what: [string, string] = which === "docs" ? ["los documentos", "the documents"] : ["el depósito de garantía de $1,000", "the $1,000 earnest deposit"];
  const rest: [string, string] = after.otherDueAt ? (after.otherPending === "DOCS" ? [`Falta la documentación: tienen hasta el ${whenText("es", new Date(after.otherDueAt))}.`, `The documents are still needed: you have until ${whenText("en", new Date(after.otherDueAt))}.`] : [`Falta el depósito de $1,000 con comprobante: tienen hasta el ${whenText("es", new Date(after.otherDueAt))}.`, `The $1,000 deposit with proof is still needed: you have until ${whenText("en", new Date(after.otherDueAt))}.`]) : ["Las dos condiciones están aprobadas.", "Both conditions are approved."];
  await tellBuyerSide(d, [`✅ El vendedor aceptó ${what[0]}`, `✅ The seller accepted ${what[1]}`], [`${where}. ${rest[0]}`, `${where}. ${rest[1]}`], "offer-cond-" + which);
  return { ok: true };
}
// v39: the home goes to Pending only when the seller has approved all 3 first conditions (offer, documents, deposit).
// Never on Pre-aprobar or Negar; Sold stays manual (seller / Admin). While the switch is test_only nothing is written to
// the real listing (no listings / kv / sheet change): the change is only recorded as a simulated event on the offer.
async function homePendingForTourOffer(d: any, me: any) {
  try {
    const evs = (await eventsFor(["OFFER_STEP"], [d.offer_id])).get(d.offer_id) || [];
    let ri = -1; evs.forEach((e: any, i: number) => { if (e.step === "RESUME") ri = i; });
    if (evs.slice(ri + 1).some((e: any) => e.step === "HOME_PENDING")) return;
    const { data: l } = await db.from("listings").select("id,status").eq("id", d.listing_id).maybeSingle();
    if (!l) return;
    const from = String(l.status || "").toUpperCase(), target = emTargetStatus(from);
    const mode = await toursMode();
    if (mode !== "on" && !isTestHomeId(d.listing_id)) { await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "HOME_PENDING", from, to: target || from, simulated: true }); return; }
    if (!target) { await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "HOME_PENDING", from, to: from, simulated: false, unchanged: true }); return; }
    if ((await testLockedListings([d.listing_id])).has(d.listing_id)) { await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "HOME_PENDING", from, to: target, simulated: true, testAccount: true }); return; }
    const ts = now();
    const { data: upd } = await db.from("listings").update({ status: target, updated_at: ts }).eq("id", d.listing_id).eq("status", l.status).select("id");
    if (upd && upd.length) await mutateKv(k => { k.listings = (k.listings || []).map((x: any) => x?.id === d.listing_id && EM_PROMOTABLE.has(String(x.status || "").toUpperCase()) ? { ...x, status: target, updatedAt: ts } : x); });
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "HOME_PENDING", from, to: upd && upd.length ? target : from, simulated: false });
  } catch (e) { console.error("home pending failed", (e as Error).message); }
}
async function offerStepSet(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (role !== "AGENT" && role !== "ADMIN") throw new HttpErr(403, "forbidden", es(lang, "Solo el agente o el administrador pueden marcar este paso.", "Only the agent or the admin can mark this step."));
  const key = String(b.key || ""), status = String(b.status || "");
  if (!MANUAL_STEPS.includes(key) || !["PENDING", "DONE", "NA"].includes(status) || (status === "NA" && !OPTIONAL_STEPS.has(key))) throw new HttpErr(400, "bad_step");
  await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "MANUAL", key, status });
  return { ok: true };
}
// ---------- v39d: steps 3-7 (inspections, TRR, closing, remaining funds, thanks) ----------
const CLOSING_REASONS: Record<string, [string, string]> = {
  SCHEDULE: ["No puedo a esa hora / conflicto de horario", "I can’t make that time / schedule conflict"],
  FUNDS: ["Necesito más tiempo para los fondos", "I need more time for the funds"],
  DOCS: ["Faltan documentos o firmas", "Documents or signatures are missing"],
  TITLE: ["La título / escrow necesita otra fecha", "Title / escrow needs another date"],
  TRAVEL: ["Viaje o emergencia personal", "Travel or personal emergency"],
  OTHER: ["Otra razón", "Other reason"],
};
function roleOfOffer(role: string) { return role === "ADMIN" ? "SELLER" : role; }
// v39 publish (11:30 PM): legacytest accounts and real accounts never cross, even when showings are live.
// Test activity (any legacytest participant) only reaches Admin + legacytest accounts; real people never see or get it.
async function testUserIds(ids: any[]) {
  const out = new Set<string>(); const need = [...new Set((ids || []).filter(Boolean).map(String))]; if (!need.length) return out;
  const { data } = await db.from("app_users").select("id,email").in("id", need);
  (data || []).forEach((u: any) => { if (isLegacyTestEmail(u.email)) out.add(u.id); }); return out;
}
async function scopeToTest(ids: any[]) {
  const need = [...new Set((ids || []).filter(Boolean).map(String))]; if (!need.length) return [] as string[];
  const { data } = await db.from("app_users").select("id,email,role").in("id", need);
  return (data || []).filter((u: any) => isAdminRow(u) || isLegacyTestEmail(u.email)).map((u: any) => String(u.id));
}
async function keepTestOnly(ids: Set<string>) { const ok = new Set(await scopeToTest([...ids])); for (const x of [...ids]) if (!ok.has(x)) ids.delete(x); }
async function tellAll(d: any, title: [string, string], body: [string, string], tag: string, opts: { sellers?: boolean; buyerSide?: boolean; except?: string } = {}) {
  const ids = new Set<string>();
  if (opts.buyerSide !== false) (await buyerSideIds(d)).forEach((x: string) => ids.add(x));
  if (opts.sellers) { const s = await sellersFor(d.listing_id); (await sellerTargets(s)).forEach((x: string) => ids.add(x)); }
  if (opts.except) ids.delete(opts.except);
  if (await isTestFlow(d)) await keepTestOnly(ids);
  const place = ids.size ? await streetFor(d.listing_id) : "";
  for (const u of ids) {
    const l = await userLang(u);
    background(pushToUser(u, { title: es(l, title[0], title[1]), body: es(l, body[0], body[1]).slice(0, 300), url: "/#tours&offer=" + encodeURIComponent(d.offer_id), tag: tag + "-" + d.offer_id, lang: l, place }));
    background(noticeTo(u, d.listing_id, "OFFER_CONFIRMATION", es(l, title[0], title[1]) + "\n" + es(l, body[0], body[1])));
  }
}
function futureAt(raw: unknown, lang: string) { return tourStartFrom(raw, lang); }
async function offerFlow(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, p, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (p.invalidatedAt || p.decision === "DENIED") throw new HttpErr(409, "closed", es(lang, "Esta oferta ya no está activa.", "This offer is no longer active."));
  const op = String(b.op || ""), who = roleOfOffer(role);
  const isAgent = role === "AGENT" || role === "ADMIN", isSeller = role === "SELLER" || role === "ADMIN";
  const where = await streetFor(d.listing_id);
  const need = (ok: boolean, code: string, msg: [string, string]) => { if (!ok) throw new HttpErr(409, code, es(lang, msg[0], msg[1])); };
  if (op === "inspection_request") {
    need(isAgent, "forbidden", ["Solo el agente puede pedir la inspección.", "Only the agent can request the inspection."]);
    need(!p.inspectionWanted, "already", ["La inspección ya está en el plan.", "The inspection is already in the plan."]);
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "INSPECTION_REQUEST" });
    await tellAll(d, ["🔍 Se pidió una inspección", "🔍 An inspection was requested"], [`${where}. El agente pidió inspección; se agenda cuando estén subidos los documentos y el depósito y el vendedor apruebe al menos 2 de las 3 condiciones.`, `${where}. The agent requested an inspection; it can be scheduled once the documents and the deposit are uploaded and the seller approves at least 2 of the 3 conditions.`], "insp-req", { sellers: true, except: me.id });
  } else if (op === "inspection_schedule") {
    need(isAgent, "forbidden", ["Solo el agente agenda la inspección.", "Only the agent schedules the inspection."]);
    need(p.inspectionWanted, "no_inspection", ["Primero pide la inspección.", "Request the inspection first."]);
    need(p.inspectionUnlocked, "locked", ["Se agenda cuando estén subidos los documentos y el comprobante de $1,000, y el vendedor haya aprobado al menos 2 de las 3 condiciones (oferta, documentos, depósito).", "It can be scheduled once the documents and the $1,000 proof are uploaded and the seller has approved at least 2 of the 3 conditions (offer, documents, deposit)."]);
    need(!p.inspectionDone, "done", ["La inspección ya tiene reporte.", "The inspection already has a report."]);
    const at = futureAt(b.when, lang);
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "INSPECTION_SCHEDULE", when: at.toISOString() });
    await tellAll(d, ["🔍 Inspección agendada", "🔍 Inspection scheduled"], [`${where}: ${whenText("es", at)}.`, `${where}: ${whenText("en", at)}.`], "insp-sch", { sellers: true, except: me.id });
  } else if (op === "trr_submit") {
    need(isAgent, "forbidden", ["Solo el agente negocia el TRR.", "Only the agent negotiates the TRR."]);
    need(p.inspectionDone, "locked", ["Sube primero el reporte de inspección.", "Upload the inspection report first."]);
    need(!["REVIEW", "ACCEPTED"].includes(p.trr.status), "busy", ["El TRR ya está en revisión o aceptado.", "The TRR is already in review or accepted."]);
    const text = String(b.text || "").trim().slice(0, 4000);
    need(text.length >= 5, "empty", ["Escribe lo que el comprador pide reparar, reemplazar o tratar.", "Write what the buyer asks to repair, replace or treat."]);
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "TRR_SUBMIT", text });
    await tellAll(d, ["🛠️ TRR en revisión", "🛠️ TRR in review"], [`${where}. El vendedor está revisando la lista de reparaciones.`, `${where}. The seller is reviewing the repair list.`], "trr-sub", { except: me.id });
    await tellAll(d, ["🛠️ Nueva solicitud de reparaciones (TRR)", "🛠️ New repair request (TRR)"], [`${where}. Revisa la lista y el reporte de inspección en la app.`, `${where}. Review the list and the inspection report in the app.`], "trr-sub-s", { sellers: true, buyerSide: false });
  } else if (op === "trr_waive") {
    need(isAgent, "forbidden", ["Solo el agente.", "Only the agent."]);
    need(p.inspectionDone, "locked", ["Sube primero el reporte de inspección.", "Upload the inspection report first."]);
    need(!["REVIEW", "ACCEPTED"].includes(p.trr.status), "busy", ["El TRR ya está en revisión o aceptado.", "The TRR is already in review or accepted."]);
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "TRR_WAIVE" });
    await tellAll(d, ["✅ Sin TRR", "✅ No TRR"], [`${where}. El comprador no pedirá reparaciones. Ya se puede agendar el cierre.`, `${where}. The buyer won’t ask for repairs. Closing can now be scheduled.`], "trr-waive", { sellers: true, except: me.id });
  } else if (op === "trr_decide") {
    need(isSeller, "forbidden", ["Solo el vendedor decide el TRR.", "Only the seller decides the TRR."]);
    need(p.trr.status === "REVIEW", "not_review", ["No hay un TRR en revisión.", "There is no TRR in review."]);
    const dec = String(b.decision || ""), text = String(b.text || "").trim().slice(0, 4000);
    need(["accept", "reject", "counter"].includes(dec), "bad", ["Decisión inválida.", "Invalid decision."]);
    need(dec !== "counter" || text.length >= 5, "empty", ["Escribe tu contraoferta de reparaciones.", "Write your repair counteroffer."]);
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: dec === "accept" ? "TRR_ACCEPT" : dec === "reject" ? "TRR_REJECT" : "TRR_COUNTER", text, note: text });
    const m: Record<string, [[string, string], [string, string]]> = {
      accept: [["✅ El vendedor aceptó el TRR", "✅ The seller accepted the TRR"], [`${where}. Ya se puede agendar el cierre.`, `${where}. Closing can now be scheduled.`]],
      reject: [["❌ El vendedor rechazó el TRR", "❌ The seller rejected the TRR"], [`${where}.${text ? " " + text : ""} Puedes mandar otro TRR o seguir sin reparaciones.`, `${where}.${text ? " " + text : ""} You can send another TRR or continue without repairs.`]],
      counter: [["↔️ El vendedor contraofertó el TRR", "↔️ The seller countered the TRR"], [`${where}: ${text}`, `${where}: ${text}`]],
    };
    await tellAll(d, m[dec][0], m[dec][1], "trr-dec");
  } else if (op === "trr_accept_counter") {
    need(isAgent, "forbidden", ["Solo el agente.", "Only the agent."]);
    need(p.trr.status === "COUNTERED", "not_counter", ["No hay contraoferta.", "There is no counteroffer."]);
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "TRR_ACCEPT_COUNTER" });
    await tellAll(d, ["✅ Contraoferta de TRR aceptada", "✅ TRR counteroffer accepted"], [`${where}. Ya se puede agendar el cierre.`, `${where}. Closing can now be scheduled.`], "trr-acc", { sellers: true, except: me.id });
  } else if (op === "closing_propose") {
    need(p.closingUnlocked, "locked", ["El cierre se agenda cuando estén las 3 aprobaciones y la inspección/TRR (si aplica).", "Closing can be scheduled once the 3 approvals and the inspection/TRR (if any) are done."]);
    need(!p.closingAt || Date.now() < new Date(p.closingAt).getTime(), "past", ["El cierre ya pasó.", "The closing already happened."]);
    need(!!p.closing || who === "CLIENT", "client_first", ["El cliente elige primero el día y la hora del cierre.", "The client picks the closing day and time first."]);
    const at = futureAt(b.when, lang);
    let reasonCode = "", reasonText = "";
    if (p.closing) {
      reasonCode = String(b.reasonCode || "").toUpperCase(); reasonText = String(b.reasonText || "").trim().slice(0, 500);
      need(!!CLOSING_REASONS[reasonCode], "reason_required", ["Elige la razón del cambio.", "Choose the reason for the change."]);
      need(reasonCode !== "OTHER" || reasonText.length >= 3, "reason_text_required", ["Escribe la razón del cambio.", "Write the reason for the change."]);
    }
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "CLOSING_PROPOSE", when: at.toISOString(), role: who, reasonCode, reasonText });
    const why = reasonCode ? ` (${CLOSING_REASONS[reasonCode][0]}${reasonText ? ": " + reasonText : ""})` : "", whyEn = reasonCode ? ` (${CLOSING_REASONS[reasonCode][1]}${reasonText ? ": " + reasonText : ""})` : "";
    await tellAll(d, ["📅 Fecha de cierre propuesta", "📅 Closing date proposed"], [`${where}: ${whenText("es", at)}${why}. Abre la app para aprobar o proponer otra.`, `${where}: ${whenText("en", at)}${whyEn}. Open the app to approve or propose another.`], "close-prop", { sellers: true, except: me.id });
  } else if (op === "closing_approve") {
    need(!!p.closing, "no_closing", ["Todavía no hay fecha de cierre propuesta.", "There is no proposed closing date yet."]);
    need(!p.closing.approvals[who], "already", ["Ya aprobaste esta fecha.", "You already approved this date."]);
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "CLOSING_APPROVE", when: p.closing.at, role: who });
    const after = (await pipelinesFor([d])).get(d.offer_id);
    if (after.closingAt) await tellAll(d, ["🎉 Cierre confirmado", "🎉 Closing confirmed"], [`${where}: ${whenText("es", new Date(after.closingAt))}. Recuerda: el resto (option fee / down payment) se deposita 24 horas antes del cierre.`, `${where}: ${whenText("en", new Date(after.closingAt))}. Reminder: the rest (option fee / down payment) is due 24 hours before closing.`], "close-ok", { sellers: true });
  } else if (op === "funds_approve") {
    need(isSeller, "forbidden", ["Solo el vendedor verifica el depósito.", "Only the seller verifies the deposit."]);
    need(!!p.fundsReceiptAt, "no_receipt", ["Todavía no se sube el comprobante.", "The receipt is not uploaded yet."]);
    if (!p.fundsApprovedAt) {
      await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "FUNDS_APPROVED" });
      await tellAll(d, ["✅ Todo está completo", "✅ Everything is complete"], [`${where}. ¡Todo está completo! Gracias a todos por responder tan rápido en cada paso.${p.closingAt ? " Nos vemos en el cierre: " + whenText("es", new Date(p.closingAt)) + "." : ""}`, `${where}. Everything is complete! Thank you all for responding so quickly at every step.${p.closingAt ? " See you at closing: " + whenText("en", new Date(p.closingAt)) + "." : ""}`], "complete", { sellers: true });
    }
  } else if (op === "experience") {
    const text = String(b.text || "").trim().slice(0, 3000);
    need(text.length >= 3, "empty", ["Escribe tus comentarios.", "Write your comments."]);
    await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "EXPERIENCE", role: who, text });
    const ad = await adminIds();
    for (const u of ad) { const l = await userLang(u); background(pushToUser(u, { title: es(l, "💬 Comentarios de la experiencia", "💬 Experience feedback"), body: `${where}: ${text}`.slice(0, 300), url: "/#tours&offer=" + encodeURIComponent(d.offer_id), tag: "exp-" + d.offer_id + "-" + me.id, lang: l })); }
  } else throw new HttpErr(400, "bad_op");
  return { ok: true };
}
async function recordFlowDoc(me: any, offerId: string, docType: string, docId: string) {
  try {
    if (!offerId || !(await toursReady())) return;
    const { data: d } = await db.from("offer_doc_deadlines").select("*").eq("offer_id", offerId).maybeSingle();
    if (!d || (d.agent_user_id !== me.id && !(await isOfferClient(d, me.id))) || d.invalidated_at) return;
    const where = await streetFor(d.listing_id);
    if (docType === "TOUR_INSPECTION_REPORT") {
      await logEvent("OFFER_STEP", offerId, me.id, { step: "INSPECTION_REPORT", docId });
      await tellAll(d, ["📄 Reporte de inspección subido", "📄 Inspection report uploaded"], [`${where}. El agente ya puede negociar el TRR.`, `${where}. The agent can now negotiate the TRR.`], "insp-rep", { sellers: true, except: me.id });
    } else if (docType === "FUNDS_RECEIPT") {
      await logEvent("OFFER_STEP", offerId, me.id, { step: "FUNDS_RECEIPT", docId });
      await tellAll(d, ["💵 Comprobante del resto de los fondos", "💵 Remaining funds receipt"], [`${where}: verifica el comprobante del option fee / down payment y apruébalo en la app.`, `${where}: verify the option fee / down payment receipt and approve it in the app.`], "funds-rec", { sellers: true, buyerSide: false });
    }
  } catch (e) { console.error("flow doc log failed", (e as Error).message); }
}
// Cron (inside drainTours): funds reminders from 12h before closing every 2h, thank-you 1h after closing.
async function drainOfferFlow() {
  let reminders = 0, thanks = 0;
  const { data: rows } = await db.from("offer_doc_deadlines").select("*").is("invalidated_at", null).gte("created_at", new Date(Date.now() - 120 * 864e5).toISOString()).limit(300);
  if (!rows || !rows.length) return { reminders, thanks };
  const P = await pipelinesFor(rows);
  const mode = await toursMode();
  for (const d of rows) {
    const p = P.get(d.offer_id); if (!p || !p.closingAt || p.decision === "DENIED") continue;
    const c = new Date(p.closingAt).getTime(), n = Date.now(), where = await streetFor(d.listing_id);
    if (!p.fundsReceiptAt && n >= c - 12 * 3600e3 && n < c && (!p.fundsReminderAt || n - new Date(p.fundsReminderAt).getTime() >= 2 * 3600e3 - 60e3)) {
      await logEvent("OFFER_STEP", d.offer_id, "legacy-system", { step: "FUNDS_REMINDER" });
      for (const u of await buyerSideIds(d)) { const l = await userLang(u); await pushToUser(u, { title: es(l, "⏰ Falta el depósito del resto", "⏰ Remaining funds still due"), body: es(l, `${where}: deposita el option fee / down payment y sube el comprobante. El cierre es el ${whenText(l, new Date(c))}.`, `${where}: deposit the option fee / down payment and upload the receipt. Closing is ${whenText(l, new Date(c))}.`), url: "/#tours&offer=" + encodeURIComponent(d.offer_id), tag: "funds-rem-" + d.offer_id, lang: l }); }
      reminders++;
    }
    if (!p.thanksAt && n >= c + 3600e3) {
      await logEvent("OFFER_STEP", d.offer_id, "legacy-system", { step: "THANKS_SENT" });
      const sellers = await sellersFor(d.listing_id);
      const ids = new Set<string>([d.agent_user_id, d.client_user_id, ...(await sellerTargets(sellers))].filter(Boolean));
      if (await isTestFlow(d)) await keepTestOnly(ids);
      const { data: us } = await db.from("app_users").select("id,email,name,preferred_lang").in("id", [...ids]);
      for (const u of us || []) {
        const l = u.preferred_lang === "en" ? "en" : "es", link = `${mode === "on" ? APP_URL : "https://legacy-showings-preview.vercel.app"}/#tours&offer=${encodeURIComponent(d.offer_id)}`;
        await pushToUser(u.id, { title: es(l, "🙏 ¡Gracias por usar Legacy - Owner Finance!", "🙏 Thank you for using Legacy - Owner Finance!"), body: es(l, "Gracias por tu confianza. Cuéntanos tu experiencia y guarda tus documentos de cierre.", "Thank you for your trust. Tell us about your experience and keep your closing documents."), url: "/#tours&offer=" + encodeURIComponent(d.offer_id), tag: "thanks-" + d.offer_id, lang: l });
        if (isLegacyTestEmail(u.email) || mode === "on") {
          const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;padding:24px"><h2 style="color:#0b1f3a">${es(l, "¡Gracias por usar Legacy - Owner Finance!", "Thank you for using Legacy - Owner Finance!")}</h2><p>${es(l, `Gracias por tu confianza y tus respuestas rápidas en cada paso de ${where}.`, `Thank you for your trust and your quick responses at every step of ${where}.`)}</p><p>${es(l, "Nos encantaría saber cómo te fue: tu experiencia, recomendaciones o cualquier cosa que podamos mejorar.", "We’d love to hear how it went: your experience, recommendations or anything we can improve.")}</p><p><a href="${link}" style="background:#0b1f3a;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">${es(l, "Ver la transacción final y dejar comentarios", "See the final transaction and leave comments")}</a></p><p style="color:#555;font-size:13px">${es(l, "En esa página también puedes subir tus documentos de cierre para tus registros personales.", "On that page you can also upload your closing documents for your personal records.")}</p></div>`;
          try { await sendMail(u.email, es(l, "Gracias por usar Legacy - Owner Finance", "Thank you for using Legacy - Owner Finance"), html); } catch (e) { console.error("thanks mail failed", (e as Error).message); }
        }
      }
      thanks++;
    }
  }
  return { reminders, thanks };
}
async function recordDepositProof(me: any, offerId: string, docId: string, fileName = "") {
  try {
    if (!offerId || !(await toursReady())) return;
    const { data: d } = await db.from("offer_doc_deadlines").select("*").eq("offer_id", offerId).maybeSingle();
    if (!d || d.invalidated_at) return;
    // v70: agent, client or Admin (docUploadAllowed already refused everyone else); the role is kept with the step.
    const role = depositProofRole(String(me.id), isAdminRow(me), d, await isOfferClient(d, me.id));
    if (!role) return;
    await logEvent("OFFER_STEP", offerId, me.id, { step: "DEPOSIT_PROOF", docId, name: String(fileName || "").slice(0, 120), role });
    // An agent / Admin upload is filed for the client: the document keeps who it was uploaded for (documents.on_behalf_of, best-effort).
    if (role !== "CLIENT" && d.client_user_id && d.client_user_id !== me.id) { try { await db.from("documents").update({ on_behalf_of: d.client_user_id }).eq("id", docId); } catch (_) { /* column is optional */ } }
    const where = await streetFor(d.listing_id);
    await tellSellers(d, ["💵 Comprobante de depósito recibido", "💵 Deposit proof received"], [`${where}: revisa el comprobante de $1,000 y apruébalo en la app.`, `${where}: review the $1,000 proof and approve it in the app.`], "/#tours&offer=" + encodeURIComponent(offerId), "offer-dep");
    if (role !== "CLIENT") { // in-app notice only (no push): the client and followers learn the receipt is in
      for (const u of await buyerSideIds(d)) {
        if (u === me.id || u === d.agent_user_id) continue;
        const l = await userLang(u);
        await noticeTo(u, d.listing_id, "OFFER_CONFIRMATION", es(l, `💵 ${role === "ADMIN" ? "Legacy" : "Tu agente"} subió el comprobante del depósito de $1,000 de ${where}. El vendedor lo revisará.`, `💵 ${role === "ADMIN" ? "Legacy" : "Your agent"} uploaded the $1,000 deposit receipt for ${where}. The seller will review it.`));
      }
    }
  } catch (e) { console.error("deposit proof log failed", (e as Error).message); }
}
// When a tour offer is created: checklist notice to agent + client, and the initial offer to the seller (or Admin).
async function announceTourOffer(d: any, resumed = false) {
  const where = await streetFor(d.listing_id);
  const { value: kv } = await getKv();
  const o = (await offersFor([d.listing_id], kv)).find((x: any) => x.id === d.offer_id);
  const amt = o ? [money(o.offerPrice), o.downPayment ? "enganche/down " + money(o.downPayment) : "", o.monthlyPayment ? money(o.monthlyPayment) + "/mes" : ""].filter(Boolean).join(" · ") : "";
  for (const u of await buyerSideIds(d)) {
    const l = await userLang(u);
    await noticeTo(u, d.listing_id, "OFFER_CONFIRMATION", (resumed ? es(l, `🔄 Oferta reanudada y enviada de nuevo: ${where}${amt ? " · " + amt : ""}. El proceso empieza otra vez: el dueño debe pre-aprobarla.`, `🔄 Offer resumed and sent again: ${where}${amt ? " · " + amt : ""}. The process starts over: the owner must pre-approve it.`) : es(l, `💰 Oferta enviada: ${where}${amt ? " · " + amt : ""}.`, `💰 Offer sent: ${where}${amt ? " · " + amt : ""}.`)) + "\n" + (u === d.client_user_id ? checklistTextClient(l) : checklistText(l)));
  }
  await tellSellers(d, resumed ? ["🔄 Oferta reanudada (nueva)", "🔄 Resumed offer (new)"] : ["💰 Nueva oferta inicial", "💰 New initial offer"], [`${where}${amt ? " · " + amt : ""}. Ábrela para Pre-aprobar o Negar.`, `${where}${amt ? " · " + amt : ""}. Open it to Pre-approve or Deny.`], "/#tours&offer=" + encodeURIComponent(d.offer_id), "offer-new");
}
// Offers for the seller view: the homes this user owns (company member / investor) or, for Admin, every tour offer.
async function sellerOffersFor(me: any, keepDead = false) {
  const isAdm = isAdminRow(me);
  let rows: any[] = [];
  if (isAdm) { const { data } = await db.from("offer_doc_deadlines").select("*").order("created_at", { ascending: false }).limit(100); rows = data || []; }
  else if (isInvestorRow(me)) {
    const cos = await myCompanyIds(me);
    const ors = [cos.size ? `company_id.in.(${[...cos].join(",")})` : "", `investor_id.eq.${me.id}`].filter(Boolean).join(",");
    const { data: hs } = await db.from("listings").select("id").or(ors);
    const hid = (hs || []).map((h: any) => h.id);
    if (cos.has(DEFAULT_SELLER_COMPANY_ID)) { const { data: un } = await db.from("listings").select("id").is("company_id", null).is("investor_id", null); (un || []).forEach((h: any) => hid.push(h.id)); }
    if (cos.has(SIM_SELLER_CO) && isLegacyTestEmail(me.email) && (await toursMode()) !== "on") SIM_SELLER_HOMES.forEach(h => hid.push(h));
    if (hid.length) { const { data } = await db.from("offer_doc_deadlines").select("*").in("listing_id", hid).order("created_at", { ascending: false }).limit(100); rows = data || []; }
  }
  if (!rows.length) return [];
  if ((await toursMode()) !== "on") {
    if (!isAdm && !isLegacyTestEmail(me.email)) return [];
    const ids = [...new Set(rows.flatMap((r: any) => [r.agent_user_id, r.client_user_id]).filter(Boolean))];
    const { data: us } = await db.from("app_users").select("id,email").in("id", ids);
    const test = new Set((us || []).filter((u: any) => isLegacyTestEmail(u.email)).map((u: any) => u.id));
    rows = rows.filter((r: any) => test.has(r.agent_user_id) || test.has(r.client_user_id));
  } else if (!isAdm && !isLegacyTestEmail(me.email)) { const T = await testUserIds(rows.flatMap((r: any) => [r.agent_user_id, r.client_user_id])); rows = rows.filter((r: any) => !T.has(r.agent_user_id) && !T.has(r.client_user_id)); }
  await voidExpired(rows);
  const P = await pipelinesFor(rows);
  const L = await tourListings(rows.map((r: any) => r.listing_id));
  const docIds = [...P.values()].map((p: any) => p.depositDocId).filter(Boolean);
  const { data: docs } = docIds.length ? await db.from("documents").select("id,file_name").in("id", docIds) : { data: [] as any[] };
  const DN = new Map((docs || []).map((x: any) => [x.id, x.file_name]));
  const { data: offerDocs } = await db.from("documents").select("id,listing_id,user_id,category,file_name,created_at").in("listing_id", [...new Set(rows.map((r: any) => r.listing_id))]).limit(300);
  const CO = new Map((await companiesByIds([...new Set(rows.map((r: any) => ownerCompanyIdOf(L.get(r.listing_id))).filter(Boolean) as string[])])).map((c: any) => [c.id, c.name]));
  const OD = await docDescriptions((offerDocs || []).map((x: any) => x.id));
  const slotDesc = (p: any, docId: string) => { for (const x of p?.docPeople || []) for (const f of [...(x.IDS || []), ...(x.INCOME || [])]) if (f.docId === docId) return f.desc || ""; return ""; };
  return rows.map((r: any) => {
    const l = L.get(r.listing_id) || {}, p = P.get(r.offer_id);
    const docsList = (offerDocs || []).filter((x: any) => x.listing_id === r.listing_id && (x.user_id === r.agent_user_id || x.user_id === r.client_user_id || (p.docPeople || []).some((y: any) => y.userId === x.user_id)) && !(p.docRemoved || []).some((y: any) => y.docId === x.id) && new Date(x.created_at).getTime() >= new Date(p.offerAt || r.created_at).getTime()).map((x: any) => ({ id: x.id, name: x.file_name, description: OD.get(x.id) ?? slotDesc(p, x.id), docType: x.category }));
    if (p.dead && !keepDead) return null;
    return { ...p, owner: listingSellerOwner(l, CO), address: streetOnly(l.approx_location?.streetOnly || l.address), city: l.city || "", depositDocName: p.depositDocId ? DN.get(p.depositDocId) || "" : "", documents: docsList };
  }).filter(Boolean);
}
// v39 (9:58 PM): the agent's closings (Dashboard "Cierres"). Agent: own closed deals; Admin: everyone (or ?agentId).
// Sources: offer_closings (outcome CLOSED) + showing-flow deals with a DEAL_CLOSED step. Read-only. Commission only to the
// agent of the deal and Admin (this endpoint is agent/Admin only). Investors' permanent records are not touched.
async function agentClosings(me: any, b: any, lang: string) {
  const isAdm = isAdminRow(me);
  if (!isAdm && !isAgentRow(me)) throw new HttpErr(403, "forbidden", es(lang, "Solo agentes y el administrador.", "Agents and admin only."));
  const agentId = isAdm ? (b.agentId ? String(b.agentId) : null) : me.id;
  let cq = db.from("offer_closings").select("*").eq("outcome", "CLOSED").order("closed_at", { ascending: false }).limit(1000);
  if (agentId) cq = cq.eq("agent_user_id", agentId);
  const { data: cls, error } = await cq;
  if (error) throw new HttpErr(500, "db", error.message);
  let fq = db.from("offer_doc_deadlines").select("*").limit(1000);
  if (agentId) fq = fq.eq("agent_user_id", agentId);
  const { data: flows } = await fq;
  const FL = new Map((flows || []).map((d: any) => [d.offer_id, d]));
  const P = (flows || []).length ? await pipelinesFor(flows || []) : new Map();
  const byOffer = new Map<string, any>();
  for (const c of cls || []) byOffer.set(c.offer_id, { offerId: c.offer_id, listingId: c.listing_id, agentId: c.agent_user_id, clientId: c.buyer_user_id, closingDate: c.closing_date, closedAt: c.closed_at, commissionCents: c.commission_cents ?? null });
  for (const d of flows || []) {
    const p: any = P.get(d.offer_id); if (!p || !p.dealClosedAt) continue;
    const cur = byOffer.get(d.offer_id) || { offerId: d.offer_id, listingId: d.listing_id, agentId: d.agent_user_id, commissionCents: null };
    cur.clientId = d.client_user_id || cur.clientId; cur.agentId = d.agent_user_id || cur.agentId;
    cur.closingDate = cur.closingDate || (p.closingAt ? ctYmdOf(p.closingAt) : ctYmdOf(p.dealClosedAt)); cur.closedAt = cur.closedAt || p.dealClosedAt;
    if (p.amount && p.amount.price) cur.priceCents = Number(p.amount.price);
    cur.flow = true; byOffer.set(d.offer_id, cur);
  }
  const rows = [...byOffer.values()];
  const { value: kv } = await getKv();
  const KO = new Map((kv.offers || []).map((o: any) => [o?.id, o]));
  const uids = [...new Set(rows.flatMap((r: any) => [r.clientId, r.agentId]).filter(Boolean))] as string[];
  const { data: us } = uids.length ? await db.from("app_users").select("id,name,email").in("id", uids) : { data: [] as any[] };
  const U = new Map((us || []).map((u: any) => [u.id, u]));
  const L = await tourListings(rows.map((r: any) => String(r.listingId || "")).filter(Boolean));
  const meTest = isLegacyTestEmail(me.email);
  const out = rows.map((r: any) => {
    const l = L.get(String(r.listingId)) || {}; const k: any = KO.get(r.offerId) || {};
    const cu: any = U.get(r.clientId) || {}; const au: any = U.get(r.agentId) || {};
    const test = isLegacyTestEmail(cu.email) || isLegacyTestEmail(au.email) || String(r.offerId).startsWith("legacytest");
    let price = r.priceCents ?? null;
    if (price == null) { const v = Number(String(k.counterPrice || k.offerPrice || "").replace(/[^0-9.]/g, "")); if (v > 0) price = Math.round(v * 100); }
    return { offerId: r.offerId, listingId: r.listingId, address: String(l.address || "").split(",")[0].trim() || "—", city: l.city || "", clientName: cu.name || "", agentName: au.name || "", agentId: r.agentId || null,
      closingDate: r.closingDate || (r.closedAt ? ctYmdOf(r.closedAt) : null), closedAt: r.closedAt || null, priceCents: price, commissionCents: r.commissionCents, test, simulated: test };
  }).filter((r: any) => isAdm || meTest || !r.test) // real agents never see test deals
    .sort((a: any, b2: any) => String(b2.closingDate || "").localeCompare(String(a.closingDate || "")));
  return { ok: true, closings: out, today: chicagoYmd() };
}
// ---------- v47 (Nov 26, 2026): clients that follow an offer (offer_clients) ----------
// The agent who made an offer, or any Admin, can add a client account to it so the client follows it read-only:
// status, counteroffer, accepted / pending, and its timeline, plus the same in-app/push notices the buyer side gets.
// The client can never edit, accept, counter, upload or decide. Only the API (service role) reads offer_clients; RLS denies anon.
// legacytest accounts and real accounts never mix: a test offer only takes legacytest clients and vice versa.
const OFFER_CLIENTS_MAX = 10;
let ocReady: { at: number; ok: boolean } | null = null;
async function offerClientsReady() {
  if (ocReady && Date.now() - ocReady.at < 15000) return ocReady.ok;
  const { error } = await db.from("offer_clients").select("offer_id").limit(1);
  ocReady = { at: Date.now(), ok: !error };
  return ocReady.ok;
}
async function offerFollowerMap(offerIds: string[]) {
  const m = new Map<string, any[]>();
  const ids = [...new Set((offerIds || []).filter(Boolean).map(String))];
  if (!ids.length || !(await offerClientsReady())) return m;
  const { data } = await db.from("offer_clients").select("offer_id,client_user_id,added_by,created_at").in("offer_id", ids).order("created_at", { ascending: true });
  (data || []).forEach((r: any) => { const a = m.get(r.offer_id) || []; a.push(r); m.set(r.offer_id, a); });
  return m;
}
async function offerFollowerIds(offerId: string) {
  return ((await offerFollowerMap([offerId])).get(String(offerId)) || []).map((r: any) => String(r.client_user_id));
}
// Agent + tour client + every client following the offer. Followers of a test offer are kept to legacytest accounts.
async function buyerSideIds(d: any) {
  const ids = new Set<string>([d?.agent_user_id, d?.client_user_id].filter(Boolean).map(String));
  if (d?.offer_id) {
    let f = await offerFollowerIds(d.offer_id);
    if (f.length && (await isTestFlow(d))) f = (await scopeToTest(f)).filter((x: string) => f.includes(x));
    f.forEach((x: string) => ids.add(x));
  }
  return [...ids];
}
// Who may manage the clients of an offer: Admin, or the agent who made it.
async function offerClientCtx(me: any, offerId: string, lang: string) {
  const id = String(offerId || "").trim();
  if (!id) throw new HttpErr(400, "no_offer", es(lang, "Falta la oferta.", "The offer is missing."));
  if (!(await offerClientsReady())) throw new HttpErr(503, "offer_clients_off", es(lang, "Esta opción todavía no está activa.", "This option is not active yet."));
  const { value: kv } = await getKv();
  const [{ data: d }, { data: o }] = await Promise.all([
    db.from("offer_doc_deadlines").select("*").eq("offer_id", id).maybeSingle(),
    db.from("offers").select("id,listing_id,user_id,status,counter_price,counter_down,counter_monthly").eq("id", id).maybeSingle(),
  ]);
  const k = (kv.offers || []).find((x: any) => x && x.id === id) || null;
  if (!d && !o && !k) throw new HttpErr(404, "no_offer", es(lang, "No encontramos esa oferta.", "We could not find that offer."));
  const makerId = String(d?.agent_user_id || o?.user_id || k?.userId || "");
  const listingId = String(d?.listing_id || o?.listing_id || k?.listingId || "");
  const isAdm = isAdminRow(me);
  const isMaker = !!makerId && makerId === me.id && isAgentRow(me);
  if (!isAdm && !isMaker) throw new HttpErr(403, "forbidden", es(lang, "Solo el agente que hizo la oferta o el administrador pueden agregar clientes.", "Only the agent who made the offer or the admin can add clients."));
  const partyIds = [makerId, d?.client_user_id].filter(Boolean).map(String);
  const { data: party } = partyIds.length ? await db.from("app_users").select("id,email").in("id", partyIds) : { data: [] as any[] };
  const test = (party || []).some((u: any) => isLegacyTestEmail(u.email)) || id.startsWith("legacytest") || listingId.startsWith("legacytest");
  return { id, d: d || null, o: o || null, k, kv, makerId, listingId, tourClientId: d?.client_user_id ? String(d.client_user_id) : "", isAdm, test };
}
function clientOut(u: any, r?: any) { return { id: u.id, name: u.name || "", email: u.email || "", addedAt: r?.created_at || null }; }
// The agent's own linked clients (buyer profiles), for the picker.
function linkedClientIdsOf(kv: any, agentId: string) {
  const myAp = new Set((kv.agentProfiles || []).filter((a: any) => a.userId === agentId).map((a: any) => a.id));
  return [...new Set((kv.buyerProfiles || []).filter((b: any) => myAp.has(b.agentId)).map((b: any) => String(b.userId)))] as string[];
}
const OFFER_OVER = new Set(["REJECTED", "DECLINED", "WITHDRAWN", "FELL_THROUGH", "CLOSED", "INVALIDATED", "CANCELLED", "CANCELED", "DELETED", "EXPIRED"]);
// v48: an offer made outside a showing joins the showing-offer flow the first time a client is added:
// an offer_doc_deadlines row with tour_id null. The maker (if an agent) is the agent; added clients are the buyer side.
// A decision already made in Admin › Ofertas carries over (pre-approval starts the 12 h / 72 h clocks now).
async function ensureFlowRow(c: any, me: any) {
  if (c.d) return c.d;
  if (!(await toursReady()) || !c.listingId) return null;
  const { data: maker } = c.makerId ? await db.from("app_users").select("id,email,role").eq("id", c.makerId).maybeSingle() : { data: null as any };
  const row: any = { offer_id: c.id, tour_id: null, listing_id: c.listingId, agent_user_id: maker && isAgentRow(maker) ? maker.id : null, client_user_id: null, due_at: new Date(Date.now() + TOUR_OFFER_DOC_HOURS * 3600e3).toISOString(), created_at: now() };
  const { error } = await db.from("offer_doc_deadlines").insert(row);
  if (error) { const { data: again } = await db.from("offer_doc_deadlines").select("*").eq("offer_id", c.id).maybeSingle(); return again || null; }
  const o: any = c.o || {}, k: any = c.k || {};
  const st = String(o.status || k.status || "SUBMITTED").toUpperCase();
  const cp = Number(o.counter_price ?? k.counterPrice ?? 0);
  if (st === "ACCEPTED") await applyOfferDecision(row, me.id, true, "Aprobada en Admin › Ofertas", null);
  else if (st === "COUNTERED" && cp > 0) await logEvent("OFFER_STEP", c.id, "legacy-admin-offers", { step: "COUNTER", price: cp, down: Number(o.counter_down ?? k.counterDown ?? 0) || null, monthly: Number(o.counter_monthly ?? k.counterMonthly ?? 0) || null, note: "" });
  else background(announceTourOffer(row));
  return row;
}
async function offerClientsList(me: any, b: any, lang: string) {
  const c = await offerClientCtx(me, b.offerId, lang);
  const rows = (await offerFollowerMap([c.id])).get(c.id) || [];
  const linked = linkedClientIdsOf(c.kv, c.isAdm ? c.makerId : me.id);
  const need = [...new Set([...rows.map((r: any) => r.client_user_id), ...linked, c.tourClientId].filter(Boolean))];
  const { data: us } = need.length ? await db.from("app_users").select("id,name,email,role").in("id", need) : { data: [] as any[] };
  const U = new Map((us || []).map((u: any) => [u.id, u]));
  const followIds = new Set(rows.map((r: any) => r.client_user_id));
  const clients = rows.map((r: any) => U.get(r.client_user_id) ? clientOut(U.get(r.client_user_id), r) : null).filter(Boolean);
  const candidates = linked.map((id: string) => U.get(id)).filter((u: any) => u && u.role === "BUYER" && !isAdminRow(u) && !followIds.has(u.id) && u.id !== c.tourClientId && isLegacyTestEmail(u.email) === c.test).map((u: any) => clientOut(u));
  const tc = c.tourClientId ? U.get(c.tourClientId) : null;
  return { ok: true, offerId: c.id, clients, candidates, tourClient: tc ? clientOut(tc) : null, max: OFFER_CLIENTS_MAX, canSearchEmail: true, invitesReady: await offerInvitesReady(), invites: (await pendingInvitesFor(c.id)).map(inviteOut), flow: !!c.d };
}
async function offerClientsAdd(me: any, b: any, lang: string) {
  const c = await offerClientCtx(me, b.offerId, lang);
  const email = String(b.email || "").trim().toLowerCase();
  const clientId = String(b.clientId || "").trim();
  if (!email && !clientId) throw new HttpErr(400, "client_required", es(lang, "Elige un cliente.", "Choose a client."));
  // v49 (Fernando): an email (agent or Admin) is an invitation; own connected clients are added right away.
  if (!clientId) return await offerInviteCreate(me, c, email, lang);
  let q = db.from("app_users").select("id,name,email,role,preferred_lang");
  q = clientId ? q.eq("id", clientId) : q.ilike("email", email.replace(/[%_\\]/g, (m) => "\\" + m));
  const { data: found } = await q.limit(2);
  const u = (found || []).find((x: any) => clientId ? x.id === clientId : String(x.email || "").toLowerCase() === email) || null;
  const notFound = es(lang, "No encontramos una cuenta de cliente con ese correo. Pídele que cree su cuenta primero.", "We could not find a client account with that email. Ask them to create their account first.");
  if (!u || u.role !== "BUYER" || isAdminRow(u) || isAgentRow(u)) throw new HttpErr(404, "client_not_found", notFound);
  // Agents pick from their own linked clients, or find any existing client account by email.
  if (!c.isAdm && !linkedClientIdsOf(c.kv, me.id).includes(u.id)) throw new HttpErr(403, "not_your_client", es(lang, "Ese cliente no está conectado contigo. Solo puedes agregar a tus propios clientes.", "That client is not connected with you. You can only add your own clients."));
  if (isLegacyTestEmail(u.email) !== c.test) throw new HttpErr(409, "test_mix", es(lang, "Las cuentas de prueba y las cuentas reales no se pueden mezclar.", "Test accounts and real accounts can't be mixed."));
  if (u.id === c.tourClientId) throw new HttpErr(409, "already_client", es(lang, "Esta persona ya es el cliente de esta oferta.", "This person is already this offer's client."));
  const rows = (await offerFollowerMap([c.id])).get(c.id) || [];
  if (rows.some((r: any) => r.client_user_id === u.id)) return { ok: true, already: true, client: clientOut(u) };
  const closedMsg = es(lang, "Esta oferta ya terminó (rechazada, anulada, cerrada o retirada).", "This offer is already over (rejected, voided, closed or withdrawn).");
  if (c.d) { const p0 = (await pipelinesFor([c.d])).get(c.id); if (p0 && p0.dead) throw new HttpErr(409, "offer_closed", closedMsg); }
  else if (OFFER_OVER.has(String(c.o?.status || c.k?.status || "SUBMITTED").toUpperCase())) throw new HttpErr(409, "offer_closed", closedMsg);
  if (rows.length + (await pendingInvitesFor(c.id)).length >= OFFER_CLIENTS_MAX) throw new HttpErr(409, "too_many", es(lang, `Máximo ${OFFER_CLIENTS_MAX} clientes por oferta (contando invitaciones pendientes).`, `Up to ${OFFER_CLIENTS_MAX} clients per offer (pending invitations count).`));
  const { at, flow } = await attachOfferClient(c, u, me.id, me);
  return { ok: true, client: clientOut(u, { created_at: at }), flow };
}
// ---------- v49: invite a co-buyer to an offer by email ----------
// The agent who made the offer (or Admin) types any email. Existing client account: email + in-app invitation to
// Accept / Decline. No account yet: email invitation to create one; when that email signs up and is verified, the
// account joins the offer automatically. Opaque token (only its SHA-256 is stored), 14-day expiry, cancellable.
const OFFER_INVITE_DAYS = 14;
const OFFER_INVITE_DAILY_MAX = 30;
let oiReady: { at: number; ok: boolean } | null = null;
async function offerInvitesReady() {
  if (oiReady && Date.now() - oiReady.at < 15000) return oiReady.ok;
  const { error } = await db.from("offer_client_invites").select("id").limit(1);
  oiReady = { at: Date.now(), ok: !error };
  return oiReady.ok;
}
const inviteOut = (r: any) => ({ id: r.id, email: r.email, hasAccount: !!r.user_id, createdAt: r.created_at, expiresAt: r.expires_at, emailSent: !!r.email_sent_at });
async function pendingInvitesFor(offerId: string) {
  if (!(await offerInvitesReady())) return [] as any[];
  const { data } = await db.from("offer_client_invites").select("*").eq("offer_id", offerId).eq("status", "PENDING").gt("expires_at", now()).order("created_at", { ascending: true });
  return data || [];
}
async function inviterName(id: string | null) {
  if (!id) return "";
  const { data } = await db.from("app_users").select("name,role").eq("id", id).maybeSingle();
  if (!data || isAdminRow(data)) return "";
  return String(data.name || "").trim();
}
// Spanish first, English second. Generic on purpose: street + city only, no price, lockbox, commission or seller contact.
function offerInviteMail(o: { who: string; place: string; url: string; expiresEs: string; expiresEn: string; hasAccount: boolean }) {
  const whoEs = o.who || "El equipo de Legacy - Owner Finance", whoEn = o.who || "The Legacy - Owner Finance team";
  const placeEs = o.place ? ` en ${o.place}` : "", placeEn = o.place ? ` on ${o.place}` : "";
  const es1 = `¡Hola! ${whoEs} te invitó a unirte como comprador a una oferta${placeEs}.`;
  const es2 = "En la app podrás ver el avance de la oferta, subir tus documentos (identificación, comprobantes de ingreso y del depósito) y recibir los avisos de cada paso.";
  const es3 = o.hasAccount ? "Para aceptar o rechazar la invitación, abre el enlace e inicia sesión con este correo." : "Para unirte, abre el enlace y crea tu cuenta con este correo. Cuando confirmes tu correo, quedarás conectado a la oferta automáticamente.";
  const es4 = `La invitación vence el ${o.expiresEs}. Si no esperabas este correo, puedes ignorarlo.`;
  const en1 = `Hi! ${whoEn} invited you to join an offer${placeEn} as a buyer.`;
  const en2 = "In the app you can follow the offer, upload your documents (ID, proof of income and deposit proof) and get a notice at every step.";
  const en3 = o.hasAccount ? "To accept or decline, open the link and log in with this email." : "To join, open the link and create your account with this email. Once you confirm your email, you will be connected to the offer automatically.";
  const en4 = `The invitation expires on ${o.expiresEn}. If you weren't expecting this email, you can ignore it.`;
  const btnEs = o.hasAccount ? "Ver la invitación" : "Crear mi cuenta", btnEn = o.hasAccount ? "View the invitation" : "Create my account";
  const subject = "Te invitaron a una oferta · You're invited to an offer | Legacy - Owner Finance";
  const foot = "Legacy - Owner Finance · Brokered by KLC Real Estate, LLC · (405) 338-4124 · legacyownerfinance.net";
  const text = `Legacy - Owner Finance\nBrokered by KLC Real Estate, LLC\n\n${es1}\n\n${es2}\n\n${es3}\n${btnEs}: ${o.url}\n\n${es4}\n\n— English —\n\n${en1}\n\n${en2}\n\n${en3}\n${btnEn}: ${o.url}\n\n${en4}\n\n${foot}`;
  const p = (s: string) => `<p style="margin:0 0 12px;line-height:1.5">${htmlEscape(s)}</p>`;
  const btn = (s: string) => `<p style="margin:16px 0 18px"><a href="${htmlEscape(o.url)}" style="background:#0b1f3a;color:#f8d57e;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">${htmlEscape(s)}</a></p>`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokered by KLC Real Estate, LLC</p>`
    + `<div lang="es"><h3 style="margin:18px 0 10px">👥 Te invitaron a una oferta</h3>${p(es1)}${p(es2)}${p(es3)}${btn(btnEs)}${p(es4)}</div>`
    + `<hr style="border:none;border-top:1px solid #e5d9b6;margin:22px 0">`
    + `<div lang="en"><h3 style="margin:0 0 10px">👥 You're invited to an offer</h3>${p(en1)}${p(en2)}${p(en3)}${btn(btnEn)}${p(en4)}</div>`
    + `<p style="font-size:12px;color:#777;margin-top:22px">${htmlEscape(foot)}</p></div>`;
  return { subject, text, html };
}
const inviteDay = (iso: string, lang: string) => new Intl.DateTimeFormat(lang === "en" ? "en-US" : "es-US", { timeZone: "America/Chicago", year: "numeric", month: "long", day: "numeric" }).format(new Date(iso));
// Shared by direct adds, invite acceptance and sign-up auto-join: link the account, tell them once, open the buyer flow.
async function attachOfferClient(c: any, u: any, addedBy: string | null, actor: any, viaFamily?: string) {
  const at = now();
  const row: any = { offer_id: c.id, client_user_id: u.id, added_by: addedBy, created_at: at };
  if (viaFamily) row.via_family = viaFamily;
  const { error } = await db.from("offer_clients").insert(row);
  if (error && error.code !== "23505") throw new HttpErr(500, "db", error.message);
  if (!viaFamily && !error) { try { await db.from("family_offer_exclusions").delete().eq("offer_id", c.id).eq("user_id", u.id); } catch (_) { /* table may not exist yet */ } background(familySyncFor(u.id, actor, true)); } // v52: the rest of their Family joins too
  try {
    const where = c.listingId ? await streetFor(c.listingId) : "";
    const l = u.preferred_lang === "en" ? "en" : "es";
    const title = es(l, "👥 Te agregaron a una oferta", "👥 You were added to an offer");
    const body = es(l, `${where ? where + ": " : ""}ya eres comprador en esta oferta. Sube tus documentos y haz tus pasos en la app; tu agente maneja los términos con el dueño.`, `${where ? where + ": " : ""}you are now a buyer on this offer. Upload your documents and do your steps in the app; your agent handles the terms with the owner.`);
    background(pushToUser(u.id, { title, body: body.slice(0, 300), url: "/#tours&offer=" + encodeURIComponent(c.id), tag: "offer-follow-" + c.id, lang: l }));
    background(noticeTo(u.id, c.listingId || null, "OFFER_CONFIRMATION", title + "\n" + body));
  } catch (e) { console.error("follow notice failed", (e as Error).message); }
  let flow = !!c.d;
  if (!c.d) { try { flow = !!(await ensureFlowRow(c, actor)); } catch (e) { console.error("flow row failed", (e as Error).message); } }
  return { at, flow };
}
// Offer context without the maker check (invite acceptance / auto-join act on behalf of the inviter).
async function offerCtxForInvite(inv: any) {
  const { value: kv } = await getKv();
  const [{ data: d }, { data: o }] = await Promise.all([
    db.from("offer_doc_deadlines").select("*").eq("offer_id", inv.offer_id).maybeSingle(),
    db.from("offers").select("id,listing_id,user_id,status,counter_price,counter_down,counter_monthly").eq("id", inv.offer_id).maybeSingle(),
  ]);
  const k = (kv.offers || []).find((x: any) => x && x.id === inv.offer_id) || null;
  if (!d && !o && !k) return null;
  return { id: inv.offer_id, d: d || null, o: o || null, k, kv, makerId: String(d?.agent_user_id || o?.user_id || k?.userId || ""), listingId: String(d?.listing_id || o?.listing_id || k?.listingId || ""), tourClientId: d?.client_user_id ? String(d.client_user_id) : "" };
}
async function offerIsOver(c: any) {
  if (c.d) { const p0 = (await pipelinesFor([c.d])).get(c.id); return !!(p0 && p0.dead); }
  return OFFER_OVER.has(String(c.o?.status || c.k?.status || "SUBMITTED").toUpperCase());
}
async function offerInviteCreate(me: any, c: any, email: string, lang: string) {
  if (!(await offerInvitesReady())) throw new HttpErr(503, "offer_invites_off", es(lang, "Las invitaciones por correo todavía no están activas.", "Email invitations are not active yet."));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) throw new HttpErr(400, "bad_email", es(lang, "Ingresa un correo válido.", "Please enter a valid email."));
  if (isLegacyTestEmail(email) !== c.test) throw new HttpErr(409, "test_mix", es(lang, "Las cuentas de prueba y las cuentas reales no se pueden mezclar.", "Test accounts and real accounts can't be mixed."));
  const { data: found } = await db.from("app_users").select("id,name,email,role,preferred_lang").ilike("email", email.replace(/[%_\\]/g, (m) => "\\" + m)).limit(2);
  const u = (found || []).find((x: any) => String(x.email || "").toLowerCase() === email) || null;
  if (u && (u.role !== "BUYER" || isAdminRow(u) || isAgentRow(u))) throw new HttpErr(409, "not_a_client", es(lang, "Ese correo es de una cuenta de agente, inversionista o administrador, no de un cliente.", "That email belongs to an agent, investor or admin account, not a client."));
  if (u && u.id === c.tourClientId) throw new HttpErr(409, "already_client", es(lang, "Esta persona ya es el cliente de esta oferta.", "This person is already this offer's client."));
  const rows = (await offerFollowerMap([c.id])).get(c.id) || [];
  if (u && rows.some((r: any) => r.client_user_id === u.id)) return { ok: true, already: true, client: clientOut(u) };
  if (await offerIsOver(c)) throw new HttpErr(409, "offer_closed", es(lang, "Esta oferta ya terminó (rechazada, anulada, cerrada o retirada).", "This offer is already over (rejected, voided, closed or withdrawn)."));
  const pend = await pendingInvitesFor(c.id);
  if (pend.some((r: any) => r.email === email)) throw new HttpErr(409, "invite_pending", es(lang, "Ya hay una invitación pendiente para ese correo. Cancélala si quieres enviar otra.", "There is already a pending invitation for that email. Cancel it if you want to send a new one."));
  if (rows.length + pend.length >= OFFER_CLIENTS_MAX) throw new HttpErr(409, "too_many", es(lang, `Máximo ${OFFER_CLIENTS_MAX} clientes por oferta (contando invitaciones pendientes).`, `Up to ${OFFER_CLIENTS_MAX} clients per offer (pending invitations count).`));
  const { count } = await db.from("offer_client_invites").select("id", { count: "exact", head: true }).eq("invited_by", me.id).gt("created_at", new Date(Date.now() - 864e5).toISOString());
  if ((count || 0) >= OFFER_INVITE_DAILY_MAX) throw new HttpErr(429, "too_many_invites", es(lang, "Enviaste muchas invitaciones hoy. Intenta mañana.", "You sent many invitations today. Please try tomorrow."));
  const token = newAdminInviteToken(), token_hash = await sha(token), ts = now();
  const expires_at = new Date(Date.now() + OFFER_INVITE_DAYS * 864e5).toISOString();
  const id = uid();
  const { error } = await db.from("offer_client_invites").insert({ id, offer_id: c.id, email, user_id: u ? u.id : null, token_hash, invited_by: me.id, status: "PENDING", lang: u?.preferred_lang || lang, created_at: ts, expires_at });
  if (error) throw new HttpErr(500, "db", error.message);
  const url = PUBLIC_APP_ORIGIN + "/#offer-invite&t=" + encodeURIComponent(token);
  const place = c.listingId ? await streetFor(c.listingId) : "";
  let emailSent = false;
  try {
    const m = offerInviteMail({ who: await inviterName(me.id), place, url, expiresEs: inviteDay(expires_at, "es"), expiresEn: inviteDay(expires_at, "en"), hasAccount: !!u });
    await sendMail(email, m.subject, m.html, m.text);
    emailSent = true;
    await db.from("offer_client_invites").update({ email_sent_at: now() }).eq("id", id);
  } catch (e) { console.error("offer invite email failed", (e as Error).message); }
  if (u) {
    const l = u.preferred_lang === "en" ? "en" : "es";
    const title = es(l, "👥 Te invitaron a una oferta", "👥 You're invited to an offer");
    const body = es(l, `${place ? place + ": " : ""}te invitaron a unirte como comprador. Ábrela para Aceptar o Rechazar.`, `${place ? place + ": " : ""}you were invited to join as a buyer. Open it to Accept or Decline.`);
    background(pushToUser(u.id, { title, body, url: "/#dashboard&offerinvites=1", tag: "offer-invite-" + id, lang: l }));
    background(noticeTo(u.id, c.listingId || null, "OFFER_CONFIRMATION", title + "\n" + body));
  }
  return { ok: true, invited: true, invite: { id, email, hasAccount: !!u, createdAt: ts, expiresAt: expires_at, emailSent }, emailSent };
}
async function inviteByToken(token: string) {
  const t = String(token || "").trim(); if (!t || t.length > 200) return null;
  const { data } = await db.from("offer_client_invites").select("*").eq("token_hash", await sha(t)).maybeSingle();
  return data;
}
const inviteLive = (r: any) => !!r && r.status === "PENDING" && Date.parse(String(r.expires_at)) > Date.now();
const inviteBad = (lang: string) => new HttpErr(400, "bad_invite", es(lang, "Esta invitación no es válida, ya se usó, se canceló o venció.", "This invitation is invalid, already used, cancelled or expired."));
async function invitePublic(r: any) {
  const c = await offerCtxForInvite(r);
  const place = c?.listingId ? await streetFor(c.listingId) : "";
  return { id: r.id, offerId: r.offer_id, place, who: await inviterName(r.invited_by), expiresAt: r.expires_at, email: r.email, hasAccount: !!r.user_id || !!(await rowByEmail(r.email)) };
}
async function offerInvitePreview(b: any, lang: string) {
  if (!(await offerInvitesReady())) throw inviteBad(lang);
  const r = await inviteByToken(b.token);
  if (!inviteLive(r)) throw inviteBad(lang);
  return { ok: true, invite: await invitePublic(r) };
}
async function myOfferInvites(me: any) {
  if (!me || me.role !== "BUYER" || !(await offerInvitesReady())) return [] as any[];
  const { data } = await db.from("offer_client_invites").select("*").eq("email", String(me.email || "").toLowerCase()).eq("status", "PENDING").gt("expires_at", now()).limit(20);
  const out: any[] = [];
  for (const r of data || []) out.push(await invitePublic(r));
  return out;
}
async function joinFromInvite(r: any, me: any, lang: string) {
  const c = await offerCtxForInvite(r);
  if (!c || (await offerIsOver(c))) { await db.from("offer_client_invites").update({ status: "CANCELLED", responded_at: now() }).eq("id", r.id); throw new HttpErr(409, "offer_closed", es(lang, "Esta oferta ya terminó.", "This offer is already over.")); }
  const testOffer = c.id.startsWith("legacytest") || c.listingId.startsWith("legacytest") || isLegacyTestEmail(r.email);
  if (isLegacyTestEmail(me.email) !== testOffer) throw new HttpErr(409, "test_mix", es(lang, "Las cuentas de prueba y las cuentas reales no se pueden mezclar.", "Test accounts and real accounts can't be mixed."));
  const rows = (await offerFollowerMap([c.id])).get(c.id) || [];
  const isIn = me.id === c.tourClientId || rows.some((x: any) => x.client_user_id === me.id);
  if (!isIn && rows.length >= OFFER_CLIENTS_MAX) throw new HttpErr(409, "too_many", es(lang, `Esta oferta ya tiene ${OFFER_CLIENTS_MAX} clientes.`, `This offer already has ${OFFER_CLIENTS_MAX} clients.`));
  const { data: claimed } = await db.from("offer_client_invites").update({ status: "ACCEPTED", responded_at: now(), user_id: me.id }).eq("id", r.id).eq("status", "PENDING").select("id").maybeSingle();
  if (!claimed) throw inviteBad(lang);
  let flow = !!c.d;
  if (!isIn) {
    const { data: inviter } = r.invited_by ? await db.from("app_users").select("*").eq("id", r.invited_by).maybeSingle() : { data: null as any };
    flow = (await attachOfferClient(c, me, r.invited_by || null, inviter || me)).flow;
  }
  let agentLink = "skip";
  if (r.invited_by) { const { data: inv2 } = await db.from("app_users").select("id,role,email,is_owner").eq("id", r.invited_by).maybeSingle(); if (inv2 && isAgentRow(inv2) && !isAdminRow(inv2)) agentLink = await connectClientToAgent(me.id, r.invited_by, "offer_invite"); } // v52 (A)
  await tellInviter(r, me, true);
  return { ok: true, offerId: c.id, flow, agentLink };
}
async function tellInviter(r: any, me: any, accepted: boolean) {
  try {
    if (!r.invited_by) return;
    const c = await offerCtxForInvite(r);
    const place = c?.listingId ? await streetFor(c.listingId) : "";
    const l = await userLang(r.invited_by);
    const who = String(me.name || "").trim() || r.email;
    const title = accepted ? es(l, "✅ Invitación aceptada", "✅ Invitation accepted") : es(l, "✕ Invitación rechazada", "✕ Invitation declined");
    const body = accepted ? es(l, `${who} se unió como comprador a la oferta${place ? " de " + place : ""}.`, `${who} joined the offer${place ? " on " + place : ""} as a buyer.`) : es(l, `${who} rechazó la invitación a la oferta${place ? " de " + place : ""}. No se agregó a nadie.`, `${who} declined the invitation to the offer${place ? " on " + place : ""}. Nobody was added.`);
    background(pushToUser(r.invited_by, { title, body, url: "/#tours&offer=" + encodeURIComponent(r.offer_id), tag: "offer-invite-ans-" + r.id, lang: l }));
    background(noticeTo(r.invited_by, c?.listingId || null, "OFFER_CONFIRMATION", title + "\n" + body));
  } catch (e) { console.error("inviter notice failed", (e as Error).message); }
}
async function offerInviteRespond(me: any, b: any, lang: string) {
  if (!(await offerInvitesReady())) throw inviteBad(lang);
  let r: any = null;
  if (b.token) r = await inviteByToken(b.token);
  else if (b.inviteId) { const { data } = await db.from("offer_client_invites").select("*").eq("id", String(b.inviteId)).maybeSingle(); r = data; }
  if (!inviteLive(r)) throw inviteBad(lang);
  if (String(me.email || "").toLowerCase() !== String(r.email).toLowerCase()) throw new HttpErr(403, "wrong_account", es(lang, `Esta invitación es para ${r.email}. Inicia sesión con ese correo.`, `This invitation is for ${r.email}. Log in with that email.`));
  if (me.role !== "BUYER" || isAdminRow(me) || isAgentRow(me)) throw new HttpErr(409, "not_a_client", es(lang, "Solo una cuenta de cliente puede unirse como comprador.", "Only a client account can join as a buyer."));
  if (String(b.answer || "") === "decline") {
    const { data: done } = await db.from("offer_client_invites").update({ status: "DECLINED", responded_at: now(), user_id: me.id }).eq("id", r.id).eq("status", "PENDING").select("id").maybeSingle();
    if (!done) throw inviteBad(lang);
    await tellInviter(r, me, false);
    return { ok: true, declined: true };
  }
  return await joinFromInvite(r, me, lang);
}
// Sign-up auto-join: invitations sent to an email that had no account join once that account's email is verified.
async function claimSignupInvites(r: any) {
  try {
    if (!r || r.role !== "BUYER" || !r.email_verified || !(await offerInvitesReady())) return;
    const { data } = await db.from("offer_client_invites").select("*").eq("email", String(r.email || "").toLowerCase()).eq("status", "PENDING").is("user_id", null).gt("expires_at", now()).limit(10);
    for (const inv of data || []) { try { await joinFromInvite(inv, r, r.preferred_lang === "en" ? "en" : "es"); } catch (e) { console.error("auto-join failed", (e as Error).message); } }
  } catch (e) { console.error("claim invites failed", (e as Error).message); }
}
async function offerInviteCancel(me: any, b: any, lang: string) {
  const c = await offerClientCtx(me, b.offerId, lang);
  const { data } = await db.from("offer_client_invites").update({ status: "CANCELLED", responded_at: now() }).eq("id", String(b.inviteId || "")).eq("offer_id", c.id).eq("status", "PENDING").select("id").maybeSingle();
  if (!data) throw new HttpErr(404, "no_invite", es(lang, "Esa invitación ya no está pendiente.", "That invitation is no longer pending."));
  return { ok: true };
}
// ---------- v52: (A) accepted offer invites connect the client to the inviting agent; (B) Familia ----------
const isClientAcct = (u: any) => !!u && u.role === "BUYER" && !isAdminRow(u) && !isAgentRow(u);
// Connect a client to an agent exactly like a code link (buyerProfiles[].agentId + assignedAutomatically:false).
// Never replaces a different connected agent. Returns "connected" | "already" | "other_agent" | "skip".
async function connectClientToAgent(clientId: string, agentUserId: string, via: string) {
  try {
    if (!clientId || !agentUserId) return "skip";
    const { value: kv } = await getKv();
    const ap = (kv.agentProfiles || []).find((a: any) => a && a.userId === agentUserId);
    if (!ap) return "skip";
    const { data: arow } = await db.from("app_users").select("id,email,role,name,phone,avatar_url,brokerage,agent_profile,preferred_lang").eq("id", agentUserId).maybeSingle();
    if (!arow || !agentInGoodStanding(arow, kv)) return "skip";
    const { data: crow } = await db.from("app_users").select("id,email,role,name,buyer_profile").eq("id", clientId).maybeSingle();
    if (!isClientAcct(crow)) return "skip";
    if (isLegacyTestEmail(crow!.email) !== isLegacyTestEmail(arow.email)) return "skip"; // no test/real mixing
    kv.buyerProfiles = kv.buyerProfiles || [];
    let bi = kv.buyerProfiles.findIndex((x: any) => x && x.userId === clientId);
    if (bi >= 0 && hasConnectedAgent(kv.buyerProfiles[bi])) return String(kv.buyerProfiles[bi].agentId) === String(ap.id) ? "already" : "other_agent";
    const ts = now();
    if (bi < 0) { kv.buyerProfiles.push({ ...(crow!.buyer_profile || {}), id: crow!.buyer_profile?.id || uid(), userId: clientId, createdAt: ts }); bi = kv.buyerProfiles.length - 1; }
    kv.buyerProfiles[bi] = { ...kv.buyerProfiles[bi], agentId: ap.id, assignedAutomatically: false, linkedVia: via, linkedAt: ts };
    await putKv(kv);
    await db.from("app_users").update({ buyer_profile: kv.buyerProfiles[bi], updated_at: ts }).eq("id", clientId);
    return "connected";
  } catch (e) { console.error("connect client failed", (e as Error).message); return "skip"; }
}
// (A) backfill: every ACCEPTED offer invite sent by an agent → connect (idempotent). Admin only.
async function offerInvitesBackfillAgents(me: any) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden");
  const { data } = await db.from("offer_client_invites").select("id,user_id,invited_by").eq("status", "ACCEPTED").not("user_id", "is", null).not("invited_by", "is", null).limit(1000);
  const out: Record<string, number> = { connected: 0, already: 0, other_agent: 0, skip: 0 };
  for (const r of data || []) { const res = await connectClientToAgent(r.user_id, r.invited_by, "offer_invite_backfill"); out[res] = (out[res] || 0) + 1; }
  return { ok: true, checked: (data || []).length, ...out };
}

// ----- (B) Familia: clients searching together (one family per client, up to FAMILY_MAX members) -----
const FAMILY_MAX = 6, FAMILY_INVITE_DAYS = 14, FAMILY_INVITE_DAILY_MAX = 20;
let famReady: { at: number; ok: boolean } | null = null;
async function familiesReady() {
  if (famReady && Date.now() - famReady.at < 15000) return famReady.ok;
  const a = await db.from("families").select("id").limit(1);
  const b = a.error ? a : await db.from("family_members").select("user_id").limit(1);
  const c0 = b.error ? b : await db.from("family_invites").select("id").limit(1);
  const c = c0.error ? c0 : await db.from("family_offer_exclusions").select("offer_id").limit(1);
  famReady = { at: Date.now(), ok: !c.error };
  return famReady.ok;
}
const famOff = (lang: string) => new HttpErr(503, "families_off", es(lang, "Familia todavía no está activa.", "Family is not active yet."));
async function familyOf(userId: string) {
  const { data } = await db.from("family_members").select("family_id,user_id,role,joined_at").eq("user_id", userId).maybeSingle();
  if (!data) return null;
  const { data: f } = await db.from("families").select("*").eq("id", data.family_id).maybeSingle();
  return f ? { family: f, me: data } : null;
}
async function familyMemberRows(fid: string) {
  const { data } = await db.from("family_members").select("family_id,user_id,role,joined_at").eq("family_id", fid).order("joined_at", { ascending: true });
  return data || [];
}
async function familyPendingInvites(fid: string) {
  const { data } = await db.from("family_invites").select("*").eq("family_id", fid).eq("status", "PENDING").gt("expires_at", now()).order("created_at", { ascending: true });
  return data || [];
}
function clientOnly(me: any, lang: string) {
  if (!isClientAcct(me)) throw new HttpErr(403, "clients_only", es(lang, "Familia es solo para cuentas de clientes.", "Family is for client accounts only."));
}
async function familyCreate(me: any, lang: string) {
  clientOnly(me, lang);
  if (!(await familiesReady())) throw famOff(lang);
  const cur = await familyOf(me.id);
  if (cur) return cur.family;
  const id = uid(), ts = now();
  const { error } = await db.from("families").insert({ id, created_by: me.id, test: isLegacyTestEmail(me.email), created_at: ts });
  if (error) throw new HttpErr(500, "db", error.message);
  const { error: e2 } = await db.from("family_members").insert({ family_id: id, user_id: me.id, role: "CREATOR", joined_at: ts });
  if (e2) { await db.from("families").delete().eq("id", id); if (e2.code === "23505") { const again = await familyOf(me.id); if (again) return again.family; } throw new HttpErr(500, "db", e2.message); }
  return { id, created_by: me.id, test: isLegacyTestEmail(me.email), created_at: ts };
}
function familyInviteMail(o: { who: string; url: string; expiresEs: string; expiresEn: string; hasAccount: boolean }) {
  const whoEs = o.who || "Un familiar", whoEn = o.who || "A family member";
  const es1 = `¡Hola! ${whoEs} te invitó a su Familia en Legacy - Owner Finance, para buscar casa juntos.`;
  const es2 = "En la Familia ven las casas favoritas y las vistas de cada uno, y las citas que piden. Si alguno hace una oferta, todos quedan como compradores en ella y pueden subir sus documentos.";
  const es3 = o.hasAccount ? "Para aceptar o rechazar la invitación, abre el enlace e inicia sesión con este correo." : "Para unirte, abre el enlace y crea tu cuenta con este correo. Cuando confirmes tu correo, quedarás en la Familia automáticamente.";
  const es4 = `La invitación vence el ${o.expiresEs}. Puedes salir de la Familia cuando quieras. Si no esperabas este correo, puedes ignorarlo.`;
  const en1 = `Hi! ${whoEn} invited you to their Family on Legacy - Owner Finance, to search for a home together.`;
  const en2 = "In a Family you see each other's favorite and viewed homes and the showings you request. If any of you makes an offer, everyone becomes a buyer on it and can upload their documents.";
  const en3 = o.hasAccount ? "To accept or decline, open the link and log in with this email." : "To join, open the link and create your account with this email. Once you confirm your email, you will join the Family automatically.";
  const en4 = `The invitation expires on ${o.expiresEn}. You can leave the Family at any time. If you weren't expecting this email, you can ignore it.`;
  const btnEs = o.hasAccount ? "Ver la invitación" : "Crear mi cuenta", btnEn = o.hasAccount ? "View the invitation" : "Create my account";
  const subject = "Te invitaron a una Familia · You're invited to a Family | Legacy - Owner Finance";
  const foot = "Legacy - Owner Finance · Brokered by KLC Real Estate, LLC · (405) 338-4124 · legacyownerfinance.net";
  const text = `Legacy - Owner Finance\nBrokered by KLC Real Estate, LLC\n\n${es1}\n\n${es2}\n\n${es3}\n${btnEs}: ${o.url}\n\n${es4}\n\n— English —\n\n${en1}\n\n${en2}\n\n${en3}\n${btnEn}: ${o.url}\n\n${en4}\n\n${foot}`;
  const p = (s: string) => `<p style="margin:0 0 12px;line-height:1.5">${htmlEscape(s)}</p>`;
  const btn = (s: string) => `<p style="margin:18px 0"><a href="${htmlEscape(o.url)}" style="background:#0b1f3a;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:bold">${htmlEscape(s)}</a></p>`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:2px solid #c9a227;border-radius:12px;padding:28px;color:#0b1f3a"><h2 style="margin:0 0 6px">Legacy - Owner Finance</h2><p style="font-size:13px;color:#555;margin-top:0">Brokered by KLC Real Estate, LLC</p>`
    + `<div lang="es"><h3 style="margin:18px 0 10px">👨‍👩‍👧 Te invitaron a una Familia</h3>${p(es1)}${p(es2)}${p(es3)}${btn(btnEs)}${p(es4)}</div>`
    + `<hr style="border:none;border-top:1px solid #e5d9b6;margin:22px 0">`
    + `<div lang="en"><h3 style="margin:0 0 10px">👨‍👩‍👧 You're invited to a Family</h3>${p(en1)}${p(en2)}${p(en3)}${btn(btnEn)}${p(en4)}</div>`
    + `<p style="font-size:12px;color:#777;margin-top:22px">${htmlEscape(foot)}</p></div>`;
  return { subject, text, html };
}
async function familyInvite(me: any, b: any, lang: string) {
  clientOnly(me, lang);
  if (!(await familiesReady())) throw famOff(lang);
  const email = String(b.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) throw new HttpErr(400, "bad_email", es(lang, "Ingresa un correo válido.", "Please enter a valid email."));
  if (email === String(me.email || "").toLowerCase()) throw new HttpErr(400, "self", es(lang, "Ese es tu propio correo.", "That is your own email."));
  const fam = await familyCreate(me, lang);
  if (isLegacyTestEmail(email) !== !!fam.test) throw new HttpErr(409, "test_mix", es(lang, "Las cuentas de prueba y las cuentas reales no se pueden mezclar.", "Test accounts and real accounts can't be mixed."));
  const { data: found } = await db.from("app_users").select("id,name,email,role,preferred_lang").ilike("email", email.replace(/[%_\\]/g, (m) => "\\" + m)).limit(2);
  const u = (found || []).find((x: any) => String(x.email || "").toLowerCase() === email) || null;
  if (u && !isClientAcct(u)) throw new HttpErr(409, "not_a_client", es(lang, "Ese correo es de una cuenta de agente, inversionista o administrador. Familia es solo para clientes.", "That email belongs to an agent, investor or admin account. Family is for clients only."));
  const members = await familyMemberRows(fam.id);
  if (u && members.some((m: any) => m.user_id === u.id)) return { ok: true, already: true };
  const pend = await familyPendingInvites(fam.id);
  if (pend.some((r: any) => r.email === email)) throw new HttpErr(409, "invite_pending", es(lang, "Ya hay una invitación pendiente para ese correo. Cancélala si quieres enviar otra.", "There is already a pending invitation for that email. Cancel it if you want to send a new one."));
  if (members.length + pend.length >= FAMILY_MAX) throw new HttpErr(409, "family_full", es(lang, `Una Familia puede tener hasta ${FAMILY_MAX} personas (contando invitaciones pendientes).`, `A Family can have up to ${FAMILY_MAX} people (pending invitations count).`));
  const { count } = await db.from("family_invites").select("id", { count: "exact", head: true }).eq("invited_by", me.id).gt("created_at", new Date(Date.now() - 864e5).toISOString());
  if ((count || 0) >= FAMILY_INVITE_DAILY_MAX) throw new HttpErr(429, "too_many_invites", es(lang, "Enviaste muchas invitaciones hoy. Intenta mañana.", "You sent many invitations today. Please try tomorrow."));
  const token = newAdminInviteToken(), token_hash = await sha(token), ts = now(), id = uid();
  const expires_at = new Date(Date.now() + FAMILY_INVITE_DAYS * 864e5).toISOString();
  const { error } = await db.from("family_invites").insert({ id, family_id: fam.id, email, user_id: u ? u.id : null, token_hash, invited_by: me.id, status: "PENDING", lang: u?.preferred_lang || lang, created_at: ts, expires_at });
  if (error) throw new HttpErr(500, "db", error.message);
  const url = PUBLIC_APP_ORIGIN + "/#family-invite&t=" + encodeURIComponent(token);
  let emailSent = false;
  try {
    const m = familyInviteMail({ who: String(me.name || "").trim(), url, expiresEs: inviteDay(expires_at, "es"), expiresEn: inviteDay(expires_at, "en"), hasAccount: !!u });
    await sendMail(email, m.subject, m.html, m.text);
    emailSent = true;
    await db.from("family_invites").update({ email_sent_at: now() }).eq("id", id);
  } catch (e) { console.error("family invite email failed", (e as Error).message); }
  if (u) {
    const l = u.preferred_lang === "en" ? "en" : "es", who = String(me.name || "").trim();
    const title = es(l, "👨‍👩‍👧 Te invitaron a una Familia", "👨‍👩‍👧 You're invited to a Family");
    const body = es(l, `${who || "Alguien"} te invitó a su Familia para buscar casa juntos. Ábrela en Cuenta para Aceptar o Rechazar.`, `${who || "Someone"} invited you to their Family to search for a home together. Open it in Account to Accept or Decline.`);
    background(pushToUser(u.id, { title, body, url: "/#dashboard&family=1", tag: "family-invite-" + id, lang: l }));
    background(noticeTo(u.id, null, "OFFER_CONFIRMATION", title + "\n" + body));
  }
  return { ok: true, invited: true, invite: { id, email, hasAccount: !!u, createdAt: ts, expiresAt: expires_at, emailSent }, emailSent };
}
async function famInviteByToken(token: string) {
  const t = String(token || "").trim(); if (!t || t.length > 200) return null;
  const { data } = await db.from("family_invites").select("*").eq("token_hash", await sha(t)).maybeSingle();
  return data;
}
async function famInvitePublic(r: any) {
  const { data: by } = r.invited_by ? await db.from("app_users").select("name").eq("id", r.invited_by).maybeSingle() : { data: null as any };
  const n = (await familyMemberRows(r.family_id)).length;
  return { id: r.id, familyId: r.family_id, who: String(by?.name || "").trim(), members: n, expiresAt: r.expires_at, email: r.email, hasAccount: !!r.user_id || !!(await rowByEmail(r.email)) };
}
async function familyInvitePreview(b: any, lang: string) {
  if (!(await familiesReady())) throw inviteBad(lang);
  const r = await famInviteByToken(b.token);
  if (!inviteLive(r)) throw inviteBad(lang);
  return { ok: true, invite: await famInvitePublic(r) };
}
async function myFamilyInvites(me: any) {
  if (!isClientAcct(me) || !(await familiesReady())) return [] as any[];
  const { data } = await db.from("family_invites").select("*").eq("email", String(me.email || "").toLowerCase()).eq("status", "PENDING").gt("expires_at", now()).limit(10);
  const out: any[] = []; for (const r of data || []) out.push(await famInvitePublic(r));
  return out;
}
async function tellFamily(fid: string, exceptIds: string[], titleEsEn: [string, string], bodyEsEn: [string, string], tag: string) {
  try {
    for (const m of await familyMemberRows(fid)) {
      if (exceptIds.includes(m.user_id)) continue;
      const l = await userLang(m.user_id);
      const title = es(l, titleEsEn[0], titleEsEn[1]), body = es(l, bodyEsEn[0], bodyEsEn[1]);
      background(pushToUser(m.user_id, { title, body, url: "/#dashboard&family=1", tag: tag + "-" + m.user_id, lang: l }));
      background(noticeTo(m.user_id, null, "OFFER_CONFIRMATION", title + "\n" + body));
    }
  } catch (e) { console.error("family notice failed", (e as Error).message); }
}
async function joinFamily(r: any, me: any, lang: string) {
  const { data: f } = await db.from("families").select("*").eq("id", r.family_id).maybeSingle();
  if (!f) { await db.from("family_invites").update({ status: "CANCELLED", responded_at: now() }).eq("id", r.id); throw inviteBad(lang); }
  if (isLegacyTestEmail(me.email) !== !!f.test) throw new HttpErr(409, "test_mix", es(lang, "Las cuentas de prueba y las cuentas reales no se pueden mezclar.", "Test accounts and real accounts can't be mixed."));
  const cur = await familyOf(me.id);
  if (cur && cur.family.id !== f.id) throw new HttpErr(409, "in_other_family", es(lang, "Ya estás en otra Familia. Sal de ella en Cuenta → Familia para unirte a esta.", "You are already in another Family. Leave it in Account → Family to join this one."));
  const members = await familyMemberRows(f.id);
  if (!cur && members.length >= FAMILY_MAX) throw new HttpErr(409, "family_full", es(lang, `Esta Familia ya tiene ${FAMILY_MAX} personas.`, `This Family already has ${FAMILY_MAX} people.`));
  const { data: claimed } = await db.from("family_invites").update({ status: "ACCEPTED", responded_at: now(), user_id: me.id }).eq("id", r.id).eq("status", "PENDING").select("id").maybeSingle();
  if (!claimed) throw inviteBad(lang);
  if (!cur) {
    const { error } = await db.from("family_members").insert({ family_id: f.id, user_id: me.id, role: "MEMBER", joined_at: now() });
    if (error) { await db.from("family_invites").update({ status: "PENDING", responded_at: null }).eq("id", r.id); throw new HttpErr(error.code === "23505" ? 409 : 500, error.code === "23505" ? "in_other_family" : "db", error.message); }
  }
  const who = String(me.name || "").trim() || me.email;
  await tellFamily(f.id, [me.id], ["👨‍👩‍👧 Nuevo miembro en tu Familia", "👨‍👩‍👧 New member in your Family"], [`${who} se unió a tu Familia.`, `${who} joined your Family.`], "family-join-" + r.id);
  const sync = await familySync(f.id, me);
  return { ok: true, familyId: f.id, ...sync };
}
async function familyInviteRespond(me: any, b: any, lang: string) {
  if (!(await familiesReady())) throw inviteBad(lang);
  let r: any = null;
  if (b.token) r = await famInviteByToken(b.token);
  else if (b.inviteId) { const { data } = await db.from("family_invites").select("*").eq("id", String(b.inviteId)).maybeSingle(); r = data; }
  if (!inviteLive(r)) throw inviteBad(lang);
  if (String(me.email || "").toLowerCase() !== String(r.email).toLowerCase()) throw new HttpErr(403, "wrong_account", es(lang, `Esta invitación es para ${r.email}. Inicia sesión con ese correo.`, `This invitation is for ${r.email}. Log in with that email.`));
  clientOnly(me, lang);
  if (String(b.answer || "") === "decline") {
    const { data: done } = await db.from("family_invites").update({ status: "DECLINED", responded_at: now(), user_id: me.id }).eq("id", r.id).eq("status", "PENDING").select("id").maybeSingle();
    if (!done) throw inviteBad(lang);
    if (r.invited_by) { const l = await userLang(r.invited_by); const who = String(me.name || "").trim() || r.email;
      const title = es(l, "✕ Invitación a tu Familia rechazada", "✕ Family invitation declined"), body = es(l, `${who} rechazó la invitación a tu Familia.`, `${who} declined the invitation to your Family.`);
      background(pushToUser(r.invited_by, { title, body, url: "/#dashboard&family=1", tag: "family-dec-" + r.id, lang: l })); background(noticeTo(r.invited_by, null, "OFFER_CONFIRMATION", title + "\n" + body)); }
    return { ok: true, declined: true };
  }
  return await joinFamily(r, me, lang);
}
async function claimFamilySignupInvites(r: any) {
  try {
    if (!isClientAcct(r) || !r.email_verified || !(await familiesReady())) return;
    if (await familyOf(r.id)) return;
    const { data } = await db.from("family_invites").select("*").eq("email", String(r.email || "").toLowerCase()).eq("status", "PENDING").is("user_id", null).gt("expires_at", now()).order("created_at", { ascending: true }).limit(1);
    for (const inv of data || []) { try { await joinFamily(inv, r, r.preferred_lang === "en" ? "en" : "es"); } catch (e) { console.error("family auto-join failed", (e as Error).message); } }
  } catch (e) { console.error("claim family invites failed", (e as Error).message); }
}
async function familyInviteCancel(me: any, b: any, lang: string) {
  const cur = await familyOf(me.id);
  if (!cur) throw new HttpErr(404, "no_family", es(lang, "No estás en una Familia.", "You are not in a Family."));
  const { data: inv } = await db.from("family_invites").select("*").eq("id", String(b.inviteId || "")).eq("family_id", cur.family.id).eq("status", "PENDING").maybeSingle();
  if (!inv) throw new HttpErr(404, "no_invite", es(lang, "Esa invitación ya no está pendiente.", "That invitation is no longer pending."));
  if (inv.invited_by !== me.id && cur.me.role !== "CREATOR") throw new HttpErr(403, "forbidden", es(lang, "Solo quien envió la invitación o quien creó la Familia puede cancelarla.", "Only the person who sent it or the Family's creator can cancel it."));
  await db.from("family_invites").update({ status: "CANCELLED", responded_at: now() }).eq("id", inv.id).eq("status", "PENDING");
  return { ok: true };
}
// Offers where this person is a buyer: tour client, added/invited client (not via this family), or the client who sent it.
async function buyerOfferIds(userIds: string[], exceptFamily?: string) {
  const ids = new Set<string>();
  if (!userIds.length) return ids;
  const [{ data: d }, { data: oc }, { data: o }] = await Promise.all([
    db.from("offer_doc_deadlines").select("offer_id").in("client_user_id", userIds),
    db.from("offer_clients").select("offer_id,via_family").in("client_user_id", userIds),
    db.from("offers").select("id").in("user_id", userIds),
  ]);
  (d || []).forEach((r: any) => ids.add(String(r.offer_id)));
  (oc || []).forEach((r: any) => { if (!exceptFamily || r.via_family !== exceptFamily) ids.add(String(r.offer_id)); });
  (o || []).forEach((r: any) => ids.add(String(r.id)));
  return ids;
}
// Every member gets buyer access to every open offer of any member; members without a connected agent inherit the creator's agent.
const famSyncAt = new Map<string, number>();
async function familySync(fid: string, actor: any) {
  famSyncAt.set(fid, Date.now());
  const out = { offersShared: 0, agentLinked: 0 };
  try {
    const { data: f } = await db.from("families").select("*").eq("id", fid).maybeSingle();
    if (!f) return out;
    const members = await familyMemberRows(fid);
    if (members.length < 2) return out;
    const mids = members.map((m: any) => m.user_id);
    const { data: us } = await db.from("app_users").select("*").in("id", mids);
    const U = new Map((us || []).map((u: any) => [u.id, u]));
    // agent inheritance
    const { value: kv } = await getKv();
    const creatorAgent = await connectedAgentRow(f.created_by, kv);
    if (creatorAgent) for (const m of members) { if (m.user_id === f.created_by) continue; if ((await connectClientToAgent(m.user_id, creatorAgent.id, "family")) === "connected") out.agentLinked++; }
    // shared offers
    const offerIds = await buyerOfferIds(mids);
    const { data: ex } = offerIds.size ? await db.from("family_offer_exclusions").select("offer_id,user_id").in("offer_id", [...offerIds]) : { data: [] as any[] };
    const EX = new Set((ex || []).map((r: any) => r.offer_id + "|" + r.user_id));
    for (const oid of offerIds) {
      const c = await offerCtxForInvite({ offer_id: oid });
      if (!c || (await offerIsOver(c))) continue;
      const testOffer = c.id.startsWith("legacytest") || c.listingId.startsWith("legacytest");
      const rows = (await offerFollowerMap([c.id])).get(c.id) || [];
      const have = new Set<string>([c.tourClientId, ...rows.map((r: any) => String(r.client_user_id))].filter(Boolean));
      if (c.o?.user_id) have.add(String(c.o.user_id));
      let n = rows.length;
      for (const m of members) {
        const u: any = U.get(m.user_id);
        if (!u || have.has(u.id) || u.id === c.makerId || !isClientAcct(u) || EX.has(c.id + "|" + u.id)) continue;
        if (isLegacyTestEmail(u.email) !== (testOffer || !!f.test)) continue;
        if (n >= OFFER_CLIENTS_MAX) break;
        await attachOfferClient(c, u, null, actor || u, fid);
        have.add(u.id); n++; out.offersShared++;
      }
    }
  } catch (e) { console.error("family sync failed", (e as Error).message); }
  return out;
}
async function familySyncFor(userId: string, actor: any, force = false) {
  try {
    if (!(await familiesReady())) return;
    const { data: m } = await db.from("family_members").select("family_id").eq("user_id", userId).maybeSingle();
    if (!m) return;
    if (!force && Date.now() - (famSyncAt.get(m.family_id) || 0) < 60000) return;
    await familySync(m.family_id, actor);
  } catch (e) { console.error("family sync for failed", (e as Error).message); }
}
// Leaving: you lose access you got through the Family, and the others lose the access they got to your offers.
async function familyDropMember(fid: string, userId: string) {
  const mine = await buyerOfferIds([userId], fid);
  await db.from("offer_clients").delete().eq("client_user_id", userId).eq("via_family", fid);
  if (mine.size) await db.from("offer_clients").delete().eq("via_family", fid).in("offer_id", [...mine]);
  await db.from("family_members").delete().eq("family_id", fid).eq("user_id", userId);
  const rest = await familyMemberRows(fid);
  if (!rest.length) {
    await db.from("family_invites").update({ status: "CANCELLED", responded_at: now() }).eq("family_id", fid).eq("status", "PENDING");
    await db.from("families").delete().eq("id", fid);
    return;
  }
  const { data: f } = await db.from("families").select("created_by").eq("id", fid).maybeSingle();
  if (f && f.created_by === userId) {
    const next = rest[0];
    await db.from("family_members").update({ role: "CREATOR" }).eq("family_id", fid).eq("user_id", next.user_id);
    await db.from("families").update({ created_by: next.user_id }).eq("id", fid);
  }
  await db.from("family_invites").update({ status: "CANCELLED", responded_at: now() }).eq("family_id", fid).eq("invited_by", userId).eq("status", "PENDING");
}
async function familyLeave(me: any, lang: string) {
  const cur = await familyOf(me.id);
  if (!cur) throw new HttpErr(404, "no_family", es(lang, "No estás en una Familia.", "You are not in a Family."));
  await familyDropMember(cur.family.id, me.id);
  const who = String(me.name || "").trim() || me.email;
  await tellFamily(cur.family.id, [me.id], ["👨‍👩‍👧 Alguien salió de tu Familia", "👨‍👩‍👧 Someone left your Family"], [`${who} salió de tu Familia.`, `${who} left your Family.`], "family-left-" + me.id);
  return { ok: true, left: true };
}
async function familyRemove(me: any, b: any, lang: string) {
  const cur = await familyOf(me.id);
  if (!cur) throw new HttpErr(404, "no_family", es(lang, "No estás en una Familia.", "You are not in a Family."));
  if (cur.me.role !== "CREATOR") throw new HttpErr(403, "forbidden", es(lang, "Solo quien creó la Familia puede quitar personas.", "Only the Family's creator can remove people."));
  const target = String(b.userId || "");
  if (!target || target === me.id) throw new HttpErr(400, "bad_request", es(lang, "Para salir tú, usa Salir de la Familia.", "To leave yourself, use Leave Family."));
  const { data: m } = await db.from("family_members").select("user_id").eq("family_id", cur.family.id).eq("user_id", target).maybeSingle();
  if (!m) throw new HttpErr(404, "not_member", es(lang, "Esa persona ya no está en tu Familia.", "That person is no longer in your Family."));
  await familyDropMember(cur.family.id, target);
  const l = await userLang(target);
  const title = es(l, "👨‍👩‍👧 Ya no estás en una Familia", "👨‍👩‍👧 You are no longer in a Family"), body = es(l, "Quien creó la Familia te quitó de ella. Tu cuenta, tus favoritas y tus ofertas propias siguen igual.", "The Family's creator removed you from it. Your account, favorites and your own offers stay the same.");
  background(pushToUser(target, { title, body, url: "/#dashboard", tag: "family-removed-" + target, lang: l }));
  background(noticeTo(target, null, "OFFER_CONFIRMATION", title + "\n" + body));
  return { ok: true, removed: true };
}
// What the others are looking at: favorites, recently viewed homes, showing requests. Never lockbox, commission or seller data.
async function familyGet(me: any, lang: string) {
  if (!(await familiesReady())) return { ok: true, ready: false };
  const invites = await myFamilyInvites(me);
  if (!isClientAcct(me)) return { ok: true, ready: true, eligible: false, family: null, invites: [] };
  await familySyncFor(me.id, me);
  const cur = await familyOf(me.id);
  if (!cur) return { ok: true, ready: true, eligible: true, family: null, invites, max: FAMILY_MAX };
  const fid = cur.family.id, members = await familyMemberRows(fid), mids = members.map((m: any) => m.user_id);
  const others = mids.filter((x: string) => x !== me.id);
  const [{ data: us }, pend, favs, views, tours] = await Promise.all([
    db.from("app_users").select("id,name,avatar_url").in("id", mids),
    familyPendingInvites(fid),
    others.length ? db.from("favorites").select("user_id,listing_id,created_at").in("user_id", others).order("created_at", { ascending: false }).limit(120) : Promise.resolve({ data: [] as any[] }),
    others.length ? db.from("property_views").select("user_id,listing_id,viewed_at").in("user_id", others).order("viewed_at", { ascending: false }).limit(300) : Promise.resolve({ data: [] as any[] }),
    others.length ? db.from("showing_tours").select("id,client_user_id,status,starts_at,tour_day,listing_ids,created_at").in("client_user_id", others).order("created_at", { ascending: false }).limit(40) : Promise.resolve({ data: [] as any[] }),
  ]);
  const U = new Map((us || []).map((u: any) => [u.id, u]));
  const shared = others.map((id: string) => {
    const vseen = new Set<string>(), v: any[] = [];
    ((views as any).data || []).filter((r: any) => r.user_id === id).forEach((r: any) => { if (!vseen.has(r.listing_id) && v.length < 8) { vseen.add(r.listing_id); v.push({ listingId: r.listing_id, at: r.viewed_at }); } });
    const T = ((tours as any).data || []).filter((t: any) => t.client_user_id === id && !["CANCELLED", "DECLINED", "EXPIRED"].includes(String(t.status || "").toUpperCase())).slice(0, 5)
      .map((t: any) => ({ id: t.id, status: t.status, startsAt: t.starts_at, day: t.tour_day, listingIds: Array.isArray(t.listing_ids) ? t.listing_ids.slice(0, 10) : [] }));
    return { userId: id, favorites: ((favs as any).data || []).filter((r: any) => r.user_id === id).slice(0, 20).map((r: any) => ({ listingId: r.listing_id, at: r.created_at })), views: v, requests: T };
  });
  return { ok: true, ready: true, eligible: true, invites, max: FAMILY_MAX,
    family: { id: fid, isCreator: cur.me.role === "CREATOR", createdAt: cur.family.created_at,
      members: members.map((m: any) => { const u: any = U.get(m.user_id) || {}; return { id: m.user_id, name: cleanName(u.name || ""), avatarUrl: /^https:\/\//.test(String(u.avatar_url || "")) ? u.avatar_url : null, role: m.role, joinedAt: m.joined_at, isMe: m.user_id === me.id }; }),
      invites: pend.map((r: any) => ({ id: r.id, email: r.email, hasAccount: !!r.user_id, createdAt: r.created_at, expiresAt: r.expires_at, canCancel: r.invited_by === me.id || cur.me.role === "CREATOR" })),
      shared } };
}

async function offerClientsRemove(me: any, b: any, lang: string) {
  const c = await offerClientCtx(me, b.offerId, lang);
  const clientId = String(b.clientId || "").trim();
  if (!clientId) throw new HttpErr(400, "client_required", es(lang, "Falta el cliente.", "The client is missing."));
  const { error } = await db.from("offer_clients").delete().eq("offer_id", c.id).eq("client_user_id", clientId);
  if (error) throw new HttpErr(500, "db", error.message);
  // v52: a removed client is not re-added by their Family's automatic sharing.
  try { if (await familiesReady()) await db.from("family_offer_exclusions").upsert({ offer_id: c.id, user_id: clientId, excluded_by: me.id, created_at: now() }, { onConflict: "offer_id,user_id" }); } catch (_) { /* best effort */ }
  return { ok: true };
}
// Read-only copy of the pipeline for a follower: no files, no notes, no "get paid" step.
function followerPipeline(p: any) {
  if (!p) return null;
  // v48: added clients are buyer-side participants (same steps as the showing client); the agent's free-text notes stay out.
  const { notes: _h, ...rest } = clientPipeline(p);
  return { ...rest, addedClient: true };
}
// Offers this account follows (client side).
async function followedOffersFor(me: any) {
  if (!(await offerClientsReady())) return [];
  const { data: rows } = await db.from("offer_clients").select("offer_id,created_at").eq("client_user_id", me.id).order("created_at", { ascending: false }).limit(50);
  if (!rows || !rows.length) return [];
  const ids = rows.map((r: any) => String(r.offer_id));
  const { value: kv } = await getKv();
  const [{ data: dls }, { data: orows }] = await Promise.all([
    db.from("offer_doc_deadlines").select("*").in("offer_id", ids),
    db.from("offers").select("id,listing_id,user_id").in("id", ids),
  ]);
  const D = new Map((dls || []).map((d: any) => [d.offer_id, d]));
  const OR = new Map((orows || []).map((o: any) => [o.id, o]));
  const KO = new Map((kv.offers || []).filter((o: any) => o?.id && ids.includes(o.id)).map((o: any) => [o.id, o]));
  const listingOf = (id: string) => String((D.get(id) as any)?.listing_id || (OR.get(id) as any)?.listing_id || (KO.get(id) as any)?.listingId || "");
  const listingIds = [...new Set(ids.map(listingOf).filter(Boolean))];
  await voidExpired(dls || []);
  const PL = await pipelinesFor(dls || []);
  const offs = await offersFor(listingIds, kv);
  const O = new Map(offs.map((o: any) => [o.id, o]));
  const L = await tourListings(listingIds);
  const CO = new Map((await companiesByIds([...new Set(listingIds.map((id: string) => ownerCompanyIdOf(L.get(id))).filter(Boolean) as string[])])).map((c: any) => [c.id, c.name]));
  const makerOf = (id: string) => String((D.get(id) as any)?.agent_user_id || (OR.get(id) as any)?.user_id || (KO.get(id) as any)?.userId || "");
  const makers = [...new Set(ids.map(makerOf).filter(Boolean))];
  const { data: mu } = makers.length ? await db.from("app_users").select("id,email,name,phone,role,avatar_url,brokerage,agent_profile").in("id", makers) : { data: [] as any[] };
  const MU = new Map((mu || []).map((u: any) => [u.id, u]));
  const out: any[] = [];
  for (const r of rows) {
    const id = String(r.offer_id), lid = listingOf(id); if (!lid) continue;
    const p = PL.get(id) || null; if (p && p.dead) continue; // same as the showing client: finished offers drop off
    const o: any = O.get(id) || {}; const l: any = L.get(lid) || null; const m: any = MU.get(makerOf(id));
    out.push({
      offerId: id, listingId: lid, followedAt: r.created_at, tourId: (D.get(id) as any)?.tour_id || null, dueAt: (D.get(id) as any)?.due_at || null, docsUploadedAt: (D.get(id) as any)?.docs_uploaded_at || null, invalidatedAt: (D.get(id) as any)?.invalidated_at || null,
      home: l ? { id: lid, address: l.address, city: l.city, state: l.state || "OK", zip: l.zip, status: l.status, photo: (Array.isArray(l.photo_urls) && l.photo_urls[0]) || l.photo_url || null } : { id: lid, missing: true },
      agent: m && isAgentRow(m) ? agentCard(m, kv) : null,
      status: String(o.status || (p ? p.tableStatus : "") || "SUBMITTED").toUpperCase(),
      amount: { price: o.offerPrice ?? null, down: o.downPayment ?? null, monthly: o.monthlyPayment ?? null },
      counter: o.counterPrice != null || o.counterDown != null || o.counterMonthly != null ? { price: o.counterPrice ?? null, down: o.counterDown ?? null, monthly: o.counterMonthly ?? null } : null,
      createdAt: o.createdAt || (D.get(id) as any)?.created_at || null, respondedAt: o.tableRespondedAt || o.kvRespondedAt || null,
      pipeline: (() => { const fp = followerPipeline(p); return fp ? { ...fp, owner: listingSellerOwner(l, CO) } : fp; })(),
    });
  }
  return out;
}
// tour_list extras: offers this account follows, and (agent who made them / Admin) who follows each offer.
async function offerClientsPayload(me: any, isAdm: boolean, tours: any[]) {
  try {
    if (!(await offerClientsReady())) return { offerClientsReady: false };
    if (isClientAcct(me)) await familySyncFor(me.id, me); // v52: share new offers inside the Family (at most once a minute)
    const followedOffers = await followedOffersFor(me);
    const own = new Set<string>();
    (tours || []).forEach((t: any) => { if (t.role === "ADMIN" || t.role === "AGENT") (t.offers || []).forEach((o: any) => own.add(String(o.offerId))); });
    // v48: offers this agent made outside a showing that joined the flow (tour_id null), with the full agent pipeline.
    let looseOffers: any[] = [];
    if (isAgentRow(me) && !isAdm) {
      const { data: ld } = await db.from("offer_doc_deadlines").select("*").eq("agent_user_id", me.id).is("tour_id", null).order("created_at", { ascending: false }).limit(50);
      if (ld && ld.length) {
        await voidExpired(ld);
        const PL = await pipelinesFor(ld);
        const L = await tourListings(ld.map((d: any) => d.listing_id));
        const CO = new Map((await companiesByIds([...new Set(ld.map((d: any) => ownerCompanyIdOf(L.get(d.listing_id))).filter(Boolean) as string[])])).map((c: any) => [c.id, c.name]));
        looseOffers = ld.map((d: any) => { const p = PL.get(d.offer_id); if (!p || p.dead) return null; const l: any = L.get(d.listing_id); own.add(String(d.offer_id));
          return { offerId: d.offer_id, listingId: d.listing_id, dueAt: d.due_at, docsUploadedAt: d.docs_uploaded_at, invalidatedAt: d.invalidated_at, pipeline: { ...p, owner: listingSellerOwner(l, CO) },
            home: l ? { id: d.listing_id, address: l.address, city: l.city, state: l.state || "OK", zip: l.zip, status: l.status, photo: (Array.isArray(l.photo_urls) && l.photo_urls[0]) || l.photo_url || null } : { id: d.listing_id, missing: true } }; }).filter(Boolean);
      }
    }
    const M = await offerFollowerMap([...own]);
    const ids = [...new Set([...M.values()].flat().map((r: any) => r.client_user_id))];
    const { data: us } = ids.length ? await db.from("app_users").select("id,name,email").in("id", ids) : { data: [] as any[] };
    const U = new Map((us || []).map((u: any) => [u.id, u]));
    const offerClients: Record<string, any[]> = {};
    M.forEach((rows, oid) => { offerClients[oid] = rows.map((r: any) => U.get(r.client_user_id) ? clientOut(U.get(r.client_user_id), r) : null).filter(Boolean); });
    return { offerClientsReady: true, followedOffers, offerClients, looseOffers, offerInvites: await myOfferInvites(me), familyInvites: await myFamilyInvites(me) };
  } catch (e) { console.error("offer clients payload failed", (e as Error).message); return { offerClientsReady: false }; }
}
async function toursRoute(me: any, a: string, b: any, lang: string) {
  if (a === "tour_list") return tourList(me, lang);
  if (a === "tour_agent_closings") return agentClosings(me, b, lang);
  if (a === "tour_decline") return tourDecline(me, b, lang);
  if (a === "tour_request") return tourRequest(me, b, lang);
  if (a === "tour_link_agent") return tourLinkAgent(me, b, lang);
  if (a === "tour_remove_agent") return clientRemoveAgent(me, b, lang);
  if (a === "tour_admin_removals") return adminAgentRemovals(me, lang);
  if (a === "tour_accept") return tourAccept(me, b, lang);
  if (a === "tour_route_save") return tourRouteSave(me, b, lang);
  if (a === "tour_cancel") return tourCancel(me, b, lang);
  if (a === "tour_feedback") return tourFeedback(me, b, lang);
  if (a === "tour_propose") return tourPropose(me, b, lang);
  if (a === "tour_proposal_answer") return tourProposalAnswer(me, b, lang);
  if (a === "tour_offer_decide") return offerDecide(me, b, lang);
  if (a === "tour_offer_condition") return offerConditionApprove(me, b, lang);
  if (a === "tour_offer_docs_reject") return offerDocsReject(me, b, lang);
  if (a === "tour_offer_doc_remove") return offerDocRemove(me, b, lang, false);
  if (a === "tour_offer_doc_restore") return offerDocRemove(me, b, lang, true);
  if (a === "tour_offer_counter") return offerCounter(me, b, lang);
  if (a === "tour_offer_counter_answer") return offerCounterAnswer(me, b, lang);
  if (a === "tour_seller_panel") return sellerPanel(me, b, lang);
  if (a === "tour_offer_sync") return offerSync(me, b, lang);
  if (a === "tour_offer_flow") return offerFlow(me, b, lang);
  if (a === "tour_offer_resume") return offerResume(me, b, lang);
  if (a === "tour_offer_archive") return offerArchive(me, b, lang);
  if (a === "tour_offer_docs_ext_request") return offerDocsExtRequest(me, b, lang);
  if (a === "tour_offer_docs_ext_answer") return offerDocsExtAnswer(me, b, lang);
  throw new HttpErr(400, "bad_action");
}

// ---------- v39 (6:13 PM): seller counteroffer on the initial offer ----------
// The seller (or Admin) proposes new terms instead of Pre-aprobar / Negar. If the agent accepts, those become the
// offer's terms and count as the pre-approval (the 12 h / 72 h clocks start then). If they decline, the seller can
// still pre-approve the original, counter again, or deny.
function centsIn(v: unknown) { const n = Number(String(v ?? "").replace(/[^\d.]/g, "")); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; }
async function offerCounter(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, p, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (role !== "SELLER" && role !== "ADMIN") throw new HttpErr(403, "forbidden", es(lang, "Solo el dueño de la casa o el administrador pueden contraofertar.", "Only the home's owner or the admin can counter."));
  if (p.decision) throw new HttpErr(409, "decided", es(lang, "Esta oferta ya tiene una decisión.", "This offer already has a decision."));
  if (p.invalidatedAt) throw new HttpErr(409, "invalidated", es(lang, "Esta oferta ya fue invalidada.", "This offer was already invalidated."));
  const price = centsIn(b.price), down = centsIn(b.down), monthly = centsIn(b.monthly);
  if (!price) throw new HttpErr(400, "need_price", es(lang, "Escribe el precio de la contraoferta.", "Enter the counteroffer price."));
  const note = String(b.note || "").trim().slice(0, 300);
  await logEvent("OFFER_STEP", d.offer_id, me.id, { step: "COUNTER", price, down, monthly, note });
  const where = await streetFor(d.listing_id);
  const amt = [money(price), down ? "enganche/down " + money(down) : "", monthly ? money(monthly) + "/mes" : ""].filter(Boolean).join(" · ");
  await tellBuyerSide(d, ["↩️ El dueño hizo una contraoferta", "↩️ The owner made a counteroffer"], [`${where}: ${amt}.${note ? " " + note : ""} Ábrela para Aceptar o Rechazar.`, `${where}: ${amt}.${note ? " " + note : ""} Open it to Accept or Decline.`], "offer-counter");
  return { ok: true };
}
async function offerCounterAnswer(me: any, b: any, lang: string) {
  await tourTestOrThrow(me, lang);
  const { d, p, role } = await offerCtx(me, String(b.offerId || ""), lang);
  if (role !== "AGENT" && role !== "ADMIN") throw new HttpErr(403, "forbidden", es(lang, "Solo el agente de la oferta puede responder la contraoferta.", "Only the offer's agent can answer the counteroffer."));
  if (!p.counter || p.counter.status !== "OPEN" || p.decision || p.invalidatedAt) throw new HttpErr(409, "no_counter", es(lang, "No hay una contraoferta abierta.", "There is no open counteroffer."));
  const accept = String(b.answer || "") === "accept";
  const note = String(b.note || "").trim().slice(0, 300);
  await logEvent("OFFER_STEP", d.offer_id, me.id, { step: accept ? "COUNTER_ACCEPT" : "COUNTER_DECLINE", note });
  const where = await streetFor(d.listing_id);
  if (accept) await applyOfferDecision(d, me.id, true, "Contraoferta aceptada", null);
  await tellSellers(d, accept ? ["✅ Aceptaron tu contraoferta", "✅ Your counteroffer was accepted"] : ["✕ Rechazaron tu contraoferta", "✕ Your counteroffer was declined"], accept ? [`${where}: la oferta queda pre-aprobada con tus términos. Ya corren los plazos (12 h documentos, 72 h depósito).`, `${where}: the offer is now pre-approved on your terms. The clocks are running (12 h documents, 72 h deposit).`] : [`${where}.${note ? " " + note : ""} Puedes pre-aprobar la original, contraofertar otra vez o negarla.`, `${where}.${note ? " " + note : ""} You can pre-approve the original, counter again or deny it.`], "/#tours&offer=" + encodeURIComponent(d.offer_id), "offer-counter-ans");
  return { ok: true };
}

// Admin › Ofertas: right after Accept / Reject / Counter Offer, apply it to the showing-offer flow now (clocks, notices).
async function offerSync(me: any, b: any, lang: string) {
  if (!isAdminRow(me)) throw new HttpErr(403, "forbidden");
  const { data: d } = await db.from("offer_doc_deadlines").select("*").eq("offer_id", String(b.offerId || "")).maybeSingle();
  if (!d) return { ok: true, tourOffer: false };
  const p = (await pipelinesFor([d])).get(d.offer_id);
  return { ok: true, tourOffer: true, decision: p?.decision || null, counter: p?.counter?.status || null, docsDueAt: p?.docsDueAt || null, depositDueAt: p?.depositDueAt || null };
}
// ---------- v39 (6:13 PM): seller / company Panel ----------
// One company at a time (switcher). Approved investors see only companies they belong to; Admin can open any company.
// Nothing here changes data: decisions still go through tour_offer_decide / tour_offer_condition / tour_offer_counter,
// and status changes through the existing seller/Admin paths (test-lock applies).
async function sellerPanel(me: any, b: any, lang: string) {
  const isAdm = isAdminRow(me);
  if (!isAdm) await requireApprovedInvestor(me, lang);
  const mode = await toursMode();
  const testViewer = isAdm || isLegacyTestEmail(me.email);
  let coIds: string[];
  if (isAdm) { const { data } = await db.from("companies").select("id").order("name", { ascending: true }); coIds = (data || []).map((c: any) => String(c.id)); }
  else coIds = [...(await myCompanyIds(me))];
  if (!(isAdm || isLegacyTestEmail(me.email))) coIds = coIds.filter(c => c !== SIM_SELLER_CO);
  const companies = (await companiesByIds(coIds)).map((c: any) => ({ ...c, simulated: c.id === SIM_SELLER_CO }));
  companies.sort((x: any, y: any) => (x.id === DEFAULT_SELLER_COMPANY_ID ? -1 : y.id === DEFAULT_SELLER_COMPANY_ID ? 1 : 0) || String(x.name).localeCompare(String(y.name)));
  const pick = String(b.companyId || "") || (isAdm ? DEFAULT_SELLER_COMPANY_ID : (companies[0] || {}).id || "");
  if (!pick || !coIds.includes(pick)) {
    if (!companies.length) return { ok: true, companies: [], companyId: null, homes: [], offers: [], showings: [], feed: [], closed: [], isAdmin: isAdm };
    throw new HttpErr(403, "forbidden", es(lang, "No perteneces a esa compañía.", "You are not a member of that company."));
  }
  const sim = pick === SIM_SELLER_CO;
  // Homes of the company (the default company also covers homes with no seller assigned).
  let homes: any[] = [];
  if (sim) { if (mode !== "on") { const { data } = await db.from("listings").select("*").in("id", SIM_SELLER_HOMES); homes = noTestListings(data); } const { data: own } = await db.from("listings").select("*").eq("company_id", SIM_SELLER_CO); for (const h of own || []) if (!homes.some((x: any) => x.id === h.id)) homes.push(h); }
  else {
    const { data } = await db.from("listings").select("*").eq("company_id", pick); homes = noTestListings(data);
    if (pick === DEFAULT_SELLER_COMPANY_ID) { const { data: un } = await db.from("listings").select("*").is("company_id", null).is("investor_id", null); homes.push(...noTestListings(un)); }
  }
  const ids = homes.map((h: any) => String(h.id)), idSet = new Set(ids);
  const year = String(chicagoYear());
  // Showing carts (and their feedback / offers) are legacytest-only while tours are test_only: real members do not see them.
  const showTours = mode === "on" || testViewer;
  const { value: kv } = await getKv();
  let tours: any[] = [];
  if (showTours && ids.length) {
    const { data } = await db.from("showing_tours").select("id,status,starts_at,listing_ids,agent_user_id,client_user_id,created_at,accepted_at,decline_reason").gte("starts_at", new Date(Date.now() - 365 * 864e5).toISOString()).order("starts_at", { ascending: false }).limit(1000);
    tours = (data || []).filter((t: any) => (t.listing_ids || []).some((x: any) => idSet.has(String(x))) && !String(t.decline_reason || "").startsWith("MERGED:"));
    tours = tours.filter((t: any) => !tourIsDead(t, 0)); // dead showings disappear (a live offer keeps its own card under Offers)
    if (!isAdm && !isLegacyTestEmail(me.email)) { const T = await testUserIds(tours.flatMap((t: any) => [t.agent_user_id, t.client_user_id])); tours = tours.filter((t: any) => !T.has(t.agent_user_id) && !T.has(t.client_user_id)); }
  }
  const pplIds = [...new Set(tours.flatMap((t: any) => [t.agent_user_id, t.client_user_id]).filter(Boolean))];
  let { data: ppl } = pplIds.length ? await db.from("app_users").select("id,email,name,role,brokerage,agent_profile").in("id", pplIds) : { data: [] as any[] };
  ppl = ppl || [];
  const P = new Map(ppl.map((u: any) => [u.id, u]));
  if (mode !== "on") tours = tours.filter((t: any) => isLegacyTestEmail(P.get(t.client_user_id)?.email) || isLegacyTestEmail(P.get(t.agent_user_id)?.email));
  const tourIds = new Set(tours.map((t: any) => t.id));
  const agentOut = (id: string | null) => { if (!id) return null; const u: any = P.get(id); if (!u) return null; const ap = agentProfileOf(kv, u) || {}; return { name: u.name || "", brokerage: ap.brokerage || u.brokerage || "" }; };
  // Feedback from showings (rating, interest, comment); no names of buyers.
  let fbs: any[] = [];
  if (showTours && tourIds.size) { const { data } = await db.from("showing_tour_feedback").select("tour_id,listing_id,author_role,rating,interest,comments,created_at").in("tour_id", [...tourIds]); fbs = (data || []).filter((f: any) => idSet.has(String(f.listing_id))); }
  // Older one-off showing requests (real, not test) count for real companies.
  const legacyShow = new Map<string, any[]>();
  if (!sim && ids.length) { const { list } = await mergedShowings(); const lsT = testViewer ? new Set<string>() : await testUserIds(list.filter((x: any) => idSet.has(x.listingId)).map((x: any) => x.userId)); list.filter((x: any) => idSet.has(x.listingId) && !lsT.has(String(x.userId))).forEach((x: any) => { const arr = legacyShow.get(x.listingId) || []; arr.push(x); legacyShow.set(x.listingId, arr); }); }
  // Offers on cart showings (offer pipeline), with the same test rules as the seller section.
  let rows: any[] = [];
  let hiddenTestOffers: string[] = []; // v39 publish: real owners never see legacytest offers on their homes
  if (showTours && ids.length) {
    const { data } = await db.from("offer_doc_deadlines").select("*").in("listing_id", ids).order("created_at", { ascending: false }).limit(300);
    rows = data || [];
    if (mode !== "on") {
      const uids = [...new Set(rows.flatMap((r: any) => [r.agent_user_id, r.client_user_id]).filter(Boolean))];
      const { data: us } = uids.length ? await db.from("app_users").select("id,email,name,brokerage,agent_profile,role").in("id", uids) : { data: [] as any[] };
      (us || []).forEach((u: any) => { if (!P.has(u.id)) { P.set(u.id, u); } });
      const test = new Set((us || []).filter((u: any) => isLegacyTestEmail(u.email)).map((u: any) => u.id));
      rows = rows.filter((r: any) => test.has(r.agent_user_id) || test.has(r.client_user_id));
    } else {
      const uids = [...new Set(rows.map((r: any) => r.agent_user_id).filter((x: any) => x && !P.has(x)))];
      const { data: us } = uids.length ? await db.from("app_users").select("id,email,name,brokerage,agent_profile,role").in("id", uids) : { data: [] as any[] };
      (us || []).forEach((u: any) => P.set(u.id, u));
      if (!testViewer) { const T = await testUserIds(rows.flatMap((r: any) => [r.agent_user_id, r.client_user_id])); hiddenTestOffers = rows.filter((r: any) => T.has(r.agent_user_id) || T.has(r.client_user_id)).map((r: any) => r.offer_id); rows = rows.filter((r: any) => !hiddenTestOffers.includes(r.offer_id)); }
    }
  }
  await voidExpired(rows);
  const PL = await pipelinesFor(rows);
  const E = await eventsFor(["OFFER_STEP"], rows.map((r: any) => r.offer_id));
  const H = new Map(homes.map((h: any) => [String(h.id), h]));
  const photoOf = (h: any) => h.photo_url || (Array.isArray(h.photo_urls) ? h.photo_urls[0] : "") || "";
  const homeMini = (id: string) => { const h: any = H.get(id) || {}; return { id, address: h.address || "", city: h.city || "", status: h.status || "", photo: photoOf(h) }; };
  const KEEP = new Set(["PREAPPROVE", "DENY", "COUNTER", "COUNTER_ACCEPT", "COUNTER_DECLINE", "DOC_SLOT", "DOCS_APPROVED", "DOCS_REJECTED", "DEPOSIT_PROOF", "DEPOSIT_APPROVED", "INSPECTION_REQUEST", "INSPECTION_SCHEDULE", "INSPECTION_REPORT", "TRR_SUBMIT", "TRR_WAIVE", "TRR_ACCEPT", "TRR_REJECT", "TRR_COUNTER", "TRR_ACCEPT_COUNTER", "CLOSING_PROPOSE", "CLOSING_APPROVE", "FUNDS_RECEIPT", "FUNDS_APPROVED", "VOID", "DOCS_EXT_REQUEST", "DOCS_EXT_APPROVE", "DOCS_EXT_REJECT", "HOME_PENDING", "RESUME", "INSPECTION_WAIVE", "INSPECTION_START", "CONTRACT_DOC", "DEAL_CLOSED"]);
  const offers = rows.map((r: any) => {
    const p = PL.get(r.offer_id); if (!p || p.dead) return null;
    const { docSlots, docPeople: _dp, docRemoved: _dr, notes: _n, experience: _x, ...pp } = p;
    const timeline = (E.get(r.offer_id) || []).filter((e: any) => KEEP.has(e.step)).map((e: any) => ({ step: e.step, at: e.at, slot: e.slot || null })).filter((e: any, i: number, arr: any[]) => arr.findIndex((x: any) => x.step === e.step && x.at === e.at && x.slot === e.slot) === i).slice(-12);
    return { ...pp, docsIn: { ID: !!(docSlots && docSlots.ID), INCOME: !!(docSlots && docSlots.INCOME && docSlots.INCOME.length) }, agent: agentOut(r.agent_user_id), home: homeMini(String(r.listing_id)), createdAt: r.created_at, timeline };
  }).filter(Boolean);
  const tourOfferIds = new Set([...rows.map((r: any) => r.offer_id), ...hiddenTestOffers]); // includes dead tour offers so they never come back as "other" offers
  // Other offers on these homes (offers made outside a cart showing): amount and status only, no buyer details.
  const oo0 = sim || !ids.length ? [] : await offersFor(ids, kv);
  const ooTest = testViewer ? new Set<string>() : await testUserIds(oo0.map((o: any) => o.userId));
  const otherOffers = sim || !ids.length ? [] : oo0.filter((o: any) => !tourOfferIds.has(o.id) && !ooTest.has(String(o.userId)) && !String(o.id).startsWith("legacytest") && !DEAD_OFFER.has(String(o.status || "").toUpperCase()) && String(o.status || "").toUpperCase() !== "EXPIRED").map((o: any) => ({ id: o.id, listingId: o.listingId, home: homeMini(o.listingId), status: String(o.status || "SUBMITTED").toUpperCase(), amount: { price: o.offerPrice ?? null, down: o.downPayment ?? null, monthly: o.monthlyPayment ?? null }, createdAt: o.createdAt || null }));
  const nowMs = Date.now();
  const homesOut = homes.map((h: any) => {
    const dc = withDayCounters(h);
    const ts = tours.filter((t: any) => (t.listing_ids || []).map(String).includes(String(h.id)));
    const live = ts.filter((t: any) => !["CANCELLED", "EXPIRED", "DECLINED"].includes(t.status));
    const upcoming = live.filter((t: any) => new Date(t.starts_at).getTime() > nowMs && ["REQUESTED", "ACCEPTED"].includes(t.status));
    const done = live.filter((t: any) => new Date(t.starts_at).getTime() <= nowMs && ["ACCEPTED", "COMPLETED"].includes(t.status));
    const ls = (legacyShow.get(String(h.id)) || []).filter((x: any) => !["DENIED", "CANCELLED", "CANCELED", "DECLINED"].includes(String(x.status || "").toUpperCase()));
    const f = fbs.filter((x: any) => String(x.listing_id) === String(h.id));
    const rated = f.filter((x: any) => Number(x.rating) > 0);
    const interest: any = {}; f.forEach((x: any) => { const k = String(x.interest || "").toUpperCase() || "NONE"; interest[k] = (interest[k] || 0) + 1; });
    const lastC = f.filter((x: any) => String(x.comments || "").trim()).sort((a: any, b: any) => String(b.created_at).localeCompare(String(a.created_at)))[0];
    return { ...homeMini(String(h.id)), askingPrice: h.asking_price ?? null, daysActive: dc.days_active, daysPending: dc.days_pending, listedAt: dc.listed_at, soldAt: h.sold_at || null,
      showings: { total: done.length + ls.filter((x: any) => x.status === "APPROVED" || x.status === "COMPLETED").length, upcoming: upcoming.length, requests: ls.length },
      feedback: { count: f.length, avg: rated.length ? Math.round(rated.reduce((n: number, x: any) => n + Number(x.rating), 0) / rated.length * 10) / 10 : null, interest, last: lastC ? { role: lastC.author_role, text: String(lastC.comments).slice(0, 200), at: lastC.created_at } : null },
      openOffers: offers.filter((o: any) => o.listingId === h.id && !o.invalidatedAt && !o.completeAt).length + otherOffers.filter((o: any) => o.listingId === h.id && ["SUBMITTED", "COUNTERED"].includes(o.status)).length };
  });
  const showingsOut = tours.filter((t: any) => new Date(t.starts_at).getTime() > nowMs - 12 * 3600e3 && ["REQUESTED", "ACCEPTED"].includes(t.status)).sort((a: any, b: any) => String(a.starts_at).localeCompare(String(b.starts_at))).slice(0, 30)
    .map((t: any) => ({ id: t.id, startsAt: t.starts_at, status: t.status, homes: (t.listing_ids || []).map(String).filter((x: string) => idSet.has(x)).map(homeMini), agent: agentOut(t.agent_user_id), totalHomes: (t.listing_ids || []).length }));
  // Activity feed: offer steps, showings and contract / sold changes on these homes.
  const feed: any[] = [];
  offers.forEach((o: any) => o.timeline.forEach((e: any) => feed.push({ at: e.at, kind: "OFFER", step: e.step, slot: e.slot, offerId: o.offerId, home: o.home })));
  tours.forEach((t: any) => { const hs = (t.listing_ids || []).map(String).filter((x: string) => idSet.has(x)); if (!hs.length) return; feed.push({ at: t.created_at, kind: "SHOWING_REQ", startsAt: t.starts_at, homes: hs.map(homeMini) }); if (t.accepted_at) feed.push({ at: t.accepted_at, kind: "SHOWING_OK", startsAt: t.starts_at, homes: hs.map(homeMini) }); });
  fbs.forEach((f: any) => feed.push({ at: f.created_at, kind: "FEEDBACK", role: f.author_role, rating: f.rating, home: homeMini(String(f.listing_id)) }));
  otherOffers.forEach((o: any) => feed.push({ at: o.createdAt, kind: "OFFER_OTHER", status: o.status, home: o.home }));
  if (!sim && ids.length) {
    const { data: hist } = await db.from("listing_status_history").select("id,listing_id,new_status,changed_at").in("listing_id", ids).order("id", { ascending: false }).limit(60);
    (hist || []).forEach((x: any) => feed.push({ at: x.changed_at, kind: "STATUS", status: String(x.new_status || "").toUpperCase(), home: homeMini(String(x.listing_id)) }));
  }
  feed.sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
  // Closed deals: investors keep access to their closed deals and documents (including purged ones).
  let closed: any[] = [];
  {
    // v39 E2E fix: the simulated test company also shows its own legacytest homes once sold (never the real simulated homes).
    const closedLive = homes.filter((l: any) => ["SOLD", "CLOSED"].includes(String(l.status || "").toUpperCase()) && (!sim || isTestHomeId(l.id)));
    const ci = await closingInfoFor(closedLive.map((l: any) => l.id));
    const docs = await docsFor(closedLive.map((l: any) => l.id), kv);
    const purged = sim ? [] : await purgedClosedDeals(new Set([pick]), ids);
    const pdocs = await docsFor(purged.map((x: any) => x.id), kv);
    closed = closedLive.map((l: any) => { const c: any = ci.get(l.id) || {}; return { id: l.id, address: l.address || "", city: l.city || "", soldPrice: c.soldPrice ?? null, closingDate: c.closingDate || null, soldAt: l.sold_at || null, docs: docs.filter((x: any) => x.listingId === l.id).length, archived: false }; })
      .concat(purged.map((x: any) => ({ id: x.id, address: x.address || "", city: x.city || "", soldPrice: x.soldPrice ?? null, closingDate: x.closingDate || null, soldAt: x.soldAt || null, docs: pdocs.filter((d: any) => d.listingId === x.id).length, archived: true })))
      .sort((a: any, b: any) => String(b.closingDate || b.soldAt || "").localeCompare(String(a.closingDate || a.soldAt || "")));
  }
  const soldYtd = closed.filter((c: any) => String(c.closingDate || c.soldAt || "").slice(0, 4) === year).length;
  return { ok: true, isAdmin: isAdm, mode, companies, companyId: pick, simulated: sim, testView: showTours && mode !== "on", homes: homesOut, offers, otherOffers, showings: showingsOut, feed: feed.slice(0, 60), closed, soldYtd, depositAmount: DEPOSIT_AMOUNT };
}
// =================== end v39 ===================

// v39: clients ask for showings (cart) instead of making offers directly.
async function enforceClientShowingRules(me: any, created: any[], lang: string) {
  if (!me || isAdminRow(me) || me.role !== "BUYER") return;
  if (created.some((c: any) => c.kind === "offers")) throw new HttpErr(403, "client_no_offers", es(lang, "Las cuentas de clientes no pueden hacer ofertas directamente. Agrega la casa a tu carrito y solicita una cita; tu agente puede hacer la oferta.", "Client accounts cannot make offers directly. Add the home to your cart and request a showing; your agent can make the offer."));
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  let b: any = {}; try { b = await req.json(); } catch { /* */ }
  const lang = b.lang === "es" ? "es" : "en";
  try {
    const me = await readToken(req.headers.get("x-session") || b.token || null);
    const a = b.action;
    if (me) { await rememberLang(me, lang, b.langManual === true); scheduleDispatch(); }
    if (a === "dispatch_alerts") {
      if (!isServiceBearer(req) && !dispatchTokenOk(await cfg(), b.token)) throw new HttpErr(403, "forbidden");
      return json(await drainAll());
    }
    if (a === "push_register_native" || a === "push_unregister_native" || a === "notif_prefs_get" || a === "notif_prefs_set") {
      if (!me) throw new HttpErr(401, "no_session");
      if (a === "push_register_native") return json(await pushRegisterNative(me, lang, b));
      if (a === "push_unregister_native") return json(await pushUnregisterNative(me, b));
      if (a === "notif_prefs_get") return json(await notifPrefsGet(me));
      return json(await notifPrefsSet(me, lang, b));
    }
    if (a === "push_config" || a === "push_subscribe" || a === "push_unsubscribe" || a === "push_test") {
      if (!me) throw new HttpErr(401, "no_session");
      if (a === "push_config") return json(await pushConfig(me, lang, b));
      if (a === "push_subscribe") return json(await pushSubscribe(me, lang, b));
      if (a === "push_unsubscribe") return json(await pushUnsubscribe(me, b));
      return json(await pushTest(me, lang));
    }
    if (a === "deal_progress") {
      if (!me) throw new HttpErr(401, "no_session");
      return json(await dealProgress(me, lang));
    }
    if (a === "portal_caps") return json({ version: API_VERSION, ready: await tablesReady(), investor: await investorReady(), messages_badge: await messagesReady(), offer_closing: await closingReady(), account_deletion: await deletionReady(), private_docs: await docsReady(), deal_progress: await progressReady(), admin_delete: true, alerts_delete: true, tours: await toursReady(), tours_mode: await toursMode(), tours_max_per_request: TOUR_MAX_PER_REQUEST, companies: await companiesReady(), push: (await pushReady()) && !!(await vapidPublic()), native_push: { ...nativeCaps(), ready: await nativeReady() }, notif_prefs: (await notifTables()).prefs, investor_delete: (await adminInvestorDeleteMode()) !== "off", investor_delete_mode: await adminInvestorDeleteMode(), offer_clients: await offerClientsReady(), offer_invites: await offerInvitesReady(), families: await familiesReady() });
    if (a === "messages_peers") {
      if (!me) throw new HttpErr(401, "no_session");
      if (!(await messagesReady())) return json({ unavailable: true, peers: [] });
      return json(await messagePeers(me, b));
    }
    if (a === "messages_receipts") {
      if (!me) throw new HttpErr(401, "no_session");
      if (!(await messagesReady())) return json({ unavailable: true, receipts: [] });
      return json(await messageReceipts(me, b));
    }
    if (a === "messages_unread_count" || a === "messages_mark_read") {
      if (!me) throw new HttpErr(401, "no_session");
      if (!(await messagesReady())) return json({ unavailable: true, count: 0, threads: [] });
      if (a === "messages_unread_count") return json({ ok: true, ...(await unreadSummary(me)) });
      return json(await markMessagesRead(me, b, lang));
    }
    if (a === "portal_home" || a === "alerts_read" || a === "alerts_delete" || a === "showing_feedback_save" || a === "showing_visit" || a === "property_activity") {
      if (!me) throw new HttpErr(401, "no_session");
      if (!(await tablesReady())) return json({ unavailable: true, alerts: [], showings: [] });
      if (a === "portal_home") return json(await portalHome(me));
      if (a === "alerts_read") {
        let q = db.from("contract_alerts").update({ read_at: now() }).eq("user_id", me.id).is("read_at", null);
        if (!b.all) q = q.eq("id", String(b.id || ""));
        const { error } = await q;
        if (error) throw new HttpErr(500, "db", error.message);
        let dq = db.from("status_digests").update({ read_at: now() }).eq("user_id", me.id).is("read_at", null);
        if (!b.all) dq = dq.eq("id", String(b.id || ""));
        await dq;
        return json({ ok: true, alerts: await listAlerts(me), digests: await listDigests(me) });
      }
      if (a === "alerts_delete") return json(await deleteReadAlerts(me, b, lang));
      if (a === "showing_feedback_save") return json(await saveFeedback(me, b, lang));
      if (a === "showing_visit") return json(await saveVisit(me, b, lang));
      if (a === "property_activity") return json(await propertyActivity(me, String(b.listingId || ""), lang));
    }
    if (a === "state") return json(await buildState(me));
    if (a === "status") return json({ emailEnabled: await emailOn() });
    if (a === "smtp_check") {
      const s = await smtp(); if (!s) return json({ ok: false, error: "no_creds" });
      try { await s.t.verify(); await db.from("app_private_config").upsert({ key: "smtp_ok", value: "1" }); cfgCache = null; return json({ ok: true }); }
      catch (e) { await db.from("app_private_config").delete().eq("key", "smtp_ok"); cfgCache = null; return json({ ok: false, error: "auth_failed", code: (e as any)?.code || null, response: String((e as any)?.responseCode || "") }); }
    }
    if (a === "admin_invite_preview") return json(await previewAdminInvite(b, lang));
    if (a === "offer_invite_preview") return json(await offerInvitePreview(b, lang));
    if (a === "family_invite_preview") return json(await familyInvitePreview(b, lang));
    if (a === "admin_invite_accept") return json(await acceptAdminInvite(b, lang));
    if (a === "login") {
      const r = await rowByEmail(normEmail(b.email)) || await rowByEmail(String(b.email || "").trim().toLowerCase());
      if (!r || !checkPw(r, b.password)) throw new HttpErr(401, "bad_login", es(lang, 'Correo o contraseña inválidos. Si olvidaste tu contraseña, haz clic en "¿Olvidaste tu contraseña?" abajo.', 'Invalid email or password. If you forgot your password, click "Forgot password?" below.'));
      if (r.email_verified === false) { if (await emailOn()) { try { await issueCode(r.email, "verify", lang); } catch (_) { /* rate limit */ } } return json({ needsVerify: true, email: r.email }); }
      return json(await sessionOut(r));
    }
    if (a === "register") {
      const f = b.fields || {}; const email = String(f.email || "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpErr(400, "bad_email", es(lang, "Ingresa un correo válido", "Please enter a valid email"));
      if (await rowByEmail(email)) throw new HttpErr(409, "exists", es(lang, 'Ya existe una cuenta con ese correo. Inicia sesión o usa "¿Olvidaste tu contraseña?".', 'An account with that email already exists. Please log in or use "Forgot password?".'));
      if (await pendingAdminInvite(email)) throw new HttpErr(409, "admin_invite_pending", es(lang, "Este correo tiene una invitación de administrador pendiente. Usa el enlace de la invitación para crear tu contraseña.", "This email has a pending admin invitation. Use the invite link to create your password."));
      const passwordHash = hashPw(f.password, lang);
      let role = f.role === "AGENT" ? "AGENT" : "BUYER";
      let investorFields: any = null;
      if (f.role === "INVESTOR") {
        if (!(await investorReady())) throw new HttpErr(503, "investor_off", es(lang, "El registro de inversionistas todavía no está disponible.", "Investor signup is not available yet."));
        investorFields = readInvestorSignup(f, lang);
        role = "INVESTOR";
      }
      const { value: kv } = await getKv();
      const id = uid(), ts = now(), name = String((investorFields && investorFields.representativeName) || f.name || "").trim();
      const u: any = { id, email, name, phone: String((investorFields && investorFields.phone) || f.phone || "").trim(), role, avatarUrl: null, brokerage: investorFields ? investorFields.businessName : (f.brokerage || null), folderSlug: slugify(name || "user") + "-" + Math.random().toString(36).slice(2, 6), approvalStatus: role === "AGENT" || role === "INVESTOR" ? "PENDING" : "APPROVED", createdAt: ts, updatedAt: ts, ...(investorFields ? { investorProfile: investorPublic(investorFields) } : {}) };
      let ap: any = null, bp: any = null;
      if (role === "INVESTOR") {
        /* profile row is inserted after the user row exists */
      } else if (role === "AGENT") {
        ap = { id: uid(), userId: id, brokerage: f.brokerage || "", licenseNumber: f.licenseNumber || "", licenseState: "OK", licenseHolderName: name, licenseStatus: "VERIFIED", accessStatus: "APPROVED", inviteCode: inviteCode(), bio: String(f.bio || "").trim().slice(0, 600), createdAt: ts };
        kv.agentProfiles = [...(kv.agentProfiles || []), ap]; u.agentProfile = ap;
      } else {
        const ic = String(f.inviteCode || "").trim().toUpperCase();
        const agent = ic ? (kv.agentProfiles || []).find((x: any) => String(x.inviteCode || "").toUpperCase() === ic) : null;
        if (ic && !agent) throw new HttpErr(400, "bad_agent_code", es(lang, "Ese código no es de un agente activo. Revísalo o déjalo en blanco para crear la cuenta sin agente.", "That code does not belong to an active agent. Check it, or leave it blank to create the account without an agent."));
        // No code: account stays unassigned. Do not auto-assign the default agent. Existing no-agent clients were backfilled separately.
        bp = { id: uid(), userId: id, agentId: agent ? agent.id : null, assignedAutomatically: !agent, notes: "", accountStatus: "ACTIVE" };
        kv.buyerProfiles = [...(kv.buyerProfiles || []), bp]; u.buyerProfile = bp;
      }
      const mailOn = await emailOn();
      const { error } = await db.from("app_users").insert({ id, email, password_hash: passwordHash, name, phone: u.phone, role, avatar_url: null, brokerage: u.brokerage, folder_slug: u.folderSlug, drive_folder_url: null, agent_profile: ap, buyer_profile: bp, email_verified: !mailOn, email_verified_at: mailOn ? null : ts, updated_at: ts, preferred_lang: lang });
      if (error) throw new HttpErr(500, "db", error.message);
      if (role === "INVESTOR" && investorFields) {
        const { error: perr } = await db.from("investor_profiles").insert({
          user_id: id, business_name: investorFields.businessName, contact_method: investorFields.contactMethod, contact_value: investorFields.contactValue,
          representative_name: investorFields.representativeName, approval_status: "PENDING", created_at: ts, updated_at: ts,
        });
        if (perr) { await db.from("app_users").delete().eq("id", id); throw new HttpErr(500, "db", perr.message); }
        await maybeNotifyInvestorSignup(investorFields, email);
      }
      kv.users = [...(kv.users || []), u]; await putKv(kv);
      const r = await rowByEmail(email);
      background(notifyAccountCreated({ id, role, name, email, business: investorFields ? investorFields.businessName : String(f.brokerage || "") }));
      if (mailOn) { try { await issueCode(email, "verify", lang); } catch (e) { console.error("verify send failed", (e as Error).message); } return json({ needsVerify: true, email, pendingReview: role === "INVESTOR" }); }
      const session = await sessionOut(r);
      return json(role === "INVESTOR" ? { ...session, pendingReview: true } : session);
    }
    if (a === "verify_send") {
      const r = await rowByEmail(normEmail(b.email)); if (!r) throw new HttpErr(404, "no_account");
      if (r.email_verified !== false) return json({ verified: true });
      await issueCode(r.email, "verify", lang); return json({ sent: true });
    }
    if (a === "verify") {
      const r = await rowByEmail(normEmail(b.email)); if (!r) throw new HttpErr(404, "no_account");
      if (r.email_verified !== false) throw new HttpErr(400, "already");
      await checkCode(r.email, "verify", b.code);
      await db.from("app_users").update({ email_verified: true, email_verified_at: now() }).eq("id", r.id);
      return json(await sessionOut({ ...r, email_verified: true }));
    }
    if (a === "forgot") {
      const r = await rowByEmail(normEmail(b.email));
      if (!(await emailOn())) throw new HttpErr(503, "email_off", es(lang, "La recuperación por correo aún no está activa. Pide al administrador que restablezca tu contraseña.", "Email recovery is not active yet. Ask the administrator to reset your password."));
      if (r) { try { await issueCode(r.email, "reset", lang); } catch (e) { if (e instanceof HttpErr && e.status === 429) throw e; console.error("reset send failed", (e as Error).message); throw new HttpErr(502, "send_failed"); } }
      return json({ sent: true });
    }
    if (a === "reset") {
      const r = await rowByEmail(normEmail(b.email)); if (!r) throw new HttpErr(400, "bad_code");
      await checkCode(r.email, "reset", b.code);
      const ph = hashPw(b.password, lang);
      await db.from("app_users").update({ password_hash: ph, email_verified: true, email_verified_at: r.email_verified_at || now(), updated_at: now() }).eq("id", r.id);
      return json(await sessionOut(r));
    }
    // ---- session required below ----
    if (!me) throw new HttpErr(401, "no_session");
    if (typeof a === "string" && a.startsWith("tour_")) return json(await toursRoute(me, a, b, lang));
    if (a === "me") return json({ user: (await buildState(me)).me });
    if (a === "change_password") {
      if (!checkPw(me, b.current)) throw new HttpErr(400, "bad_current", es(lang, "La contraseña actual es incorrecta", "Current password is incorrect"));
      await db.from("app_users").update({ password_hash: hashPw(b.password, lang), updated_at: now() }).eq("id", me.id); return json({ ok: true });
    }
    if (a === "admin_reset") {
      if (!isAdminRow(me)) throw new HttpErr(403, "forbidden", "Admins only");
      const { data: t } = await db.from("app_users").select("id").eq("id", b.userId).maybeSingle(); if (!t) throw new HttpErr(404, "no_user", "User not found");
      await db.from("app_users").update({ password_hash: hashPw(b.password, lang), email_verified: true, updated_at: now() }).eq("id", b.userId); return json({ ok: true });
    }
    if (a === "admin_invite_create") return json(await createAdminInvite(me, b, lang));
    if (a === "document_url" || a === "document_upload_init" || a === "document_upload_done") {
      if (a === "document_url") return json(await documentUrl(me, b, lang));
      if (a === "document_upload_init") return json(await documentUploadInit(me, b, lang));
      return json(await documentUploadDone(me, b, lang));
    }
    if (a === "save") return json({ updatedAt: await saveState(me, b.value || {}, b.lang) });
    if (a === "write") { await tableWrite(me, String(b.table), b.rows, b.del, b.lang); return json({ ok: true }); }
    if (a === "offer_clients_list") return json(await offerClientsList(me, b, lang));
    if (a === "offer_clients_add") return json(await offerClientsAdd(me, b, lang));
    if (a === "offer_invite_respond") return json(await offerInviteRespond(me, b, lang));
    if (a === "offer_invite_cancel") return json(await offerInviteCancel(me, b, lang));
    if (a === "offer_invites_mine") return json({ ok: true, invites: await myOfferInvites(me) });
    if (a === "offer_clients_remove") return json(await offerClientsRemove(me, b, lang));
    if (a === "family_get") return json(await familyGet(me, lang));
    if (a === "family_create") { clientOnly(me, lang); await familyCreate(me, lang); return json(await familyGet(me, lang)); }
    if (a === "family_invite") return json(await familyInvite(me, b, lang));
    if (a === "family_invite_respond") return json(await familyInviteRespond(me, b, lang));
    if (a === "family_invite_cancel") return json(await familyInviteCancel(me, b, lang));
    if (a === "family_leave") return json(await familyLeave(me, lang));
    if (a === "family_remove") return json(await familyRemove(me, b, lang));
    if (a === "offer_invites_backfill_agents") return json(await offerInvitesBackfillAgents(me));
    if (a === "offer_followed") return json({ ok: true, ready: await offerClientsReady(), followedOffers: await followedOffersFor(me) });
    if (a === "admin_offer_delete") return json(await adminDeleteOffer(me, b, lang));
    if (a === "admin_user_delete") return json(await adminDeleteUser(me, b, lang));
    if (a === "admin_investor_delete") return json(await adminDeleteInvestor(me, b, lang));
    if (a === "admin_investor_delete_approve") return json(await adminInvestorDeleteApprove(me, b, lang));
    if (a === "admin_investor_delete_reject") return json(await adminInvestorDeleteReject(me, b, lang));
    if (a === "admin_investor_delete_requests") return json(await adminInvestorDeleteRequestsAction(me, lang));
    if (a === "account_delete_request" || a === "account_delete_list") {
      if (!(await deletionReady())) return json({ unavailable: true });
      if (a === "account_delete_list") return json(await listDeletionRequests(me, lang));
      return json(await requestAccountDeletion(me, b, lang));
    }
    if (a === "offer_closing_list" || a === "offer_closing_save" || a === "offer_close" || a === "offer_fell_through") {
      if (!(await closingReady())) return json({ unavailable: true, closings: [] });
      if (a === "offer_closing_list") return json(await listClosings(me, lang));
      if (a === "offer_closing_save") return json(await saveClosing(me, b, lang));
      if (a === "offer_close") return json(await closeOffer(me, b, lang));
      return json(await fellThroughOffer(me, b, lang));
    }
    if (a === "investor_review" || a === "investor_home" || a === "investor_transactions" || a === "investor_listing_save" || a === "investor_admin" || a === "investor_sheets_save" || a === "investor_assign" || a === "showing_decide" || a === "showing_message" || a === "listing_inspection") {
      if (!(await investorReady())) return json({ unavailable: true });
      if (a === "investor_review") return json(await reviewInvestor(me, String(b.userId || ""), String(b.status || ""), lang));
      if (a === "investor_home") return json(await investorHome(me, lang));
      if (a === "investor_transactions") return json(await investorTransactions(me, lang));
      if (a === "investor_listing_save") return json(await investorListingSave(me, b, lang));
      if (a === "investor_admin") return json(await investorAdminList(me, lang));
      if (a === "investor_sheets_save") return json(await saveInvestorSheets(me, b, lang));
      if (a === "investor_assign") return json(await assignInvestorListings(me, b, lang));
      if (a === "showing_decide") return json(await decideShowing(me, b, lang));
      if (a === "showing_message") return json(await messageShowingAgent(me, b, lang));
      if (a === "listing_inspection") return json(await saveInspection(me, b, lang));
    }
    if (a === "company_admin" || a === "company_create" || a === "company_rename" || a === "company_member_add" || a === "company_member_remove" || a === "company_assign" || a === "company_sheets_save" || a === "company_delete") {
      requireAdmin(me, lang);
      if (!(await companiesReady())) return json({ unavailable: true });
      if (a === "company_admin") return json(await companyAdminList(me, lang));
      if (a === "company_create") return json(await companyCreate(me, b, lang));
      if (a === "company_rename") return json(await companyRename(me, b, lang));
      if (a === "company_member_add") return json(await companyMemberAdd(me, b, lang));
      if (a === "company_member_remove") return json(await companyMemberRemove(me, b, lang));
      if (a === "company_assign") return json(await companyAssign(me, b, lang));
      if (a === "company_sheets_save") return json(await companySheetsSave(me, b, lang));
      return json(await companyDelete(me, b, lang));
    }
    if (a === "showing_calendar") {
      if (!isAdminRow(me) && !isAgentRow(me)) throw new HttpErr(403, "forbidden");
      const rows = await loadApprovedShowings();
      return json({ todayApprovedShowings: todayApprovedPayload(rows), approvedShowingsCalendar: await calendarApprovedPayload(rows), today: chicagoYmd() });
    }
    throw new HttpErr(400, "bad_action");
  } catch (e) {
    if (e instanceof HttpErr) {
      const M: Record<string, [string, string]> = { bad_code: ["Código incorrecto. Intenta de nuevo.", "Incorrect code. Please try again."], expired: ["El código venció. Pide uno nuevo.", "The code expired. Request a new one."], wait: ["Espera unos segundos antes de pedir otro código.", "Please wait a few seconds before requesting another code."], too_many: ["Demasiados intentos. Intenta más tarde.", "Too many attempts. Please try again later."], send_failed: ["No pudimos enviar el correo. Intenta de nuevo.", "We could not send the email. Please try again."], no_session: ["Tu sesión venció. Inicia sesión otra vez.", "Your session expired. Please log in again."], forbidden: ["No tienes permiso para esto.", "You don't have permission for this."] };
      const msg = e.message !== e.code ? e.message : (M[e.code] ? M[e.code][lang === "es" ? 0 : 1] : e.code);
      return json({ error: e.code, message: msg, status: e.status }, 200);
    }
    console.error("api error", (e as Error).message); return json({ error: "server", message: "Server error" }, 500);
  }
});
