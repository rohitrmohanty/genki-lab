-- Supabase's "enable RLS on new tables" event trigger function. It only needs to run for whoever creates
-- tables (the postgres role); the website's roles never do, so they don't need to execute it.
-- Guarded so it also runs on a project where that option is off and the function doesn't exist.
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
