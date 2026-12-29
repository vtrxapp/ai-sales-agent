-- Let people delete their own finished lead searches from the Leads page.
-- Unfinished ones are excluded so a step can't lose its row mid-run.
-- Nothing references lead_searches: businesses already saved to Prospects
-- are separate rows and are unaffected.
create policy "lead_searches_delete_own_finished" on public.lead_searches
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and status in ('completed', 'no_results', 'failed')
  );
