-- Takes back supabase/migrations/20261223120000_agent_read.sql (slice 65). Never applied by itself: neither pg:migrate nor
-- the Supabase CLI reads this folder. Run by hand, on Łukasz's command only (docs/decisions.md, AD-52):
--
--   npm run pg:backup
--   npx tsx scripts/pg-rollback.ts 20261223120000_agent_read
--   git revert -m 1 <slice 65's merge commit>
--
-- It drops the four tables the migration created, with every switch, token and logged call in them, and nothing else. No
-- `cascade`: if something made later depends on one of them, it stops and changes nothing. It also takes the migration out
-- of the list pg:migrate keeps, or the reverted code would refuse every later migration as one it does not know.
-- The change log keeps its events about switches and tokens; no hash is in them.

begin;
set local lock_timeout = '15s';

drop table agent_call;
drop table access_token_workspace;
drop table access_token;
drop table agent_read_workspace;

do $$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    delete from supabase_migrations.schema_migrations where version = '20261223120000';
  end if;
end $$;

commit;
