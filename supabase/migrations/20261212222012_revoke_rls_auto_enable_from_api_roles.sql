-- Supabase's "enable RLS on new tables" event trigger function. It only needs to run for whoever creates
-- tables (the postgres role); the website's roles never do, so they don't need to execute it.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
