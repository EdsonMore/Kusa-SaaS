/*
  Warnings:

  - Added the required column `password_hash` to the `profiles` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "password_hash" TEXT NOT NULL;

-- ===================== A mano =====================
-- kusa_app no puede leer profiles sin sesión (RLS) ni crear tenants: estas dos
-- funciones son la única puerta, acotada a login y registro.

CREATE FUNCTION login_buscar(p_email text)
RETURNS TABLE (id uuid, tenant_id uuid, rol text, password_hash text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT id, tenant_id, rol::text, password_hash FROM profiles WHERE email = lower(p_email) $$;

-- Registro = nueva bodega + su dueño. Devuelve NULL si el email ya existe.
CREATE FUNCTION registrar_dueno(p_bodega text, p_email text, p_hash text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_tenant uuid := gen_random_uuid(); v_user uuid := gen_random_uuid();
BEGIN
  IF exists (SELECT 1 FROM profiles WHERE email = lower(p_email)) THEN RETURN NULL; END IF;
  INSERT INTO tenants (id, nombre) VALUES (v_tenant, p_bodega);
  INSERT INTO profiles (id, tenant_id, email, password_hash, rol)
    VALUES (v_user, v_tenant, lower(p_email), p_hash, 'dueño');
  RETURN v_user;
END $$;

REVOKE EXECUTE ON FUNCTION login_buscar(text), registrar_dueno(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION login_buscar(text), registrar_dueno(text, text, text) TO kusa_app;
