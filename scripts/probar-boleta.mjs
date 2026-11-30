// Prueba la numeración de boletas con el rol real de la app (kusa_app + RLS), en una transacción que se deshace.
// Uso: node scripts/probar-boleta.mjs
import "dotenv/config";
import assert from "node:assert/strict";
import pg from "pg";

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const q = async (sql, p) => (await c.query(sql, p)).rows[0];
try {
  await c.query("begin");
  const nuevo = async (tabla, cols, vals) =>
    (await q(`insert into ${tabla} (id, ${cols}) values (gen_random_uuid(), ${vals.map((_, i) => "$" + (i + 1))}) returning id`, vals)).id;
  const t = await nuevo("tenants", "nombre", ["A"]);
  const t2 = await nuevo("tenants", "nombre", ["B"]);
  const dueno = await nuevo("profiles", "tenant_id, nombre, email, password_hash, rol", [t, "D", "d@b.test", "x", "dueño"]);
  const vend = await nuevo("profiles", "tenant_id, nombre, email, password_hash, rol", [t, "V", "v@b.test", "x", "vendedor"]);
  const otro = await nuevo("profiles", "tenant_id, nombre, email, password_hash, rol", [t2, "O", "o@b.test", "x", "dueño"]);
  await c.query("set local role kusa_app");

  const vender = async (user, tenant, trucho = {}) => {
    await c.query("select set_config('app.user_id', $1, true)", [user]);
    return q(
      "insert into ventas (id, tenant_id, vendedor_id, metodo_pago, serie, correlativo) values (gen_random_uuid(), $1, $2, 'yape', $3, $4) returning serie, correlativo",
      [tenant, user, trucho.serie ?? "B001", trucho.correlativo ?? 0],
    );
  };
  assert.deepEqual(await vender(dueno, t), { serie: "B001", correlativo: 1 });
  assert.deepEqual(await vender(dueno, t), { serie: "B001", correlativo: 2 });
  // El vendedor no ve las ventas de la dueña (RLS), pero igual recibe el siguiente número
  assert.equal((await q("select count(*)::int n from ventas")).n, 2); // (aún como dueña)
  assert.deepEqual(await vender(vend, t), { serie: "B001", correlativo: 3 });
  assert.equal((await q("select count(*)::int n from ventas")).n, 1); // como vendedor ve solo la suya
  // La app no puede elegir serie ni número
  assert.deepEqual(await vender(vend, t, { serie: "X999", correlativo: 77 }), { serie: "B001", correlativo: 4 });
  // Cada bodega numera desde 1
  assert.deepEqual(await vender(otro, t2), { serie: "B001", correlativo: 1 });
  console.log("OK: numeración de boletas correcta");
} finally {
  await c.query("rollback");
  await c.end();
}
