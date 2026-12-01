// Funciones puras de reportes y boletas (sin BD: se prueban con scripts/probar-reportes.mjs).

export const METODOS = { efectivo: "Efectivo", yape: "Yape", plin: "Plin", tarjeta: "Tarjeta" } as const;
export type Metodo = keyof typeof METODOS;
export const esMetodo = (m: unknown): m is Metodo => typeof m === "string" && m in METODOS;

export const PERIODOS = { hoy: "Hoy", ayer: "Ayer", semana: "Esta semana", mes: "Este mes", rango: "Rango personalizado" } as const;
export type Periodo = keyof typeof PERIODOS;

/** B001-00000012 */
export const numeroBoleta = (v: { serie: string; correlativo: number }) =>
  `${v.serie}-${String(v.correlativo).padStart(8, "0")}`;

/**
 * Texto del QR de la representación impresa (formato SUNAT, separado por "|"):
 * RUC | tipo (01 factura, 03 boleta) | serie | número | IGV | total | fecha | tipo doc cliente (6 RUC, 1 DNI, - ninguno) | n.º doc | resumen
 */
export function textoQrSunat(v: {
  ruc: string | null; serie: string; correlativo: number; igv: number; total: number;
  fechaIso: string; clienteDoc: string | null; resumen: string;
}) {
  const doc = v.clienteDoc ?? "";
  const tipoDoc = doc.length === 11 ? "6" : doc.length === 8 ? "1" : "-";
  return [
    v.ruc ?? "", doc.length === 11 ? "01" : "03", v.serie, String(v.correlativo).padStart(8, "0"),
    v.igv.toFixed(2), v.total.toFixed(2), v.fechaIso, tipoDoc, doc || "-", v.resumen,
  ].join("|") + "|";
}

/** Fecha de hoy en Perú, YYYY-MM-DD */
export const hoyLima = (ahora = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(ahora);

const sumarDias = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const esFecha = (d: unknown): d is string =>
  typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && sumarDias(d, 0) === d; // descarta 2026-02-31

/** Días (inclusive, hora de Perú) que cubre cada filtro. La semana empieza el lunes. */
export function calcularRango(periodo: unknown, desde?: unknown, hasta?: unknown, hoy = hoyLima()) {
  const p: Periodo = typeof periodo === "string" && periodo in PERIODOS ? (periodo as Periodo) : "hoy";
  if (p === "ayer") return { periodo: p, desde: sumarDias(hoy, -1), hasta: sumarDias(hoy, -1) };
  if (p === "semana") {
    const dow = new Date(`${hoy}T00:00:00Z`).getUTCDay(); // 0 = domingo
    return { periodo: p, desde: sumarDias(hoy, -((dow + 6) % 7)), hasta: hoy };
  }
  if (p === "mes") return { periodo: p, desde: `${hoy.slice(0, 8)}01`, hasta: hoy };
  if (p === "rango") {
    const a = esFecha(desde) ? desde : hoy;
    const b = esFecha(hasta) ? hasta : a;
    return a <= b ? { periodo: p, desde: a, hasta: b } : { periodo: p, desde: b, hasta: a };
  }
  return { periodo: p, desde: hoy, hasta: hoy };
}

/** Una fila CSV: comillas siempre, y fórmulas neutralizadas para que Excel no las ejecute. */
export const filaCsv = (valores: (string | number | null)[]) =>
  valores
    .map((v) => {
      let s = v === null ? "" : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    })
    .join(",");
