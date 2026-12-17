-- Slice 63: naming rules (docs/prd/slice-63-naming-rules.md; acceptance doc § 2, D-T7; D-108).
-- A workspace's rule for one kind of name: made when the kind is first set, one live row per kind; a kind without a row
-- is «Any». The kinds are InfoMapper's four and InfoCube's two (a stored value; only the module's contribution offers
-- and judges them, D-T3). The suffixes are for attributes only; `bk_suffixes` holds them joined by ", " (AD-18: no
-- arrays), normalised by the domain. In undo; a baseline holds them ("in"). Rows are made by the app (AD-10): no data
-- here, no existing workspace gets a row.

create table naming_rule (
  id            uuid primary key,
  workspace_id  uuid not null references workspace (id),
  kind          text not null,
  style         text not null,
  max_length    integer,
  pk_suffix     text,
  bk_suffixes   text,
  version       integer not null default 1,
  created_at    timestamptz not null,
  created_by    uuid not null references app_user (id),
  updated_at    timestamptz not null,
  updated_by    uuid not null references app_user (id),
  deleted_at    timestamptz,
  constraint naming_rule_kind_ck check (kind in ('concept', 'entity', 'attribute', 'relationship', 'fact', 'dimension')),
  constraint naming_rule_style_ck check (style in ('any', 'title', 'snake', 'camel', 'pascal', 'upper_snake', 'lower')),
  constraint naming_rule_max_length_ck check (max_length is null or max_length between 1 and 200),
  constraint naming_rule_suffixes_ck check (kind = 'attribute' or (pk_suffix is null and bk_suffixes is null)),
  constraint naming_rule_pk_suffix_ck check (pk_suffix is null or length(pk_suffix) between 1 and 20),
  constraint naming_rule_bk_suffixes_ck check (bk_suffixes is null or length(bk_suffixes) between 1 and 120)
);
create index naming_rule_workspace_ix on naming_rule (workspace_id);
create unique index naming_rule_kind_ux on naming_rule (workspace_id, kind) where deleted_at is null;

alter table naming_rule enable row level security;
