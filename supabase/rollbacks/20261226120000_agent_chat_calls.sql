-- Takes back supabase/migrations/20261226120000_agent_chat_calls.sql (slice 70). Never applied by itself: neither
-- pg:migrate nor the Supabase CLI reads this folder. Run by hand, on Łukasz's command only (docs/decisions.md, AD-52):
--
--   npm run pg:backup
--   npx tsx scripts/pg-rollback.ts 20261226120000_agent_chat_calls
--   git revert -m 1 <slice 70's merge commit>
--
-- It deletes the log's lines of the chat, which have no token, and nothing else. To take back slice 65's migration too, run
-- this one first. It also takes the migration out of the list pg:migrate keeps.

begin;
set local lock_timeout = '15s';

delete from agent_call where access_token_id is null;
alter table agent_call alter column access_token_id set not null;

do $$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    delete from supabase_migrations.schema_migrations where version = '20261226120000';
  end if;
end $$;

commit;
