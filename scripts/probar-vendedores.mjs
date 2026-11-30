// Prueba crear_vendedor con el rol real de la app (kusa_app + RLS), en una transacción que se deshace.
// Uso: node scripts/probar-vendedores.mjs
import "dotenv/config";
import assert from "node:assert/strict";
import pg from "pg";

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const q = async (sql, p) => (await c.query(sql, p)).rows[0];
const como = (u) => c.query("select set_config('app.user_id', $1, true)", [u]);
try {
  await c.query("begin");
  const { t } = await q("insert into tenants (id, nombre) values (gen_random_uuid(), 'A') returning id t");
  const { t2 } = await q("insert into tenants (id, nombre) values (gen_random_uuid(), 'B') returning id t2");
  const { d } = await q("insert into profiles (id, tenant_id, nombre, email, password_hash, rol) values (gen_random_uuid(), $1, 'D', 'd@x.test', 'x', 'dueño') returning id d", [t]);
  await q("insert into profiles (id, tenant_id, nombre, email, password_hash, rol) values (gen_random_uuid(), $1, 'O', 'otro@x.test', 'x', 'dueño')", [t2]);
  await c.query("set local role kusa_app");

  await como(d);
  const { v } = await q("select crear_vendedor('  Ana Ruiz ', 'Nuevo@X.test', 'hash') v");
  const nuevo = await q("select tenant_id, rol::text, nombre, email from profiles where id = $1", [v]);
  assert.deepEqual(nuevo, { tenant_id: t, rol: "vendedor", nombre: "Ana Ruiz", email: "nuevo@x.test" }); // bodega del dueño, rol vendedor
  assert.equal((await q("select crear_vendedor('A', 'nuevo@x.test', 'h') v")).v, null); // email repetido
  assert.equal((await q("select crear_vendedor('O', 'otro@x.test', 'h') v")).v, null); // email de otra bodega
  assert.equal((await q("select count(*)::int n from profiles")).n, 2); // RLS: solo ve su bodega

  await como(v);
  await c.query("savepoint s");
  await assert.rejects(q("select crear_vendedor('Z', 'z@x.test', 'h')"), /Solo el dueño/); // un vendedor no puede
  await c.query("rollback to s");
  await assert.rejects(q("insert into profiles (id, tenant_id, email, password_hash) values (gen_random_uuid(), $1, 'y@x.test', 'h')", [t]));
  console.log("OK: crear_vendedor seguro");
} finally {
  await c.query("rollback");
  await c.end();
}
