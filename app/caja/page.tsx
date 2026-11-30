import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { AppShell } from "@/components/app-shell";
import { Caja } from "./caja";

export const instant = false; // depende de la sesión: render por request
export default async function CajaPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { id, tenantId } = session.user;

  const productos = await comoUsuario(id, (tx) =>
    tx.producto.findMany({
      where: { tenantId, activo: true }, // RLS ya filtra la bodega; los inactivos no se venden
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, precio: true, stock: true, codigoBarras: true },
    }),
  );

  // Decimal no pasa a un componente cliente: lo convertimos a number
  return (
    <AppShell>
      <Caja productos={productos.map((p) => ({ ...p, precio: Number(p.precio) }))} />
    </AppShell>
  );
}
