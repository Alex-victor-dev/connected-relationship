DROP POLICY IF EXISTS vip_settings_read ON public.vip_payment_settings;
CREATE POLICY vip_settings_read ON public.vip_payment_settings FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE OR REPLACE FUNCTION public.is_pix_available() RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.require_approved();
  RETURN EXISTS (SELECT 1 FROM public.vip_payment_settings WHERE id AND coalesce(btrim(pix_key), '') <> '');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.is_pix_available() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_pix_available() TO authenticated, service_role;