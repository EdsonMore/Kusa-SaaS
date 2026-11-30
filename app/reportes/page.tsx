import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, ReceiptText } from "lucide-react";
import { auth } from "@/auth";
import { AppShell } from "@/components/app-shell";
import { buscarVentas } from "@/lib/reportes-db";
import { METODOS, PERIODOS, numeroBoleta, type Metodo } from "@/lib/reportes";

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const dma = (d: string) => d.split("-").reverse().join("/");

export const instant = false;
export default async function Reportes({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.rol !== "dueño") redirect("/caja");

  const params = await searchParams;
  const r = await buscarVentas(session.user.id, session.user.tenantId, params);
  const filtros = { periodo: r.periodo, desde: r.desde, hasta: r.hasta, metodo: r.metodo ?? undefined };
  // Arma la URL con los filtros actuales más los cambios (desde/hasta solo cuentan en "rango")
  const url = (base: string, cambios: Partial<typeof filtros>) => {
    const f = { ...filtros, ...cambios };
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(f))
      if (v && (f.periodo === "rango" || (k !== "desde" && k !== "hasta"))) q.set(k, v);
    return `${base}?${q}`;
  };

  const total = r.ventas.reduce((s, v) => s + v.total, 0);
  const porMetodo = (m: Metodo) => r.ventas.filter((v) => v.metodo === m).reduce((s, v) => s + v.total, 0);
  const chip = (activo: boolean) =>
    `flex h-11 items-center rounded-xl px-4 font-semibold transition-colors ${
      activo ? "bg-slate-900 text-white" : "border border-slate-300 bg-white hover:bg-slate-50"
    }`;

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-5">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black">Reportes</h1>
              <p className="text-slate-500">
                {r.desde === r.hasta ? dma(r.desde) : `${dma(r.desde)} al ${dma(r.hasta)}`}
                {r.metodo && ` · solo ${METODOS[r.metodo]}`}
              </p>
            </div>
            <a
              href={url("/reportes/csv", {})}
              download
              className="flex h-12 items-center gap-2 rounded-xl bg-emerald-700 px-4 font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800"
            >
              <Download className="h-5 w-5" aria-hidden /> Exportar a CSV
            </a>
          </header>

          <section aria-label="Filtros" className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-slate-500">Periodo</span>
              <nav className="flex flex-wrap gap-2">
                {(Object.keys(PERIODOS) as (keyof typeof PERIODOS)[]).map((p) => (
                  <Link key={p} href={url("/reportes", { periodo: p })} aria-current={r.periodo === p ? "page" : undefined} className={chip(r.periodo === p)}>
                    {PERIODOS[p]}
                  </Link>
                ))}
              </nav>
              {r.periodo === "rango" && (
                <form action="/reportes" className="flex flex-wrap items-end gap-3 pt-1">
                  <input type="hidden" name="periodo" value="rango" />
                  {r.metodo && <input type="hidden" name="metodo" value={r.metodo} />}
                  <label className="flex flex-col gap-1 text-sm font-semibold">
                    Desde
                    <input type="date" name="desde" defaultValue={r.desde} className="h-11 rounded-xl border border-slate-300 px-3 text-base font-normal" />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-semibold">
                    Hasta
                    <input type="date" name="hasta" defaultValue={r.hasta} className="h-11 rounded-xl border border-slate-300 px-3 text-base font-normal" />
                  </label>
                  <button className="h-11 rounded-xl bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700">Aplicar</button>
                </form>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-slate-500">Método de pago</span>
              <nav className="flex flex-wrap gap-2">
                <Link href={url("/reportes", { metodo: undefined })} className={chip(!r.metodo)}>
                  Todos
                </Link>
                {(Object.keys(METODOS) as Metodo[]).map((m) => (
                  <Link key={m} href={url("/reportes", { metodo: m })} aria-current={r.metodo === m ? "page" : undefined} className={chip(r.metodo === m)}>
                    {METODOS[m]}
                  </Link>
                ))}
              </nav>
            </div>
          </section>

          <section aria-label="Resumen" className="grid gap-3 sm:grid-cols-3">
            {[
              ["Total vendido", soles(total)],
              ["N.º de ventas", String(r.ventas.length)],
              ["Ticket promedio", soles(r.ventas.length ? total / r.ventas.length : 0)],
            ].map(([t, v]) => (
              <div key={t} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="font-semibold text-slate-500">{t}</p>
                <p className="mt-1 text-3xl font-black tabular-nums">{v}</p>
              </div>
            ))}
            {!r.metodo && (
              <dl className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-3 sm:grid-cols-4">
                {(Object.keys(METODOS) as Metodo[]).map((m) => (
                  <div key={m} className="flex items-baseline justify-between gap-2 sm:flex-col sm:items-start">
                    <dt className="text-sm font-semibold text-slate-500">{METODOS[m]}</dt>
                    <dd className="text-xl font-bold tabular-nums">{soles(porMetodo(m))}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {r.ventas.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center text-slate-500">
                <ReceiptText className="h-12 w-12 text-slate-300" aria-hidden />
                <p className="text-lg">No hay ventas con estos filtros</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[52rem] text-left">
                  <thead className="border-b border-slate-200 bg-slate-50 text-sm text-slate-500">
                    <tr>
                      {["Fecha / hora", "Boleta", "Vendedor", "Método", "Total", "Recibido", "Vuelto"].map((h, i) => (
                        <th key={h} scope="col" className={`px-4 py-3 font-semibold ${i >= 4 ? "text-right" : ""}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {r.ventas.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">{v.fecha}</td>
                        <td className="px-4 py-3">
                          <Link href={`/boleta/${v.id}`} target="_blank" className="font-mono text-sm text-indigo-700 hover:underline">
                            {numeroBoleta(v)}
                          </Link>
                        </td>
                        <td className="max-w-[14rem] truncate px-4 py-3">{v.vendedor}</td>
                        <td className="px-4 py-3">{METODOS[v.metodo]}</td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums">{soles(v.total)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{v.recibido === null ? "—" : soles(v.recibido)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{v.vuelto === null ? "—" : soles(v.vuelto)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
