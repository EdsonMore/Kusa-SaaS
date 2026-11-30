import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { salir } from "@/app/acciones-auth";
import { Sidebar } from "./sidebar";

/** Marco de la app: menú lateral + header con bodega y usuario. El contenido maneja su propio scroll. */
export async function AppShell({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { id, tenantId, rol, email } = session.user;
  const [bodega, yo] = await comoUsuario(id, async (tx) => [
    await tx.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { nombre: true } }),
    await tx.profile.findUniqueOrThrow({ where: { id }, select: { nombre: true } }),
  ] as const);

  return (
    <div className="flex h-dvh bg-slate-50 text-slate-900 print:block print:h-auto print:bg-white">
      <Sidebar esDueno={rol === "dueño"} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 print:hidden items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <p className="truncate text-lg font-bold">{bodega.nombre}</p>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold" title={email ?? undefined}>
                {yo.nombre}
              </p>
              <p className="text-sm capitalize text-slate-500">{rol}</p>
            </div>
            <span
              aria-hidden
              className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold uppercase text-indigo-700"
            >
              {yo.nombre[0]}
            </span>
            <form action={salir}>
              <button
                aria-label="Cerrar sesión"
                className="flex h-11 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold transition-colors hover:bg-slate-100"
              >
                <LogOut className="h-5 w-5" aria-hidden />
                <span className="hidden md:inline">Cerrar sesión</span>
              </button>
            </form>
          </div>
        </header>
        <main className="min-h-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
