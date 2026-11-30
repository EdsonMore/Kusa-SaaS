// Prueba los triggers de total/vuelto en una transacción que se deshace (no deja datos).
// Uso: node scripts/probar-vuelto.mjs
import "dotenv/config";
import assert from "node:assert/strict";
import pg from "pg";

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const q = async (sql, p) => (await c.query(sql, p)).rows[0];
try {
  await c.query("begin");
  const { t } = await q("insert into tenants (id, nombre) values (gen_random_uuid(), 'prueba') returning id t");
  const { u } = await q("insert into profiles (id, tenant_id, nombre, email, password_hash) values (gen_random_uuid(), $1, 'P', 'p@vuelto.test', 'x') returning id u", [t]);
  const { p } = await q("insert into productos (id, tenant_id, nombre, precio, stock) values (gen_random_uuid(), $1, 'Pan', 2.50, 10) returning id p", [t]);
  const venta = async (metodo, recibido, cant) => {
    const { v } = await q(
      "insert into ventas (id, tenant_id, vendedor_id, metodo_pago, monto_recibido, vuelto) values (gen_random_uuid(), $1, $2, $3, $4, 999) returning id v",
      [t, u, metodo, recibido],
    );
    await c.query("insert into venta_items (id, venta_id, producto_id, cantidad) values (gen_random_uuid(), $1, $2, $3)", [v, p, cant]);
    return q("select total::float8, monto_recibido::float8 recibido, vuelto::float8 from ventas where id = $1", [v]);
  };

  assert.deepEqual(await venta("efectivo", 10, 3), { total: 7.5, recibido: 10, vuelto: 2.5 });
  assert.deepEqual(await venta("yape", 50, 2), { total: 5, recibido: 5, vuelto: 0 }); // monto exacto

  await c.query("savepoint s");
  await assert.rejects(venta("efectivo", 5, 3), /ventas_pago_suficiente/); // 7.50 > 5
  await c.query("rollback to s");
  await assert.rejects(venta("efectivo", null, 1), /Falta el monto recibido/);
  await c.query("rollback to s");
  // Un producto desactivado no se puede vender (aunque la caja tenga la pantalla vieja)
  await c.query("update productos set activo = false where id = $1", [p]);
  await assert.rejects(venta("yape", null, 1), /no disponible/);
  console.log("OK: vuelto correcto y productos inactivos bloqueados");
} finally {
  await c.query("rollback");
  await c.end();
}
