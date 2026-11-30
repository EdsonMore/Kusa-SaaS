"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { MAX_FILAS, validarFilas } from "@/lib/importar";

type Resultado = { ok: true } | { ok: false; error: string };

// RLS (dueno_gestiona_productos) es la barrera real; esto da un mensaje claro
async function comoDueno(fn: (userId: string) => Promise<unknown>): Promise<Resultado> {
  const session = await auth();
  if (session?.user.rol !== "dueño") return { ok: false, error: "Solo el dueño puede cambiar el inventario" };
  try {
    await fn(session.user.id);
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "P2002") return { ok: false, error: "Ya tienes otro producto con ese código de barras" };
    if (code === "P2025") return { ok: false, error: "Ese producto ya no existe" };
    if (code === "P2003")
      return { ok: false, error: "Este producto ya tiene ventas registradas y no se puede eliminar. Desactívalo para que no salga en la caja." };
    console.error("inventario:", e);
    return { ok: false, error: "No se pudo guardar. Intenta de nuevo." };
  }
  revalidatePath("/inventario");
  revalidatePath("/caja");
  return { ok: true };
}

export async function editarProducto(id: string, datos: { nombre: string; precio: number; codigo: string }) {
  const nombre = datos.nombre.trim();
  const precio = Number(datos.precio);
  const codigoBarras = datos.codigo.trim() || null;
  if (!nombre || !Number.isFinite(precio) || precio < 0)
    return { ok: false, error: "Revisa el nombre y el precio" } satisfies Resultado;
  return comoDueno((u) =>
    comoUsuario(u, (tx) => tx.producto.update({ where: { id }, data: { nombre, precio, codigoBarras }, select: { id: true } })),
  );
}

export async function reabastecer(id: string, cantidad: number) {
  if (!Number.isInteger(cantidad) || cantidad <= 0 || cantidad > 100_000)
    return { ok: false, error: "Escribe una cantidad entera mayor a 0" } satisfies Resultado;
  return comoDueno((u) =>
    comoUsuario(u, (tx) =>
      tx.producto.update({ where: { id }, data: { stock: { increment: cantidad } }, select: { id: true } }),
    ),
  );
}

/** Soft delete: un producto inactivo desaparece de la caja pero conserva su historial */
export async function cambiarActivo(id: string, activo: boolean) {
  return comoDueno((u) =>
    comoUsuario(u, (tx) => tx.producto.update({ where: { id }, data: { activo: activo === true }, select: { id: true } })),
  );
}

/** Carga masiva desde CSV/Excel. Se vuelve a validar aquí: lo que manda el navegador no es confiable. */
export async function importarProductos(filas: Record<string, unknown>[]) {
  if (!Array.isArray(filas) || filas.length === 0) return { ok: false as const, error: "El archivo no tiene filas" };
  if (filas.length > MAX_FILAS) return { ok: false as const, error: `El máximo es ${MAX_FILAS} productos por carga. Divide tu archivo en partes y súbelas una por una.` };
  const { validos, errores } = validarFilas(filas);
  if (validos.length === 0) return { ok: true as const, importados: 0, repetidos: 0, errores };

  const session = await auth();
  let importados = 0;
  const r = await comoDueno((u) =>
    comoUsuario(u, async (tx) => {
      const { count } = await tx.producto.createMany({
        data: validos.map((p) => ({ ...p, tenantId: session!.user.tenantId })),
        skipDuplicates: true, // código de barras que ya existe en la bodega (o repetido en el archivo)
      });
      importados = count;
    }),
  );
  if (!r.ok) return r;
  return { ok: true as const, importados, repetidos: validos.length - importados, errores };
}

export async function eliminarProducto(id: string) {
  return comoDueno((u) => comoUsuario(u, (tx) => tx.producto.delete({ where: { id }, select: { id: true } })));
}
