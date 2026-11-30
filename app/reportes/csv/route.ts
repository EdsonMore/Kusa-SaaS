import { auth } from "@/auth";
import { buscarVentas } from "@/lib/reportes-db";
import { METODOS, filaCsv, numeroBoleta } from "@/lib/reportes";

// GET /reportes/csv?periodo=&desde=&hasta=&metodo=  (mismos filtros que /reportes)
export async function GET(req: Request) {
  const session = await auth();
  if (session?.user.rol !== "dueño") return new Response("No autorizado", { status: 403 });

  const params = Object.fromEntries(new URL(req.url).searchParams);
  const r = await buscarVentas(session.user.id, session.user.tenantId, params);
  const lineas = [
    filaCsv(["Fecha/Hora", "Boleta", "Vendedor", "Método de pago", "Total", "Monto recibido", "Vuelto"]),
    ...r.ventas.map((v) =>
      filaCsv([v.fecha, numeroBoleta(v), v.vendedor, METODOS[v.metodo], v.total.toFixed(2), v.recibido?.toFixed(2) ?? null, v.vuelto?.toFixed(2) ?? null]),
    ),
  ];
  // BOM para que Excel lea bien las tildes y la ñ
  return new Response("﻿" + lineas.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ventas_${r.desde}_${r.hasta}.csv"`,
    },
  });
}
