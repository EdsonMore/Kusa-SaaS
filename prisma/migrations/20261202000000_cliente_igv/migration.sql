-- Datos del cliente (boleta con DNI / factura con RUC) e IGV desglosado
ALTER TABLE "ventas" ADD COLUMN "cliente_nombre" TEXT,
ADD COLUMN "cliente_ruc" TEXT,
ADD COLUMN "igv" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- ===================== A mano =====================
-- DNI = 8 dígitos (boleta), RUC = 11 dígitos (factura). Una factura exige razón social.
ALTER TABLE ventas ADD CONSTRAINT ventas_cliente_doc CHECK (cliente_ruc ~ '^(\d{8}|\d{11})$');
ALTER TABLE ventas ADD CONSTRAINT ventas_factura_razon CHECK (
  cliente_ruc IS NULL OR length(cliente_ruc) <> 11 OR btrim(coalesce(cliente_nombre, '')) <> ''
);

-- Los precios ya incluyen IGV: igv = total * 18/118 (= 18% del subtotal sin IGV). Ventas antiguas también.
UPDATE ventas SET igv = round(total * 18 / 118, 2);

-- Serie según el comprobante: F001 si el cliente dio RUC (factura), B001 si no (boleta). Cada serie numera aparte.
CREATE OR REPLACE FUNCTION asignar_boleta() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  NEW.serie := CASE WHEN length(NEW.cliente_ruc) = 11 THEN 'F001' ELSE 'B001' END;
  PERFORM pg_advisory_xact_lock(hashtext('boleta:' || NEW.tenant_id::text));
  SELECT coalesce(max(correlativo), 0) + 1 INTO NEW.correlativo
    FROM ventas WHERE tenant_id = NEW.tenant_id AND serie = NEW.serie;
  RETURN NEW;
END $$;

-- La app no decide el IGV: arranca en 0 y lo recalcula cada ítem, igual que el total
CREATE OR REPLACE FUNCTION venta_total_cero() RETURNS trigger LANGUAGE plpgsql
AS $$
BEGIN
  NEW.total := 0;
  NEW.igv := 0;
  IF NEW.metodo_pago = 'efectivo' THEN
    IF NEW.monto_recibido IS NULL OR NEW.monto_recibido < 0 THEN
      RAISE EXCEPTION 'Falta el monto recibido';
    END IF;
    NEW.vuelto := NEW.monto_recibido;
  ELSE
    NEW.monto_recibido := 0;
    NEW.vuelto := 0;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION antes_de_item() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_suma numeric := 0;
BEGIN
  UPDATE productos SET stock = stock - NEW.cantidad
   WHERE id = NEW.producto_id
     AND activo
     AND tenant_id = (SELECT tenant_id FROM ventas WHERE id = NEW.venta_id)
  RETURNING precio INTO NEW.precio_unitario;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Producto no disponible en esta bodega';
  END IF;  -- stock negativo lo frena el CHECK (stock >= 0)

  v_suma := NEW.precio_unitario * NEW.cantidad;
  UPDATE ventas SET
    total = total + v_suma,
    igv = round((total + v_suma) * 18 / 118, 2),
    monto_recibido = CASE WHEN metodo_pago = 'efectivo' THEN monto_recibido ELSE total + v_suma END,
    vuelto = CASE WHEN metodo_pago = 'efectivo' THEN monto_recibido - (total + v_suma) ELSE 0 END
  WHERE id = NEW.venta_id;
  RETURN NEW;
END $$;
