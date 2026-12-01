import "server-only";
import { comoUsuario } from "./db";
import { calcularRango, esMetodo, type Metodo } from "./reportes";

export type FilaVenta = {
  id: string;
  fecha: string; // ya formateada en hora de Perú
  vendedor: string;
  metodo: Metodo;
  total: number;
  recibido: number | null;
  vuelto: number | null;
  serie: string;
  correlativo: number;
};

/** Lee los filtros de la URL (?periodo=&desde=&hasta=&metodo=) y trae las ventas que cumplen. */
export async function buscarVentas(userId: string, tenantId: string, params: Record<string, string | undefined>) {
  const rango = calcularRango(params.periodo, params.desde, params.hasta);
  const metodo = esMetodo(params.metodo) ? params.metodo : null;

  // ponytail: sin paginación; un mes de bodega son cientos/pocos miles de filas. Paginar si pasa de ~5000.
  const ventas = await comoUsuario(userId, (tx) =>
    tx.$queryRaw<FilaVenta[]>`
      select v.id, to_char(v.created_at at time zone 'America/Lima', 'DD/MM/YYYY HH24:MI') fecha,
        p.nombre vendedor, v.metodo_pago::text metodo, v.total::float8 total,
        v.monto_recibido::float8 recibido, v.vuelto::float8 vuelto, v.serie, v.correlativo
      from ventas v join profiles p on p.id = v.vendedor_id
      where v.tenant_id = ${tenantId}::uuid
        and v.created_at >= ${rango.desde}::date::timestamp at time zone 'America/Lima'
        and v.created_at < (${rango.hasta}::date + 1)::timestamp at time zone 'America/Lima'
        and (${metodo}::text is null or v.metodo_pago::text = ${metodo})
      order by v.created_at desc, v.correlativo desc`,
  );
  return { ...rango, metodo, ventas };
}
