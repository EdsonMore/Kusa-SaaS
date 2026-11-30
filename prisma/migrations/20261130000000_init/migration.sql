-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "rol_usuario" AS ENUM ('dueño', 'vendedor');

-- CreateEnum
CREATE TYPE "metodo_pago" AS ENUM ('efectivo', 'yape', 'plin', 'tarjeta');

-- CreateTable
CREATE TABLE "tenants" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profiles" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "rol" "rol_usuario" NOT NULL DEFAULT 'vendedor',

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "productos" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "precio" DECIMAL(10,2) NOT NULL,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "codigo_barras" TEXT,

    CONSTRAINT "productos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ventas" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "total" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "metodo_pago" "metodo_pago" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vendedor_id" UUID NOT NULL,

    CONSTRAINT "ventas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "venta_items" (
    "id" UUID NOT NULL,
    "venta_id" UUID NOT NULL,
    "producto_id" UUID NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "precio_unitario" DECIMAL(10,2) NOT NULL DEFAULT 0,

    CONSTRAINT "venta_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profiles_email_key" ON "profiles"("email");

-- CreateIndex
CREATE INDEX "profiles_tenant_id_idx" ON "profiles"("tenant_id");

-- CreateIndex
CREATE INDEX "productos_tenant_id_idx" ON "productos"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "productos_tenant_id_codigo_barras_key" ON "productos"("tenant_id", "codigo_barras");

-- CreateIndex
CREATE INDEX "ventas_tenant_id_created_at_idx" ON "ventas"("tenant_id", "created_at");

-- CreateIndex
CREATE INDEX "venta_items_venta_id_idx" ON "venta_items"("venta_id");

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "productos" ADD CONSTRAINT "productos_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ventas" ADD CONSTRAINT "ventas_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ventas" ADD CONSTRAINT "ventas_vendedor_id_fkey" FOREIGN KEY ("vendedor_id") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venta_items" ADD CONSTRAINT "venta_items_venta_id_fkey" FOREIGN KEY ("venta_id") REFERENCES "ventas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venta_items" ADD CONSTRAINT "venta_items_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ===================== A mano (Prisma no lo modela) =====================

ALTER TABLE productos ADD CHECK (precio >= 0), ADD CHECK (stock >= 0);
ALTER TABLE venta_items ADD CHECK (cantidad > 0);

-- Rol de la app: NO superusuario (los superusuarios ignoran RLS).
-- ponytail: password fija de desarrollo; en producción créalo fuera de la migración con password secreta.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kusa_app') THEN
    CREATE ROLE kusa_app LOGIN PASSWORD 'kusa_app_dev';
  END IF;
END $$;
GRANT USAGE ON SCHEMA public TO kusa_app;
GRANT SELECT ON tenants, profiles TO kusa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON productos TO kusa_app;
GRANT SELECT, INSERT ON ventas, venta_items TO kusa_app;

-- Usuario actual: lo fija la app por transacción con set_config('app.user_id', ...) (reemplaza auth.uid())
CREATE FUNCTION mi_usuario() RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT nullif(current_setting('app.user_id', true), '')::uuid $$;

CREATE FUNCTION mi_tenant() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT tenant_id FROM profiles WHERE id = mi_usuario() $$;

CREATE FUNCTION es_dueno() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT exists (SELECT 1 FROM profiles WHERE id = mi_usuario() AND rol = 'dueño') $$;

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas ENABLE ROW LEVEL SECURITY;
ALTER TABLE venta_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY ver_mi_bodega ON tenants FOR SELECT TO kusa_app USING (id = mi_tenant());
CREATE POLICY ver_perfiles ON profiles FOR SELECT TO kusa_app USING (tenant_id = mi_tenant());

-- Productos: todos leen; solo el dueño crea/edita/borra (vendedor no toca precios)
CREATE POLICY leer_productos ON productos FOR SELECT TO kusa_app USING (tenant_id = mi_tenant());
CREATE POLICY dueno_gestiona_productos ON productos FOR ALL TO kusa_app
  USING (tenant_id = mi_tenant() AND es_dueno())
  WITH CHECK (tenant_id = mi_tenant() AND es_dueno());

-- Ventas: cualquiera inserta a su nombre; vendedor solo ve las suyas de hoy (hora Lima)
CREATE POLICY registrar_venta ON ventas FOR INSERT TO kusa_app
  WITH CHECK (tenant_id = mi_tenant() AND vendedor_id = mi_usuario());
CREATE POLICY ver_ventas ON ventas FOR SELECT TO kusa_app USING (
  tenant_id = mi_tenant() AND (
    es_dueno() OR (
      vendedor_id = mi_usuario()
      AND (created_at AT TIME ZONE 'America/Lima')::date = (now() AT TIME ZONE 'America/Lima')::date
    )
  )
);

CREATE POLICY ver_items ON venta_items FOR SELECT TO kusa_app
  USING (exists (SELECT 1 FROM ventas v WHERE v.id = venta_id));
CREATE POLICY agregar_items ON venta_items FOR INSERT TO kusa_app
  WITH CHECK (exists (SELECT 1 FROM ventas v WHERE v.id = venta_id AND v.vendedor_id = mi_usuario()));

-- El cliente NO decide precio ni total: los fija la BD y descuenta stock
CREATE FUNCTION antes_de_item() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE productos SET stock = stock - NEW.cantidad
   WHERE id = NEW.producto_id
     AND tenant_id = (SELECT tenant_id FROM ventas WHERE id = NEW.venta_id)
  RETURNING precio INTO NEW.precio_unitario;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Producto no existe en esta bodega';
  END IF;  -- stock negativo lo frena el CHECK (stock >= 0)

  UPDATE ventas SET total = total + NEW.precio_unitario * NEW.cantidad WHERE id = NEW.venta_id;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_venta_item BEFORE INSERT ON venta_items
  FOR EACH ROW EXECUTE FUNCTION antes_de_item();

CREATE FUNCTION venta_total_cero() RETURNS trigger LANGUAGE plpgsql
AS $$ BEGIN NEW.total := 0; RETURN NEW; END $$;

CREATE TRIGGER trg_venta_total BEFORE INSERT ON ventas
  FOR EACH ROW EXECUTE FUNCTION venta_total_cero();
