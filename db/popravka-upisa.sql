-- Biblioteka Ribnik: popravka upisa članova i pozajmica (projekat hxppfgvjnlpfeccvdxhq).
-- Dopunjuje SAMO ono što nedostaje: dozvole, politike i automatsko popunjavanje vlasnika.
-- Postojeći podaci se ne mijenjaju. Smije se pokrenuti više puta.
BEGIN;
DO $fix$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['members','loans'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('GRANT SELECT, INSERT ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    IF (SELECT column_default FROM information_schema.columns WHERE table_schema='public' AND table_name=t AND column_name='user_id') IS NULL THEN
      EXECUTE format('ALTER TABLE public.%I ALTER COLUMN user_id SET DEFAULT auth.uid()', t);
    END IF;
    IF (SELECT column_default FROM information_schema.columns WHERE table_schema='public' AND table_name=t AND column_name='id') IS NULL THEN
      EXECUTE format('ALTER TABLE public.%I ALTER COLUMN id SET DEFAULT gen_random_uuid()', t);
    END IF;
    IF (SELECT column_default FROM information_schema.columns WHERE table_schema='public' AND table_name=t AND column_name='created_at') IS NULL THEN
      EXECUTE format('ALTER TABLE public.%I ALTER COLUMN created_at SET DEFAULT now()', t);
    END IF;
  END LOOP;
  GRANT UPDATE (returned_at) ON public.loans TO authenticated;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='members' AND cmd='SELECT') THEN
    CREATE POLICY members_owner_read ON public.members FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='members' AND cmd='INSERT') THEN
    CREATE POLICY members_owner_insert ON public.members FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='loans' AND cmd='SELECT') THEN
    CREATE POLICY loans_owner_read ON public.loans FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='loans' AND cmd='INSERT') THEN
    CREATE POLICY loans_owner_insert ON public.loans FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id AND returned_at IS NULL);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='loans' AND cmd='UPDATE') THEN
    CREATE POLICY loans_owner_return ON public.loans FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id AND returned_at IS NULL) WITH CHECK ((SELECT auth.uid()) = user_id AND returned_at IS NOT NULL);
  END IF;
END $fix$;
COMMIT;
NOTIFY pgrst, 'reload schema';

-- Dijagnostika (samo čitanje)
SELECT table_name, column_name, is_nullable, column_default FROM information_schema.columns
WHERE table_schema='public' AND table_name IN ('members','loans') ORDER BY table_name, ordinal_position;
SELECT tablename, policyname, cmd, qual, with_check FROM pg_policies
WHERE schemaname='public' AND tablename IN ('members','loans') ORDER BY tablename, cmd;
