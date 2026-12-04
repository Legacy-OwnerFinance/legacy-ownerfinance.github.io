-- v60 (2026-12-04): optional short description on every uploaded document ("Spouse's ID", "Paystub Nov 2026").
-- Additive and nullable. No existing row or policy changes; documents stay readable and insertable only through the api Edge Function
-- (service role, permission-checked), so row-level security is unchanged: a client only gets their own documents.
-- No one-per-type unique constraint on documents appears in the repo migrations (ID / income slots are tracked in the offer step log), so no constraint is dropped here.
-- api v60 writes this column best-effort and also keeps the text in the kv document and the step log, so uploads keep working before this runs.
alter table public.documents add column if not exists description text;
alter table public.documents drop constraint if exists documents_description_len;
alter table public.documents add constraint documents_description_len check (description is null or char_length(description) <= 120);
