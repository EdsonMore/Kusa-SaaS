import "server-only";
import { createHash } from "node:crypto";
import { QRCodeDecoderErrorCorrectionLevel, QRCodeEncoder } from "@zxing/library";
import { prisma } from "@/lib/db";
import { METODOS, numeroBoleta, textoQrSunat, type Metodo } from "@/lib/reportes";
import { AccionesBoleta } from "./acciones-boleta";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const soles = (n: number) => `S/ ${n.toFixed(2)}`;

type DatosBoleta = {
  id: string;
  serie: string;
  correlativo: number;
  metodo: Metodo;
  total: number;
  igv: number;
  cliente_nombre: string | null;
  cliente_ruc: string | null;
  recibido: number | null;
  vuelto: number | null;
  fecha: string;
  fecha_iso: string;
  hora: string;
  cajero: string;
  bodega: string;
  ruc: string | null;
  direccion: string | null;
  items: { cantidad: number; nombre: string; precio: number }[];
};

/** Lee la boleta por su token público (función SECURITY DEFINER de la BD: no necesita sesión). */
export async function cargarBoleta(token: string) {
  const [fila] = await prisma.$queryRaw<{ b: DatosBoleta | null }[]>`select boleta_publica(${token}::uuid) b`;
  return fila?.b ?? null;
}

/** Página completa de la boleta: botones en pantalla + ticket de 80 mm que es lo único que se imprime. */
export function PaginaBoleta({ venta, token, cerrar }: { venta: DatosBoleta; token: string; cerrar?: boolean }) {
  const factura = venta.cliente_ruc?.length === 11;
  // ponytail: "valor resumen" = hash del id de la venta, solo visual; usar el DigestValue del XML firmado al integrar SUNAT
  const qr = textoQrSunat({
    ...venta,
    fechaIso: venta.fecha_iso,
    clienteDoc: venta.cliente_ruc,
    resumen: createHash("sha256").update(venta.id).digest("base64").slice(0, 28),
  });

  return (
    <main className="min-h-dvh bg-slate-100 p-4 text-black print:min-h-0 print:bg-white print:p-0">
      {/* Papel térmico de 80 mm: el ticket mide 74 mm + 3 mm de margen por lado. Sin `size`: "80mm auto"
          es CSS inválido y el navegador ignoraba toda la regla; el ancho del rollo lo pone el driver. */}
      <style>{`@media print { @page { margin: 3mm; } }`}</style>
      <div className="mx-auto flex max-w-sm flex-col gap-4 print:w-[74mm] print:max-w-none">
        <AccionesBoleta enlace={`/boleta/publica/${token}`} cerrar={cerrar} />

        <article className="bg-white p-5 font-mono text-base leading-snug shadow print:p-0 print:text-[11px] print:shadow-none">
          <header className="text-center">
            <p className="text-xl font-black uppercase print:text-sm">{venta.bodega}</p>
            <p>RUC: {venta.ruc || "—"}</p>
            {venta.direccion && <p>{venta.direccion}</p>}
            <Separador />
            <p className="font-bold">{factura ? "FACTURA ELECTRÓNICA" : "BOLETA ELECTRÓNICA"}</p>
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
          <table className="w-full border-collapse text-sm print:text-[10px]">
            <thead>
              <tr className="border-b border-dashed border-black text-left">
                <th className="pr-1 font-bold">Cant.</th>
                <th className="pr-1 font-bold">Descripción</th>
                <th className="pr-1 text-right font-bold">P.Unit</th>
                <th className="text-right font-bold">Total</th>
              </tr>
            </thead>
            <tbody>
              {venta.items.map((i) => (
                <tr key={i.nombre} className="break-inside-avoid align-top">
                  <td className="pr-1 tabular-nums">{i.cantidad}</td>
                  <td className="break-words pr-1">{i.nombre}</td>
                  <td className="whitespace-nowrap pr-1 text-right tabular-nums">{i.precio.toFixed(2)}</td>
                  <td className="whitespace-nowrap text-right tabular-nums">{(i.cantidad * i.precio).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
          <Qr texto={qr} />
          <p className="text-center font-bold">¡Gracias por su compra!</p>
          <p className="text-center">Vuelva pronto</p>
          <p className="mt-2 text-center text-xs print:text-[9px]">Representación impresa. Aún no enviada a SUNAT.</p>
        </article>
      </div>
    </main>
  );
}

/**
 * QR como SVG generado en el servidor: sale nítido en la térmica y no carga JS.
 * Impreso mide 32 mm: con ~41 módulos (QR versión 4 + margen) cada módulo ≈ 0,8 mm ≈ 6 puntos a 203 dpi.
 */
function Qr({ texto }: { texto: string }) {
  const m = QRCodeEncoder.encode(texto, QRCodeDecoderErrorCorrectionLevel.M).getMatrix();
  const n = m.getWidth();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m.get(x, y) === 1) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return (
    <svg
      viewBox={`0 0 ${n + 8} ${n + 8}`}
      role="img"
      aria-label="Código QR del comprobante"
      className="mx-auto mb-2 h-36 w-36 break-inside-avoid print:h-[32mm] print:w-[32mm]"
      shapeRendering="crispEdges"
    >
      <rect width="100%" height="100%" fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}

function Fila({ izq, der }: { izq: string; der: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span>{izq}</span>
      <span className="whitespace-nowrap tabular-nums">{der}</span>
    </div>
  );
}

function Separador() {
  return <hr className="my-2 border-t-2 border-dashed border-black" />;
}
