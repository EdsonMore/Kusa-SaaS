-- AlterTable
ALTER TABLE "ventas" ADD COLUMN     "monto_recibido" DECIMAL(10,2),
ADD COLUMN     "vuelto" DECIMAL(10,2);

-- ===================== A mano =====================
-- El vuelto lo calcula la BD (igual que el total). Ventas antiguas quedan en NULL.
-- El total solo sube al agregar ítems, así que el CHECK frena justo el ítem que deja el pago corto.
ALTER TABLE ventas ADD CONSTRAINT ventas_pago_suficiente CHECK (vuelto >= 0);

-- Al crear la venta: efectivo exige monto recibido; Yape/Plin/Tarjeta = monto exacto
CREATE OR REPLACE FUNCTION venta_total_cero() RETURNS trigger LANGUAGE plpgsql
AS $$
BEGIN
  NEW.total := 0;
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

-- Cada ítem suma al total y recalcula el vuelto (en el SET, las columnas valen lo de antes)
CREATE OR REPLACE FUNCTION antes_de_item() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE productos SET stock = stock - NEW.cantidad
   WHERE id = NEW.producto_id
     AND tenant_id = (SELECT tenant_id FROM ventas WHERE id = NEW.venta_id)
  RETURNING precio INTO NEW.precio_unitario;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Producto no existe en esta bodega';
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
