-- Biblioteka Ribnik: pokrenuti u SQL Editoru ISKLJUČIVO projekta hxppfgvjnlpfeccvdxhq.
-- Skripta se smije pokrenuti ponovo: svaki blok radi samo kad nešto nedostaje.
-- Postojeće tabele, kolone, podaci, privilegije i politike se NE mijenjaju.
BEGIN;

-- 1) ČLANOVI ---------------------------------------------------------------
DO $setup$
BEGIN
  IF to_regclass('public.members') IS NULL THEN
    CREATE TABLE public.members (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id),
      full_name text NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 2 AND 100),
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (id, user_id)
    );
    GRANT SELECT, INSERT ON public.members TO authenticated;
    GRANT ALL ON public.members TO service_role;
    ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
    CREATE POLICY members_owner_read ON public.members FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
    CREATE POLICY members_owner_insert ON public.members FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
    CREATE INDEX members_user_id_idx ON public.members(user_id);
    RAISE NOTICE 'Tabela members je kreirana.';
  ELSE
    RAISE NOTICE 'Tabela members postoji; nije izmijenjena.';
  END IF;
END $setup$;

-- 2) POZAJMICE -------------------------------------------------------------
DO $setup$
BEGIN
  IF to_regclass('public.loans') IS NULL THEN
    CREATE TABLE public.loans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id),
      member_id uuid NOT NULL,
      book_title text NOT NULL CHECK (char_length(btrim(book_title)) BETWEEN 2 AND 150),
      author text CHECK (author IS NULL OR char_length(author) <= 120),
      borrowed_on date NOT NULL,
      due_on date NOT NULL CHECK (due_on >= borrowed_on),
      returned_at timestamptz DEFAULT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (member_id, user_id) REFERENCES public.members(id, user_id)
    );
    GRANT SELECT, INSERT ON public.loans TO authenticated;
    GRANT UPDATE (returned_at) ON public.loans TO authenticated;
    GRANT ALL ON public.loans TO service_role;
    ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
    CREATE POLICY loans_owner_read ON public.loans FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
    CREATE POLICY loans_owner_insert ON public.loans FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id AND returned_at IS NULL);
    CREATE POLICY loans_owner_return ON public.loans FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id AND returned_at IS NULL) WITH CHECK ((SELECT auth.uid()) = user_id AND returned_at IS NOT NULL);
    CREATE INDEX loans_user_id_idx ON public.loans(user_id);
    CREATE INDEX loans_member_user_idx ON public.loans(member_id, user_id);
    -- Column grants forbid editing other fields; trigger enforces the one-way transition
    -- even if privileges are widened later. Never replaces an existing function.
    EXECUTE $ddl$
      CREATE FUNCTION public.ribnik_validate_return_v1() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $body$
      BEGIN
        IF OLD.returned_at IS NOT NULL OR NEW.returned_at IS NULL OR
          (to_jsonb(NEW) - 'returned_at') IS DISTINCT FROM (to_jsonb(OLD) - 'returned_at') THEN
          RAISE EXCEPTION 'Dozvoljeno je samo prvo evidentiranje vraćanja knjige.';
        END IF;
        RETURN NEW;
      END $body$;
    $ddl$;
    CREATE TRIGGER ribnik_return_once BEFORE UPDATE ON public.loans FOR EACH ROW EXECUTE FUNCTION public.ribnik_validate_return_v1();
    RAISE NOTICE 'Tabela loans je kreirana.';
  ELSE
    RAISE NOTICE 'Tabela loans postoji; nije izmijenjena.';
  END IF;
END $setup$;

