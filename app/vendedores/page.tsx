import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { AppShell } from "@/components/app-shell";
import { Vendedores } from "./vendedores";

export const instant = false;
export default async function VendedoresPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.rol !== "dueño") redirect("/caja");
  const { id, tenantId } = session.user;

  const usuarios = await comoUsuario(id, (tx) =>
    tx.profile.findMany({
      where: { tenantId }, // RLS (ver_perfiles) ya limita a la bodega
      orderBy: [{ rol: "asc" }, { createdAt: "asc" }], // dueño primero
      select: { id: true, nombre: true, email: true, rol: true, createdAt: true },
    }),
  );

  return (
    <AppShell>
      <Vendedores
        yo={id}
        usuarios={usuarios.map((u) => ({
          id: u.id,
          nombre: u.nombre,
          email: u.email,
          rol: u.rol === "dueno" ? "Dueño" : "Vendedor",
          desde: u.createdAt.toLocaleDateString("es-PE", { timeZone: "America/Lima", dateStyle: "medium" }),
        }))}
      />
    </AppShell>
  );
}
