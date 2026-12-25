-- Zviko Growth Engine - Resumable lead searches
--
-- A lead search used to be one request doing web research and list
-- building back to back. On Vercel's Hobby plan any request is stopped at
-- 60 seconds, so slow searches were killed and their (already paid for)
-- work was lost. A search is now a row here, worked through in separate
-- short steps (research, then extraction), each saving its result before
-- the next begins:
--   - leaving or refreshing the page never loses finished work;
--   - a failed step is retried on its own (research is never re-bought
--     just because list-building failed);
--   - usage the AI provider reports is recorded per search;
--   - one active search per user is enforced by the database itself.

create table public.lead_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- queued      -> waiting for the research step
  -- researching -> web research step running
  -- researched  -> research saved, waiting for the extraction step
  -- extracting  -> list-building step running
  -- completed   -> finished with at least one business
  -- no_results  -> finished, nothing matched
  -- failed      -> a step failed; failed_step says which one to retry
  status text not null default 'queued'
    check (status in ('queued', 'researching', 'researched', 'extracting', 'completed', 'no_results', 'failed')),
  criteria jsonb not null,
  -- Normalized criteria, used to spot an identical recent search.
  criteria_key text not null,
  research_summary text,
  source_urls jsonb not null default '[]'::jsonb,
  candidates jsonb,
  failed_step text check (failed_step in ('research', 'extraction')),
  error_message text,
  retryable boolean,
  -- How many times each step has been started (each start is a paid call).
  research_attempts integer not null default 0,
  extraction_attempts integer not null default 0,
  -- Provider-reported usage summed over every finished call:
  -- {inputTokens, outputTokens, webSearchRequests, webFetchRequests}.
  -- A call cut off before it reported usage adds nothing here, so these
  -- numbers are a floor, never an estimate.
  usage jsonb not null default '{}'::jsonb,
  interrupted_calls integer not null default 0,
  step_started_at timestamptz,
  saved_count integer,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lead_searches_user_created_idx on public.lead_searches (user_id, created_at desc);
create index lead_searches_user_criteria_idx on public.lead_searches (user_id, criteria_key, created_at desc);

-- At most one unfinished search per user: duplicate submissions (double
-- clicks, two tabs) can't start a second paid search.
create unique index lead_searches_one_active_per_user
  on public.lead_searches (user_id)
  where status in ('queued', 'researching', 'researched', 'extracting');

create trigger set_updated_at before update on public.lead_searches
  for each row execute function public.set_updated_at();

alter table public.lead_searches enable row level security;
create policy "lead_searches_select_own" on public.lead_searches
  for select to authenticated using (user_id = (select auth.uid()));
create policy "lead_searches_insert_own" on public.lead_searches
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "lead_searches_update_own" on public.lead_searches
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
