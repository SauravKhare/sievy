CREATE OR REPLACE FUNCTION public.app_current_user_id()
RETURNS text
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')
$$;
--> statement-breakpoint

DO $$
DECLARE
  table_name text;
  owned_tables text[] := ARRAY[
    'resume',
    'resume_experience',
    'resume_education',
    'resume_project',
    'resume_certification',
    'resume_language',
    'resume_skill',
    'company',
    'job_application',
    'application_status_history',
    'job_skill',
    'interview',
    'contact',
    'tailored_resume',
    'tailored_resume_version'
  ];
BEGIN
  FOREACH table_name IN ARRAY owned_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_owner', table_name);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (user_id = public.app_current_user_id()) WITH CHECK (user_id = public.app_current_user_id())',
      table_name || '_owner',
      table_name
    );
  END LOOP;
END
$$;
