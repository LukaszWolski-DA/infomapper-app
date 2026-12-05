-- Slice 44: InfoCatalog, responsibility and catalog editors (docs/prd/slice-44-infocatalog-responsibility-and-editors.md;
-- acceptance doc, step 1's Q1 and Q5, AD-44's C5 a).
--
-- 1. A catalog entry's owner and data steward: free text, a person or a group, inside or outside InfoLabs (A8), each
--    1 to 80 characters without blanks around it (the domain also folds inner runs of white space to one). An entry with
--    only an owner or a steward is no longer empty, so the never-empty check is dropped and added again counting them
--    (the only change to something that exists; nothing stored is lost: every existing row passes the wider check).
-- 2. The catalog editors: InfoCatalog's second table, one live row per organization and person (A4.1, A7.3), granted by
--    the organization's owners and admins (`created_by`, `created_at`) and taken away by a soft delete (`updated_by`,
--    `deleted_at`). An organization setting, so no workspace: the change event of a grant goes into the log of the
--    workspace the person is on (as the organization's password, slice 8). Outside undo, never in a baseline.
--    A person who is no longer a member of the organization is no editor: the rights function ignores the row.

alter table catalog_entry
  add column owner_text   text,
  add column steward_text text,
  add constraint catalog_entry_owner_ck check (
    owner_text is null or (length(owner_text) between 1 and 80 and owner_text = btrim(owner_text))),
  add constraint catalog_entry_steward_ck check (
    steward_text is null or (length(steward_text) between 1 and 80 and steward_text = btrim(steward_text)));

alter table catalog_entry drop constraint catalog_entry_not_empty_ck;
alter table catalog_entry add constraint catalog_entry_not_empty_ck check (
  description is not null or jsonb_array_length(examples) > 0 or jsonb_array_length(tags) > 0
  or owner_text is not null or steward_text is not null);

create table catalog_editor (
  id               uuid primary key,
  organization_id  uuid not null references organization (id),
  user_id          uuid not null references app_user (id),
  version          integer not null default 1,
  created_at       timestamptz not null,
  created_by       uuid not null references app_user (id),
  updated_at       timestamptz not null,
  updated_by       uuid not null references app_user (id),
  deleted_at       timestamptz
);

-- one live row per organization and person; it also serves the rights' read by person
create unique index catalog_editor_live_uq on catalog_editor (organization_id, user_id) where deleted_at is null;
create index catalog_editor_user_ix on catalog_editor (user_id) where deleted_at is null;

alter table catalog_editor enable row level security;
