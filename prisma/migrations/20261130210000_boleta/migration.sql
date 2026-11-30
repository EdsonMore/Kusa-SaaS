-- Datos de la bodega para la boleta
ALTER TABLE "tenants" ADD COLUMN "ruc" TEXT,
ADD COLUMN "direccion" TEXT;

-- Numeración de boletas (serie + correlativo)
ALTER TABLE "ventas" ADD COLUMN "serie" TEXT NOT NULL DEFAULT 'B001',
ADD COLUMN "correlativo" INTEGER NOT NULL DEFAULT 0;

-- Las ventas que ya existían reciben su número en orden de fecha, por bodega
UPDATE ventas v SET correlativo = s.n
FROM (SELECT id, row_number() OVER (PARTITION BY tenant_id ORDER BY created_at, id) AS n FROM ventas) s
WHERE v.id = s.id;

-- CreateIndex
CREATE UNIQUE INDEX "ventas_tenant_id_serie_correlativo_key" ON "ventas"("tenant_id", "serie", "correlativo");

-- ===================== A mano =====================
-- El número lo pone la BD, nunca la app:
--  * SECURITY DEFINER: un vendedor solo ve sus ventas (RLS), pero el max() debe ver todas las de la bodega.
--  * El advisory lock por bodega serializa dos cobros simultáneos; el UNIQUE es la red de seguridad.
CREATE FUNCTION asignar_boleta() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  NEW.serie := 'B001';
  PERFORM pg_advisory_xact_lock(hashtext('boleta:' || NEW.tenant_id::text));
  SELECT coalesce(max(correlativo), 0) + 1 INTO NEW.correlativo
    FROM ventas WHERE tenant_id = NEW.tenant_id AND serie = NEW.serie;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_asignar_boleta BEFORE INSERT ON ventas
  FOR EACH ROW EXECUTE FUNCTION asignar_boleta();
