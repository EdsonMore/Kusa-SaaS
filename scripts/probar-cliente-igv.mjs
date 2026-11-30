// Prueba IGV, datos del cliente y serie boleta/factura con el rol real (kusa_app + RLS), en una transacción que se deshace.
// Uso: node scripts/probar-cliente-igv.mjs
import "dotenv/config";
import assert from "node:assert/strict";
import pg from "pg";

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const q = async (sql, p) => (await c.query(sql, p)).rows[0];
try {
  await c.query("begin");
  const t = (await q("insert into tenants (id, nombre) values (gen_random_uuid(), 'A') returning id")).id;
  const u = (await q("insert into profiles (id, tenant_id, nombre, email, password_hash, rol) values (gen_random_uuid(), $1, 'D', 'd@igv.test', 'x', 'dueño') returning id", [t])).id;
  const p = (await q("insert into productos (id, tenant_id, nombre, precio, stock) values (gen_random_uuid(), $1, 'Gaseosa', 5.90, 100) returning id", [t])).id;
  await c.query("set local role kusa_app");
  await c.query("select set_config('app.user_id', $1, true)", [u]);

  const vender = async (cant, nombre = null, ruc = null, igvTrucho = 999) => {
    await c.query("savepoint s");
    try {
      const v = await q(
        "insert into ventas (id, tenant_id, vendedor_id, metodo_pago, cliente_nombre, cliente_ruc, igv) values (gen_random_uuid(), $1, $2, 'yape', $3, $4, $5) returning id",
        [t, u, nombre, ruc, igvTrucho],
      );
      await c.query("insert into venta_items (id, venta_id, producto_id, cantidad) values (gen_random_uuid(), $1, $2, $3)", [v.id, p, cant]);
      return q("select serie, correlativo, total::text, igv::text, cliente_nombre, cliente_ruc from ventas where id = $1", [v.id]);
    } catch (e) {
      await c.query("rollback to savepoint s");
      throw e;
    }
  };

  // 2 x 5.90 = 11.80 con IGV → subtotal 10.00, IGV 1.80 (la app no puede fijar el IGV)
  assert.deepEqual(await vender(2), { serie: "B001", correlativo: 1, total: "11.80", igv: "1.80", cliente_nombre: null, cliente_ruc: null });
  // Boleta con DNI sigue en B001
  assert.equal((await vender(1, "Juan Pérez", "12345678")).serie, "B001");
  // Factura: RUC de 11 dígitos → serie F001, numerada aparte
  assert.deepEqual(await vender(1, "Comercial Andina SAC", "20123456789"), {
    serie: "F001", correlativo: 1, total: "5.90", igv: "0.90", cliente_nombre: "Comercial Andina SAC", cliente_ruc: "20123456789",
  });
  // Factura sin razón social y documentos inválidos: la BD los rechaza
  await assert.rejects(vender(1, null, "20123456789"), /ventas_factura_razon/);
  await assert.rejects(vender(1, "X", "123"), /ventas_cliente_doc/);
  console.log("OK: IGV, cliente y serie boleta/factura");
} finally {
  await c.query("rollback");
  await c.end();
}
