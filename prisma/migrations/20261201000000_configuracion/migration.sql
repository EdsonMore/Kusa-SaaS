-- /configuracion: el dueño edita nombre, RUC y dirección de SU bodega (solo esas columnas)
GRANT UPDATE (nombre, ruc, direccion) ON tenants TO kusa_app;
CREATE POLICY dueno_edita_bodega ON tenants FOR UPDATE TO kusa_app
  USING (id = mi_tenant() AND es_dueno())
  WITH CHECK (id = mi_tenant() AND es_dueno());
