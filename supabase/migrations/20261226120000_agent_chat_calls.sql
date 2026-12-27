-- Slice 70 (step 2): the chat «Ask the agent» reads the model with the person's own session, not with an access token, and
-- its calls go into the same log. A call without a token is the chat's. Nothing else changes: the code before the slice
-- always writes a token and goes on working on this schema.
--
-- Taken back by supabase/rollbacks/20261226120000_agent_chat_calls.sql.

alter table agent_call alter column access_token_id drop not null;