-- 3) PRIVATNI PROFILI ------------------------------------------------------
-- Profil se kreira automatski pri registraciji kad je to dozvoljeno, a inače
-- pri prvom čuvanju stranice „Moj profil“. Zbog toga uloga u SQL Editoru ne
-- mora biti vlasnik tabele auth.users da bi priprema bila završena.
DO $setup$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    CREATE TABLE public.profiles (
      id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
      display_name text CHECK (display_name IS NULL OR char_length(btrim(display_name)) BETWEEN 2 AND 100),
      created_at timestamptz NOT NULL DEFAULT now()
    );
    RAISE NOTICE 'Tabela profiles je kreirana.';
  ELSE
    RAISE NOTICE 'Tabela profiles postoji; dopunjuju se samo dozvole i politike.';
  END IF;

  GRANT SELECT ON public.profiles TO authenticated;
  GRANT INSERT (id, display_name) ON public.profiles TO authenticated;
  GRANT UPDATE (display_name) ON public.profiles TO authenticated;
  GRANT ALL ON public.profiles TO service_role;
  ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_owner_read') THEN
    CREATE POLICY profiles_owner_read ON public.profiles FOR SELECT TO authenticated USING ((SELECT auth.uid()) = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_owner_insert') THEN
    CREATE POLICY profiles_owner_insert ON public.profiles FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_owner_update') THEN
    CREATE POLICY profiles_owner_update ON public.profiles FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = id) WITH CHECK ((SELECT auth.uid()) = id);
  END IF;

  -- Automatizacija pri registraciji: proba se, ali ne prekida pripremu baze.
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'ribnik_profile_on_signup' AND tgrelid = 'auth.users'::regclass) THEN
    BEGIN
      EXECUTE $ddl$
        CREATE FUNCTION public.ribnik_create_profile_v1() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $body$
        DECLARE clean_name text;
        BEGIN
          clean_name := btrim(NEW.raw_user_meta_data->>'display_name');
          IF char_length(clean_name) NOT BETWEEN 2 AND 100 THEN clean_name := NULL; END IF;
          INSERT INTO public.profiles(id, display_name) VALUES (NEW.id, clean_name);
          RETURN NEW;
        END $body$;
      $ddl$;
      REVOKE EXECUTE ON FUNCTION public.ribnik_create_profile_v1() FROM PUBLIC, anon, authenticated;
      CREATE TRIGGER ribnik_profile_on_signup AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.ribnik_create_profile_v1();
      RAISE NOTICE 'Automatsko kreiranje profila pri registraciji je uključeno.';
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Automatsko kreiranje profila pri registraciji nije bilo moguce (razlog: %). Profil se kreira pri prvom čuvanju stranice Moj profil.', SQLERRM;
    END;
  END IF;

  -- Dopuna postojećih naloga: postojeći redovi se ne diraju.
  BEGIN
    INSERT INTO public.profiles(id, display_name)
      SELECT u.id,
             CASE WHEN char_length(btrim(u.raw_user_meta_data->>'display_name')) BETWEEN 2 AND 100
                  THEN btrim(u.raw_user_meta_data->>'display_name') ELSE NULL END
      FROM auth.users u
      ON CONFLICT (id) DO NOTHING;
    RAISE NOTICE 'Postojeći nalozi su dopunjeni profilima bez izmjene postojećih redova.';
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Dopuna profila za postojeće naloge nije uspjela (razlog: %).', SQLERRM;
  END;
END $setup$;
COMMIT;

-- Osvježavanje Data API šeme nakon izmjena.
NOTIFY pgrst, 'reload schema';

-- Dijagnostika (samo čitanje): rezultat mora pokazati profiles sa tri politike.
SELECT table_name, column_name, data_type, column_default FROM information_schema.columns
WHERE table_schema = 'public' AND table_name IN ('members','loans','profiles') ORDER BY table_name, ordinal_position;
SELECT tablename, policyname, roles, cmd, qual, with_check FROM pg_policies
WHERE schemaname = 'public' AND tablename IN ('members','loans','profiles') ORDER BY tablename, policyname;
SELECT table_name, grantee, privilege_type FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND table_name IN ('members','loans','profiles') ORDER BY table_name, grantee;
SELECT table_name, column_name, grantee, privilege_type FROM information_schema.column_privileges
WHERE table_schema = 'public' AND table_name IN ('members','loans','profiles') ORDER BY table_name, column_name, grantee;
SELECT (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='profiles') AS profile_policies,
       (SELECT count(*) FROM pg_trigger WHERE tgname='ribnik_profile_on_signup' AND tgrelid='auth.users'::regclass) AS signup_trigger,
       (SELECT count(*) FROM public.profiles) AS profile_rows;
