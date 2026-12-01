-- Enlace público de la boleta (para mandarla por WhatsApp sin login).
-- El token lo genera la BD al insertar la venta; las ventas antiguas también reciben uno.
ALTER TABLE "ventas" ADD COLUMN "token_publico" UUID NOT NULL DEFAULT gen_random_uuid();

-- CreateIndex
CREATE UNIQUE INDEX "ventas_token_publico_key" ON "ventas"("token_publico");

-- ===================== A mano =====================
-- Sin sesión RLS no deja leer nada: esta función es la única puerta, y solo abre
-- la venta cuyo token (aleatorio, 122 bits) se conoce. Devuelve NULL si no existe.
CREATE FUNCTION boleta_publica(p_token uuid)
RETURNS json LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT json_build_object(
    'id', v.id, 'serie', v.serie, 'correlativo', v.correlativo, 'metodo', v.metodo_pago::text,
    'total', v.total::float8, 'igv', v.igv::float8,
    'cliente_nombre', v.cliente_nombre, 'cliente_ruc', v.cliente_ruc,
    'recibido', v.monto_recibido::float8, 'vuelto', v.vuelto::float8,
    'fecha', to_char(v.created_at AT TIME ZONE 'America/Lima', 'DD/MM/YYYY'),
    'fecha_iso', to_char(v.created_at AT TIME ZONE 'America/Lima', 'YYYY-MM-DD'),
    'hora', to_char(v.created_at AT TIME ZONE 'America/Lima', 'HH24:MI'),
    'cajero', p.nombre, 'bodega', t.nombre, 'ruc', t.ruc, 'direccion', t.direccion,
    -- ponytail: muestra el nombre actual del producto; guardar una copia en venta_items al integrar SUNAT
    'items', (SELECT coalesce(json_agg(json_build_object(
                'cantidad', i.cantidad, 'nombre', pr.nombre, 'precio', i.precio_unitario::float8
              ) ORDER BY pr.nombre), '[]')
              FROM venta_items i JOIN productos pr ON pr.id = i.producto_id WHERE i.venta_id = v.id)
  )
  FROM ventas v JOIN profiles p ON p.id = v.vendedor_id JOIN tenants t ON t.id = v.tenant_id
  WHERE v.token_publico = p_token
$$;

REVOKE EXECUTE ON FUNCTION boleta_publica(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION boleta_publica(uuid) TO kusa_app;
