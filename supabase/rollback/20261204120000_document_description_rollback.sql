-- Rollback for 20261204120000_document_description. Run only after redeploying api v59 (or any version that does not read or write description).
-- Dropping the column loses only the per-document description text; no file or document row is removed.
-- The text also stays in the step log (DOC_SLOT events) and the kv document.
alter table public.documents drop constraint if exists documents_description_len;
alter table public.documents drop column if exists description;
