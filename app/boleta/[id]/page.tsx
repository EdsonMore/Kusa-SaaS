import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { METODOS, numeroBoleta, type Metodo } from "@/lib/reportes";
import { AccionesBoleta } from "./acciones-boleta";

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const instant = false;
export default async function Boleta({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  // RLS: el vendedor solo ve sus ventas; el dueño, todas las de su bodega
  const [venta, items] = await comoUsuario(session.user.id, async (tx) => [
    (
      await tx.$queryRaw<
        {
          serie: string;
          correlativo: number;
          fecha: string;
          hora: string;
          metodo: Metodo;
          total: number;
          igv: number;
          cliente_nombre: string | null;
          cliente_ruc: string | null;
          recibido: number | null;
          vuelto: number | null;
          cajero: string;
          bodega: string;
          ruc: string | null;
          direccion: string | null;
        }[]
      >`
        select v.serie, v.correlativo, v.metodo_pago::text metodo, v.total::float8 total,
          v.igv::float8 igv, v.cliente_nombre, v.cliente_ruc,
          v.monto_recibido::float8 recibido, v.vuelto::float8 vuelto,
          to_char(v.created_at at time zone 'America/Lima', 'DD/MM/YYYY') fecha,
          to_char(v.created_at at time zone 'America/Lima', 'HH24:MI') hora,
          p.nombre cajero, t.nombre bodega, t.ruc, t.direccion
        from ventas v join profiles p on p.id = v.vendedor_id join tenants t on t.id = v.tenant_id
        where v.id = ${id}::uuid`
    )[0],
    // ponytail: muestra el nombre actual del producto; guardar una copia en venta_items al integrar SUNAT
    await tx.$queryRaw<{ cantidad: number; nombre: string; precio: number }[]>`
      select i.cantidad, p.nombre, i.precio_unitario::float8 precio
      from venta_items i join productos p on p.id = i.producto_id
      where i.venta_id = ${id}::uuid order by p.nombre`,
  ] as const);
  if (!venta) notFound();
  const factura = venta.cliente_ruc?.length === 11;

  return (
    <main className="min-h-dvh bg-slate-100 p-4 text-black print:bg-white print:p-0">
      {/* Papel de impresora térmica de 80 mm */}
      <style>{`@media print { @page { size: 80mm auto; margin: 3mm; } }`}</style>
      <div className="mx-auto flex max-w-sm flex-col gap-4 print:max-w-none">
        <AccionesBoleta />

        <article className="bg-white p-5 font-mono text-base leading-snug shadow print:p-0 print:text-[11px] print:shadow-none">
          <header className="text-center">
            <p className="text-xl font-black uppercase print:text-sm">{venta.bodega}</p>
            <p>RUC: {venta.ruc || "—"}</p>
            {venta.direccion && <p>{venta.direccion}</p>}
            <Separador />
            <p className="font-bold">{factura ? "FACTURA ELECTRÓNICA" : "BOLETA DE VENTA ELECTRÓNICA"}</p>
            <p className="text-lg font-black print:text-sm">{numeroBoleta(venta)}</p>
          </header>
          <Separador />
          <Fila izq="Fecha" der={venta.fecha} />
          <Fila izq="Hora" der={venta.hora} />
          <Fila izq="Cajero" der={venta.cajero} />
          <Fila izq="Pago" der={METODOS[venta.metodo]} />
          <Separador />
          <p>
            {factura ? "Razón social" : "Cliente"}: {venta.cliente_nombre || "Varios"}
          </p>
          {venta.cliente_ruc && (
            <p>
              {factura ? "RUC" : "DNI"}: {venta.cliente_ruc}
            </p>
          )}
          <Separador />
          <div className="flex justify-between gap-2 font-bold">
            <span>DESCRIPCIÓN</span>
            <span>TOTAL</span>
          </div>
          {items.map((i) => (
            <div key={i.nombre} className="mt-1 break-inside-avoid">
              <p>{i.nombre}</p>
              <Fila izq={`${i.cantidad} x ${soles(i.precio)}`} der={soles(i.cantidad * i.precio)} sangria />
            </div>
          ))}
          <Separador />
          {/* Los precios ya incluyen IGV: aquí solo se desglosa */}
          <Fila izq="Subtotal" der={soles(venta.total - venta.igv)} />
          <Fila izq="IGV (18%)" der={soles(venta.igv)} />
          <div className="flex justify-between text-xl font-black print:text-sm">
            <span>TOTAL</span>
            <span>{soles(venta.total)}</span>
          </div>
          {venta.metodo === "efectivo" && venta.recibido !== null && (
            <>
              <Fila izq="Efectivo recibido" der={soles(venta.recibido)} />
              <Fila izq="Vuelto" der={soles(venta.vuelto ?? 0)} />
            </>
          )}
          <Separador />
          <p className="text-center font-bold">¡Gracias por su compra!</p>
          <p className="text-center">Vuelva pronto</p>
          <p className="mt-2 text-center text-xs print:text-[9px]">Representación impresa. Aún no enviada a SUNAT.</p>
        </article>
      </div>
    </main>
  );
}

function Fila({ izq, der, sangria }: { izq: string; der: string; sangria?: boolean }) {
  return (
    <div className="flex justify-between gap-2">
      <span className={sangria ? "pl-3" : ""}>{izq}</span>
      <span className="whitespace-nowrap tabular-nums">{der}</span>
    </div>
  );
}

function Separador() {
  return <hr className="my-2 border-t-2 border-dashed border-black" />;
}
