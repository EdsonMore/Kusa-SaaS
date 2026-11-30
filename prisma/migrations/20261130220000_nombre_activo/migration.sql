-- Nombre visible de cada usuario. Los que ya existen toman lo que va antes del @ (editable después).
ALTER TABLE "profiles" ADD COLUMN "nombre" TEXT;
UPDATE profiles SET nombre = split_part(email, '@', 1);
ALTER TABLE "profiles" ALTER COLUMN "nombre" SET NOT NULL;

-- Productos desactivados (soft delete): no salen en la caja, siguen en el inventario
ALTER TABLE "productos" ADD COLUMN "activo" BOOLEAN NOT NULL DEFAULT true;

-- ===================== A mano =====================
-- Las dos únicas puertas para crear perfiles ahora reciben el nombre (nombre vacío → NOT NULL lo rechaza)
DROP FUNCTION registrar_dueno(text, text, text);
CREATE FUNCTION registrar_dueno(p_bodega text, p_nombre text, p_email text, p_hash text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_tenant uuid := gen_random_uuid(); v_user uuid := gen_random_uuid();
BEGIN
  IF exists (SELECT 1 FROM profiles WHERE email = lower(p_email)) THEN RETURN NULL; END IF;
  INSERT INTO tenants (id, nombre) VALUES (v_tenant, p_bodega);
  INSERT INTO profiles (id, tenant_id, nombre, email, password_hash, rol)
    VALUES (v_user, v_tenant, nullif(btrim(p_nombre), ''), lower(p_email), p_hash, 'dueño');
  RETURN v_user;
END $$;

DROP FUNCTION crear_vendedor(text, text);
CREATE FUNCTION crear_vendedor(p_nombre text, p_email text, p_hash text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_user uuid := gen_random_uuid();
BEGIN
  IF NOT es_dueno() THEN
    RAISE EXCEPTION 'Solo el dueño puede crear vendedores';
  END IF;
  IF exists (SELECT 1 FROM profiles WHERE email = lower(p_email)) THEN RETURN NULL; END IF;
  INSERT INTO profiles (id, tenant_id, nombre, email, password_hash, rol)
    VALUES (v_user, mi_tenant(), nullif(btrim(p_nombre), ''), lower(p_email), p_hash, 'vendedor');
  RETURN v_user;
END $$;

REVOKE EXECUTE ON FUNCTION registrar_dueno(text, text, text, text), crear_vendedor(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION registrar_dueno(text, text, text, text), crear_vendedor(text, text, text) TO kusa_app;

-- Un producto inactivo no se puede vender aunque la pantalla de la caja esté desactualizada
CREATE OR REPLACE FUNCTION antes_de_item() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE productos SET stock = stock - NEW.cantidad
   WHERE id = NEW.producto_id
     AND activo
     AND tenant_id = (SELECT tenant_id FROM ventas WHERE id = NEW.venta_id)
  RETURNING precio INTO NEW.precio_unitario;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Producto no disponible en esta bodega';
  END IF;  -- stock negativo lo frena el CHECK (stock >= 0)

  UPDATE ventas SET
    total = total + NEW.precio_unitario * NEW.cantidad,
    monto_recibido = CASE WHEN metodo_pago = 'efectivo' THEN monto_recibido
                          ELSE total + NEW.precio_unitario * NEW.cantidad END,
    vuelto = CASE WHEN metodo_pago = 'efectivo' THEN monto_recibido - (total + NEW.precio_unitario * NEW.cantidad)
                  ELSE 0 END
  WHERE id = NEW.venta_id;
  RETURN NEW;
END $$;
