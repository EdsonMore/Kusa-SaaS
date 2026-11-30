// Prueba que solo el dueño edita los datos de SU bodega (kusa_app + RLS), en una transacción que se deshace.
// Uso: node scripts/probar-configuracion.mjs
import "dotenv/config";
import assert from "node:assert/strict";
import pg from "pg";

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const q = async (sql, p) => (await c.query(sql, p)).rows[0];
const como = (u) => c.query("select set_config('app.user_id', $1, true)", [u]);
const perfil = (t, email, rol) =>
  q("insert into profiles (id, tenant_id, nombre, email, password_hash, rol) values (gen_random_uuid(), $1, 'X', $2, 'x', $3) returning id", [t, email, rol]);
try {
  await c.query("begin");
  const { id: t } = await q("insert into tenants (id, nombre) values (gen_random_uuid(), 'A') returning id");
  const { id: t2 } = await q("insert into tenants (id, nombre) values (gen_random_uuid(), 'B') returning id");
  const { id: d } = await perfil(t, "d@x.test", "dueño");
  const { id: v } = await perfil(t, "v@x.test", "vendedor");
  await c.query("set local role kusa_app");

  await como(d);
  const r = await c.query("update tenants set nombre = 'Bodega Rosita', ruc = '20123456789', direccion = 'Av. Perú 1' where id = $1", [t]);
  assert.equal(r.rowCount, 1);
  assert.equal((await c.query("update tenants set nombre = 'hack' where id = $1", [t2])).rowCount, 0); // otra bodega: invisible

  await c.query("savepoint s");
  await assert.rejects(c.query("update tenants set created_at = now() where id = $1", [t]), { code: "42501" }); // permiso denegado: solo nombre/ruc/direccion
  await c.query("rollback to s");

  await como(v);
  assert.equal((await c.query("update tenants set nombre = 'hack' where id = $1", [t])).rowCount, 0); // el vendedor no edita
  assert.deepEqual(await q("select nombre, ruc, direccion from tenants where id = $1", [t]), {
    nombre: "Bodega Rosita",
    ruc: "20123456789",
    direccion: "Av. Perú 1",
  });
  console.log("OK: solo el dueño edita su bodega");
} finally {
  await c.query("rollback");
  await c.end();
}
