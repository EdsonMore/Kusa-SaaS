-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- ===================== A mano =====================
-- kusa_app no puede insertar en profiles (RLS). Esta función es la única puerta para crear
-- vendedores: solo un dueño, siempre en SU bodega y siempre con rol 'vendedor'.
-- Devuelve NULL si el email ya existe. Requiere app.user_id (comoUsuario).
CREATE FUNCTION crear_vendedor(p_email text, p_hash text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_user uuid := gen_random_uuid();
BEGIN
  IF NOT es_dueno() THEN
    RAISE EXCEPTION 'Solo el dueño puede crear vendedores';
  END IF;
  IF exists (SELECT 1 FROM profiles WHERE email = lower(p_email)) THEN RETURN NULL; END IF;
  INSERT INTO profiles (id, tenant_id, email, password_hash, rol)
    VALUES (v_user, mi_tenant(), lower(p_email), p_hash, 'vendedor');
  RETURN v_user;
END $$;

REVOKE EXECUTE ON FUNCTION crear_vendedor(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION crear_vendedor(text, text) TO kusa_app;
