-- Slice 64: a person's canvases hidden from their own canvas tabs (docs/prd/slice-64-canvas-context-and-tabs.md;
-- acceptance doc § 2, D-S1 to D-S3, D-T1; AD-51). A row says that the person does not want the canvas among the project's
-- tabs: per person, project and canvas (D-S3), so the same canvas stays visible in the person's other projects and for
-- every colleague. A hide inserts a row; showing it again soft-deletes it; one live row per person, project and canvas.
-- Outside undo (a person's view state, D-71), its change events kept (AD-13); never in a baseline, an export or a
-- document. Rows are made by the app (AD-10): no data here.

create table canvas_tab_hidden (
  id            uuid primary key,
  workspace_id  uuid not null references workspace (id),
  user_id       uuid not null references app_user (id),
  project_id    uuid not null references project (id),
  canvas_id     uuid not null references canvas (id),
  version       integer not null default 1,
  created_at    timestamptz not null,
  created_by    uuid not null references app_user (id),
  updated_at    timestamptz not null,
  updated_by    uuid not null references app_user (id),
  deleted_at    timestamptz,
  constraint canvas_tab_hidden_own_ck check (created_by = user_id)
);
create index canvas_tab_hidden_workspace_user_ix on canvas_tab_hidden (workspace_id, user_id);
create unique index canvas_tab_hidden_live_ux on canvas_tab_hidden (user_id, project_id, canvas_id) where deleted_at is null;

alter table canvas_tab_hidden enable row level security;
