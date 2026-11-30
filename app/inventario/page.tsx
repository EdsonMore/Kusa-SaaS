import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { AppShell } from "@/components/app-shell";
import { Inventario } from "./inventario";

export const instant = false;
export default async function InventarioPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.rol !== "dueño") redirect("/caja");
  const { id, tenantId } = session.user;

  const productos = await comoUsuario(id, (tx) =>
    tx.producto.findMany({
      where: { tenantId },
      orderBy: [{ activo: "desc" }, { nombre: "asc" }], // inactivos al final
      select: { id: true, nombre: true, precio: true, stock: true, codigoBarras: true, activo: true },
    }),
  );

  return (
    <AppShell>
      <Inventario productos={productos.map((p) => ({ ...p, precio: Number(p.precio) }))} />
    </AppShell>
  );
}
