DROP TRIGGER IF EXISTS on_auth_user_created_seed ON auth.users;
COMMENT ON FUNCTION public.seed_demo_data() IS 'DEPRECATED: demo seeding disabled; users start empty';