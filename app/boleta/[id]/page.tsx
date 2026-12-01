import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { PaginaBoleta, UUID, cargarBoleta } from "../ticket";

export const instant = false;
export default async function Boleta({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  // RLS decide si este usuario puede ver la venta (vendedor: las suyas de hoy; dueño: todas las de su bodega)
  const [fila] = await comoUsuario(session.user.id, (tx) =>
    tx.$queryRaw<{ token: string }[]>`select token_publico::text token from ventas where id = ${id}::uuid`,
  );
  const venta = fila && (await cargarBoleta(fila.token));
  if (!venta) notFound();

  return <PaginaBoleta venta={venta} token={fila.token} cerrar />;
}
