"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { numeroBoleta } from "@/lib/reportes";

const METODOS = ["efectivo", "yape", "plin", "tarjeta"] as const;
type Metodo = (typeof METODOS)[number];
type Resultado =
  | { ok: true; id: string; boleta: string; total: number; vuelto: number }
  | { ok: false; error: string };

class ErrorVenta extends Error {}

/** Guarda la venta. Total, precio de cada ítem y vuelto los pone el trigger de la BD (y descuenta stock). */
export async function cobrar(
  items: { productoId: string; cantidad: number }[],
  metodo: Metodo,
  montoRecibido?: number,
  cliente?: { nombre?: string; doc?: string },
): Promise<Resultado> {
  const session = await auth();
  if (!session) return { ok: false, error: "Tu sesión venció. Vuelve a entrar." };
  if (!METODOS.includes(metodo)) return { ok: false, error: "Método de pago no válido" };
  const clienteNombre = String(cliente?.nombre ?? "").trim().slice(0, 150) || null;
  const clienteRuc = String(cliente?.doc ?? "").replace(/\s/g, "") || null;
  if (clienteRuc && !/^(\d{8}|\d{11})$/.test(clienteRuc))
    return { ok: false, error: "El DNI debe tener 8 dígitos y el RUC 11" };
  if (clienteRuc?.length === 11 && !clienteNombre)
    return { ok: false, error: "Para factura escribe la razón social del cliente" };
  if (!items.length || items.some((i) => !Number.isInteger(i.cantidad) || i.cantidad <= 0))
    return { ok: false, error: "Revisa las cantidades del carrito" };
  if (metodo === "efectivo" && !(Number(montoRecibido) >= 0))
    return { ok: false, error: "Escribe con cuánto paga el cliente" };

  const { id, tenantId } = session.user;
  try {
    const r = await comoUsuario(id, async (tx) => {
      // Solo para dar un mensaje claro; el CHECK (stock >= 0) de la BD es el que de verdad lo impide
      const prods = await tx.producto.findMany({
        where: { id: { in: items.map((i) => i.productoId) } },
        select: { id: true, nombre: true, stock: true, activo: true },
      });
      for (const i of items) {
        const p = prods.find((x) => x.id === i.productoId);
        if (!p) throw new ErrorVenta("Un producto del carrito ya no existe");
        if (!p.activo) throw new ErrorVenta(`${p.nombre} ya no está a la venta. Quítalo del carrito.`);
        if (p.stock < i.cantidad) throw new ErrorVenta(`No hay stock suficiente de ${p.nombre} (quedan ${p.stock})`);
      }

      const venta = await tx.venta.create({
        data: {
          tenantId,
          vendedorId: id,
          metodoPago: metodo,
          montoRecibido: metodo === "efectivo" ? montoRecibido : null,
          clienteNombre,
          clienteRuc,
        },
        select: { id: true },
      });
      await tx.ventaItem.createMany({
        data: items.map((i) => ({ ventaId: venta.id, productoId: i.productoId, cantidad: i.cantidad })),
      });
      const v = await tx.venta.findUniqueOrThrow({
        where: { id: venta.id },
        select: { total: true, vuelto: true, serie: true, correlativo: true },
      });
      return { id: venta.id, boleta: numeroBoleta(v), total: Number(v.total), vuelto: Number(v.vuelto) };
    });
    revalidatePath("/caja"); // refresca el stock en pantalla
    return { ok: true, ...r };
  } catch (e) {
    if (e instanceof ErrorVenta) return { ok: false, error: e.message };
    if (String((e as Error)?.message).includes("ventas_pago_suficiente"))
      return { ok: false, error: "El efectivo recibido no alcanza para el total" };
    if (String((e as Error)?.message).includes("stock")) return { ok: false, error: "No hay stock suficiente" };
    console.error("cobrar:", e);
    return { ok: false, error: "No se pudo guardar la venta. Intenta de nuevo." };
  }
}
