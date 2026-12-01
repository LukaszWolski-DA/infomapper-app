-- Slice 42: InfoCatalog, the catalog entry (docs/prd/slice-42-infocatalog-catalog-entry.md; acceptance doc, step 1's
-- C1 to C5). InfoCatalog's first table: one entry per catalog item, written in InfoCatalog and kept apart from the model
-- (never shown in InfoMapper, never in a baseline or a document). It points to InfoMapper's rows, never the other way
-- (AD-33): exactly one of eleven item columns, one per kind (as label_link and requirement_link); InfoCube's kinds use
-- the rows behind them (a fact or a dimension its entity, a measure or a key its attribute; C1 a).
-- An item's delete takes its entry in the same change group (the domain's cascade, AD-23); the entry's own saves are no
-- undo step (C2 a). Examples and tags are JSON read and written whole and never searched in SQL (AD-18's fourth place, as
-- a document's recipe; C4 a); the domain checks their elements. Owner and steward come with slice 43 (C5 a).
-- It only adds a table.

create table catalog_entry (
  id                 uuid primary key,
  workspace_id       uuid not null references workspace (id),
  concept_id         uuid references concept (id),
  entity_id          uuid references entity (id),
  attribute_id       uuid references attribute (id),
  relationship_id    uuid references relationship (id),
  source_system_id   uuid references source_system (id),
  source_table_id    uuid references source_table (id),
  source_column_id   uuid references source_column (id),
  mapping_id         uuid references mapping (id),
  requirement_id     uuid references requirement (id),
  classification_id  uuid references classification (id),
  stereotype_id      uuid references stereotype (id),
  description        text,
  examples           jsonb not null default '[]'::jsonb,
  tags               jsonb not null default '[]'::jsonb,
  version            integer not null default 1,
  created_at         timestamptz not null,
  created_by         uuid not null references app_user (id),
  updated_at         timestamptz not null,
  updated_by         uuid not null references app_user (id),
  deleted_at         timestamptz,
  constraint catalog_entry_one_item_ck check (
    (case when concept_id is null then 0 else 1 end) + (case when entity_id is null then 0 else 1 end) +
    (case when attribute_id is null then 0 else 1 end) + (case when relationship_id is null then 0 else 1 end) +
    (case when source_system_id is null then 0 else 1 end) + (case when source_table_id is null then 0 else 1 end) +
    (case when source_column_id is null then 0 else 1 end) + (case when mapping_id is null then 0 else 1 end) +
    (case when requirement_id is null then 0 else 1 end) + (case when classification_id is null then 0 else 1 end) +
    (case when stereotype_id is null then 0 else 1 end) = 1),
  constraint catalog_entry_description_ck check (
    description is null or (length(description) between 1 and 10000 and description = btrim(description))),
  constraint catalog_entry_examples_ck check (jsonb_typeof(examples) = 'array' and jsonb_array_length(examples) <= 10),
  constraint catalog_entry_tags_ck check (jsonb_typeof(tags) = 'array' and jsonb_array_length(tags) <= 20),
  constraint catalog_entry_not_empty_ck check (
    description is not null or jsonb_array_length(examples) > 0 or jsonb_array_length(tags) > 0)
);

-- one live entry per item; each also serves as the column's index
create unique index catalog_entry_concept_uq on catalog_entry (concept_id) where concept_id is not null and deleted_at is null;
create unique index catalog_entry_entity_uq on catalog_entry (entity_id) where entity_id is not null and deleted_at is null;
create unique index catalog_entry_attribute_uq on catalog_entry (attribute_id) where attribute_id is not null and deleted_at is null;
create unique index catalog_entry_relationship_uq on catalog_entry (relationship_id) where relationship_id is not null and deleted_at is null;
create unique index catalog_entry_source_system_uq on catalog_entry (source_system_id) where source_system_id is not null and deleted_at is null;
create unique index catalog_entry_source_table_uq on catalog_entry (source_table_id) where source_table_id is not null and deleted_at is null;
create unique index catalog_entry_source_column_uq on catalog_entry (source_column_id) where source_column_id is not null and deleted_at is null;
create unique index catalog_entry_mapping_uq on catalog_entry (mapping_id) where mapping_id is not null and deleted_at is null;
create unique index catalog_entry_requirement_uq on catalog_entry (requirement_id) where requirement_id is not null and deleted_at is null;
create unique index catalog_entry_classification_uq on catalog_entry (classification_id) where classification_id is not null and deleted_at is null;
create unique index catalog_entry_stereotype_uq on catalog_entry (stereotype_id) where stereotype_id is not null and deleted_at is null;
create index catalog_entry_workspace_ix on catalog_entry (workspace_id) where deleted_at is null;

alter table catalog_entry enable row level security;
