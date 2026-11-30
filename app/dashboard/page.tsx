import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { AppShell } from "@/components/app-shell";
import { Grafico } from "./grafico";

const soles = (n: number) => `S/ ${n.toFixed(2)}`;

export const instant = false;
export default async function Dashboard() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.rol !== "dueño") redirect("/caja");
  const { id, tenantId } = session.user;

  // Días en hora de Perú. RLS ya limita a la bodega; el where lo deja explícito.
  const [dias, top, porAgotarse, ranking] = await comoUsuario(id, async (tx) => [
      await tx.$queryRaw<{ dia: string; total: number; ventas: number }[]>`
        with hoy as (select (now() at time zone 'America/Lima')::date d)
        select to_char(g.d, 'YYYY-MM-DD') dia, coalesce(sum(v.total), 0)::float8 total, count(v.id)::int ventas
        from hoy, generate_series((hoy.d - 6)::timestamp, hoy.d::timestamp, interval '1 day') g(d)
        left join ventas v on v.tenant_id = ${tenantId}::uuid
          and (v.created_at at time zone 'America/Lima')::date = g.d::date
        group by g.d order by g.d`,
      await tx.$queryRaw<{ nombre: string; cantidad: number }[]>`
        select p.nombre, sum(i.cantidad)::int cantidad
        from venta_items i
        join ventas v on v.id = i.venta_id
        join productos p on p.id = i.producto_id
        where v.tenant_id = ${tenantId}::uuid
          and v.created_at >= ((now() at time zone 'America/Lima')::date - 6)::timestamp at time zone 'America/Lima'
        group by p.id, p.nombre order by cantidad desc limit 5`,
      await tx.producto.count({ where: { tenantId, activo: true, stock: { lt: 5 } } }), // incluye agotados
      await tx.$queryRaw<{ id: string; nombre: string; total: number; ventas: number }[]>`
        select p.id, p.nombre, sum(v.total)::float8 total, count(*)::int ventas
        from ventas v join profiles p on p.id = v.vendedor_id
        where v.tenant_id = ${tenantId}::uuid
          and v.created_at >= (now() at time zone 'America/Lima')::date::timestamp at time zone 'America/Lima'
        group by p.id, p.nombre order by total desc limit 3`,
    ] as const);

  const hoy = dias[dias.length - 1];
  const tarjetas = [
    { titulo: "Ventas de hoy", valor: soles(hoy.total) },
    { titulo: "Ticket promedio", valor: soles(hoy.ventas ? hoy.total / hoy.ventas : 0) },
    { titulo: "N.º de ventas", valor: String(hoy.ventas) },
  ];
  const semana = dias.map((d) => ({
    dia: new Date(`${d.dia}T12:00:00`).toLocaleDateString("es-PE", { weekday: "short", day: "numeric" }),
    total: d.total,
  }));

  return (
    <AppShell>
     <div className="h-full overflow-y-auto p-4 sm:p-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black">Dashboard</h1>
            <p className="text-xl text-slate-500">Resumen de tu bodega</p>
          </div>
          <Link
            href="/caja"
            className="flex h-14 items-center rounded-xl bg-slate-900 px-5 text-lg font-semibold text-white shadow-sm transition-colors hover:bg-slate-800"
          >
            ← Volver a la Caja
          </Link>
        </header>

        <Link
          href="/dashboard/cierre"
          className="flex h-24 items-center justify-center rounded-2xl bg-amber-500 text-3xl font-black text-slate-900 shadow-sm active:bg-amber-600"
        >
          🔒 Cierre de Caja de Hoy
        </Link>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumen de hoy">
          {tarjetas.map((t) => (
            <div key={t.titulo} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-lg font-semibold text-slate-500">{t.titulo}</p>
              <p className="mt-2 text-4xl font-black tabular-nums">{t.valor}</p>
            </div>
          ))}
          <Link
            href="/inventario"
            className={`rounded-2xl border p-6 shadow-sm transition-shadow hover:shadow-md ${
              porAgotarse ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white"
            }`}
          >
            <p className={`text-lg font-semibold ${porAgotarse ? "text-amber-800" : "text-slate-500"}`}>Productos por agotarse</p>
            <p className="mt-2 text-4xl font-black tabular-nums">{porAgotarse}</p>
            <p className={`mt-1 text-sm font-semibold ${porAgotarse ? "text-amber-800" : "text-slate-500"}`}>
              {porAgotarse ? "Ver inventario →" : "Todo con stock"}
            </p>
          </Link>
        </section>

        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-2xl font-bold">Ventas de los últimos 7 días</h2>
            <Grafico datos={semana} />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-2xl font-bold">Top 5 de la semana</h2>
            {top.length === 0 ? (
              <p className="text-xl text-slate-500">Aún no hay ventas esta semana</p>
            ) : (
              <ol className="flex flex-col divide-y divide-slate-100">
                {top.map((p, i) => (
                  <li key={p.nombre} className="flex items-center gap-4 py-3 text-xl">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-black text-indigo-700">
                      {i + 1}
                    </span>
                    <span className="flex-1 font-semibold">{p.nombre}</span>
                    <span className="font-black tabular-nums">{p.cantidad} und.</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-2xl font-bold">Ranking de Vendedores</h2>
            <Link href="/vendedores" className="font-semibold text-indigo-700 hover:underline">
              Ver vendedores →
            </Link>
          </div>
          {ranking.length === 0 ? (
            <p className="text-xl text-slate-500">Aún no hay ventas hoy</p>
          ) : (
            <ol className="grid gap-3 sm:grid-cols-3">
              {ranking.map((r, i) => (
                <li
                  key={r.id}
                  className={`flex items-center gap-4 rounded-xl p-4 ${i === 0 ? "bg-indigo-600 text-white" : "bg-slate-50"}`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-black ${
                      i === 0 ? "bg-white text-indigo-700" : "bg-indigo-100 text-indigo-700"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-bold">{r.nombre}</span>
                    <span className={`block text-sm ${i === 0 ? "text-indigo-100" : "text-slate-500"}`}>
                      {r.ventas} {r.ventas === 1 ? "venta" : "ventas"} hoy
                    </span>
                  </span>
                  <span className="text-xl font-black tabular-nums">{soles(r.total)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
     </div>
    </AppShell>
  );
}
