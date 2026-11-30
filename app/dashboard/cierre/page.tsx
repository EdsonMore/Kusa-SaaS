import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { BotonImprimir } from "./imprimir";

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const METODOS = [
  ["efectivo", "Efectivo"],
  ["yape", "Yape"],
  ["plin", "Plin"],
  ["tarjeta", "Tarjeta"],
] as const;
const hora = (d: Date) => d.toLocaleTimeString("es-PE", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit" });

export const instant = false;
export default async function Cierre() {
  const session = await auth();
  if (!session) redirect("/login");
  const { id, tenantId, rol } = session.user;
  const esDueno = rol === "dueño";
  // Dueño: toda la bodega. Vendedor: solo su turno (la RLS ya le limita a sus ventas de hoy; esto lo deja explícito)
  const soloYo = esDueno ? null : id;

  const [bodega, yo, filas, porVendedor] = await comoUsuario(id, async (tx) => [
    await tx.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { nombre: true } }),
    await tx.profile.findUniqueOrThrow({ where: { id }, select: { nombre: true } }),
    // primera en milisegundos: un número no depende de zonas horarias al cruzar el adaptador
    await tx.$queryRaw<{ metodo: string; total: number; ventas: number; primera: number }[]>`
      select metodo_pago::text metodo, sum(total)::float8 total, count(*)::int ventas,
        (extract(epoch from min(created_at)) * 1000)::float8 primera
      from ventas
      where tenant_id = ${tenantId}::uuid
        and (${soloYo}::uuid is null or vendedor_id = ${soloYo}::uuid)
        and created_at >= (now() at time zone 'America/Lima')::date::timestamp at time zone 'America/Lima'
      group by metodo_pago`,
    await tx.$queryRaw<{ id: string; nombre: string; total: number; ventas: number }[]>`
      select p.id, p.nombre, sum(v.total)::float8 total, count(*)::int ventas
      from ventas v join profiles p on p.id = v.vendedor_id
      where v.tenant_id = ${tenantId}::uuid
        and (${soloYo}::uuid is null or v.vendedor_id = ${soloYo}::uuid)
        and v.created_at >= (now() at time zone 'America/Lima')::date::timestamp at time zone 'America/Lima'
      group by p.id, p.nombre order by total desc`,
  ] as const);

  const ahora = new Date();
  const total = filas.reduce((s, f) => s + f.total, 0);
  const ventas = filas.reduce((s, f) => s + f.ventas, 0);
  const apertura = filas.length ? new Date(Math.min(...filas.map((f) => +f.primera))) : null;
  const porMetodo = (m: string) => filas.find((f) => f.metodo === m)?.total ?? 0;

  return (
    <main className="min-h-dvh bg-slate-100 p-4 text-black print:bg-white print:p-0">
      {/* Tamaño de papel de impresora térmica de 80 mm */}
      <style>{`@media print { @page { size: 80mm auto; margin: 4mm; } }`}</style>
      <div className="mx-auto flex max-w-sm flex-col gap-4 print:max-w-none">
        <div className="flex gap-3 print:hidden">
          <Link
            href={esDueno ? "/dashboard" : "/caja"}
            className="flex h-16 flex-1 items-center justify-center rounded-2xl bg-slate-900 text-xl font-bold text-white active:bg-slate-700"
          >
            ← Volver
          </Link>
          <BotonImprimir />
        </div>

        <article className="bg-white p-5 font-mono text-lg leading-snug shadow print:p-0 print:text-xs print:shadow-none">
          <header className="text-center">
            <p className="text-2xl font-black print:text-base">{bodega.nombre}</p>
            <p className="font-bold">{esDueno ? "CIERRE DE CAJA" : "CIERRE DE TURNO"}</p>
            <p>{ahora.toLocaleDateString("es-PE", { timeZone: "America/Lima", dateStyle: "full" })}</p>
            {!esDueno && <p>Cajero: {yo.nombre}</p>}
          </header>
          <Separador />
          <Fila izq="Apertura" der={apertura ? hora(apertura) : "—"} />
          <Fila izq="Cierre" der={hora(ahora)} />
          <Separador />
          {METODOS.map(([m, nombre]) => (
            <Fila key={m} izq={nombre} der={soles(porMetodo(m))} />
          ))}
          <Separador />
          {esDueno && (
            <>
              <p className="font-bold">POR VENDEDOR</p>
              {porVendedor.length === 0 && <p>Sin ventas</p>}
              {porVendedor.map((v) => (
                <div key={v.id} className="mb-1 break-inside-avoid">
                  <p className="truncate">{v.nombre}</p>
                  <div className="pl-3">
                    <Fila izq={`${v.ventas} ${v.ventas === 1 ? "venta" : "ventas"}`} der={soles(v.total)} />
                  </div>
                </div>
              ))}
              <Separador />
            </>
          )}
          <Fila izq="N.º de ventas" der={String(ventas)} />
          <Fila izq="Ticket promedio" der={soles(ventas ? total / ventas : 0)} />
          <Separador />
          <div className="flex justify-between text-2xl font-black print:text-base">
            <span>TOTAL</span>
            <span>{soles(total)}</span>
          </div>
          <Separador />
          <p className="text-center">Apertura = primera venta {esDueno ? "del día" : "del turno"}</p>
        </article>
      </div>
    </main>
  );
}

function Fila({ izq, der }: { izq: string; der: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span>{izq}</span>
      <span className="tabular-nums">{der}</span>
    </div>
  );
}

function Separador() {
  return <hr className="my-2 border-t-2 border-dashed border-black" />;
}
