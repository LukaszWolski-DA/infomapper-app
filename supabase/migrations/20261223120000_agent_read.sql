-- Slice 65, step 3a: what an AI agent's read access is kept in (INFOMAPPER_AGENT_READ). Four new tables; nothing that
-- exists is renamed, dropped or changed, so the app runs on a database without this migration while the variable is unset.
--
-- 1. `agent_read_workspace`: a live row says that agents may read the workspace; without one they may not (the default).
--    Its own table, not a column on `workspace`, so no page reads anything new. Turning it off soft-deletes the row.
-- 2. `access_token`: a person's token for an agent. Only the SHA-256 of the token is stored, never the token. It ends when
--    it expires or is revoked. `last_used_at` is written at most every few minutes and is no change event.
-- 3. `access_token_workspace`: the workspaces a token may read, fixed when it is made.
-- 4. `agent_call`: the log of the agents' calls: who, tool, workspace, time; never a question or an answer. No foreign key
--    on `workspace_id`: the help's example is a workspace without a row. Rows are only added.
--
-- Outside undo, never in a baseline, an export, a copy or a backup. Row Level Security on, no policy (AD-05's note).

create table agent_read_workspace (
  id            uuid primary key,
  workspace_id  uuid not null references workspace (id),
  version       integer not null default 1,
  created_at    timestamptz not null,
  created_by    uuid not null references app_user (id),
  updated_at    timestamptz not null,
  updated_by    uuid not null references app_user (id),
  deleted_at    timestamptz
);
create unique index agent_read_workspace_live_uq on agent_read_workspace (workspace_id) where deleted_at is null;

create table access_token (
  id            uuid primary key,
  user_id       uuid not null references app_user (id),
  name          text not null,
  token_hash    text not null,
  created_at    timestamptz not null,
  expires_at    timestamptz not null,
  revoked_at    timestamptz,
  last_used_at  timestamptz,
  constraint access_token_name_ck check (length(name) between 1 and 80 and name = btrim(name)),
  constraint access_token_hash_ck check (token_hash ~ '^[0-9a-f]{64}$'),
  constraint access_token_expiry_ck check (expires_at > created_at)
);
create unique index access_token_hash_uq on access_token (token_hash);
create index access_token_user_ix on access_token (user_id);

create table access_token_workspace (
  access_token_id  uuid not null references access_token (id),
  workspace_id     uuid not null references workspace (id),
  created_at       timestamptz not null,
  primary key (access_token_id, workspace_id)
);
create index access_token_workspace_workspace_ix on access_token_workspace (workspace_id);

create table agent_call (
  id               uuid primary key,
  access_token_id  uuid not null references access_token (id),
  user_id          uuid not null references app_user (id),
  tool             text not null,
  workspace_id     uuid,
  occurred_at      timestamptz not null,
  constraint agent_call_tool_ck check (length(tool) between 1 and 60)
);
create index agent_call_workspace_ix on agent_call (workspace_id, occurred_at);
create index agent_call_token_ix on agent_call (access_token_id, occurred_at);

alter table agent_read_workspace enable row level security;
alter table access_token enable row level security;
alter table access_token_workspace enable row level security;
alter table agent_call enable row level security;
