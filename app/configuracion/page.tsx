import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { Aviso, Boton, Campo, EnlacesLegales } from "@/components/form-bodega";
import { AppShell } from "@/components/app-shell";

const ERRORES: Record<string, string> = {
  nombre: "El nombre de la bodega no puede estar vacío",
  ruc: "El RUC debe tener 11 dígitos (o déjalo vacío)",
};

async function guardarBodega(form: FormData) {
  "use server";
  const session = await auth();
  if (session?.user.rol !== "dueño") redirect("/caja"); // RLS (dueno_edita_bodega) también lo bloquea

  const nombre = String(form.get("nombre") ?? "").trim().slice(0, 120);
  const ruc = String(form.get("ruc") ?? "").replace(/\s/g, "") || null;
  const direccion = String(form.get("direccion") ?? "").trim().slice(0, 200) || null;
  if (!nombre) redirect("/configuracion?error=nombre");
  if (ruc && !/^\d{11}$/.test(ruc)) redirect("/configuracion?error=ruc");

  await comoUsuario(session.user.id, (tx) =>
    tx.tenant.update({ where: { id: session.user.tenantId }, data: { nombre, ruc, direccion }, select: { id: true } }),
  );
  revalidatePath("/", "layout"); // el nombre sale en el header de todas las páginas
  redirect("/configuracion?ok=1");
}

export const instant = false;
export default async function Configuracion({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.rol !== "dueño") redirect("/caja");
  const { error, ok } = await searchParams;

  const bodega = await comoUsuario(session.user.id, (tx) =>
    tx.tenant.findUniqueOrThrow({ where: { id: session.user.tenantId }, select: { nombre: true, ruc: true, direccion: true } }),
  );

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto flex max-w-xl flex-col gap-5">
          <header>
            <h1 className="text-3xl font-black">Configuración</h1>
            <p className="text-slate-500">Datos de tu bodega que salen en la boleta</p>
          </header>
          <form action={guardarBodega} className="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            {error && <Aviso>{ERRORES[error] ?? "Algo salió mal"}</Aviso>}
            {ok && !error && (
              <p role="status" className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 font-semibold text-emerald-800">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> Datos guardados
              </p>
            )}
            <Campo label="Nombre de la bodega" name="nombre" defaultValue={bodega.nombre} maxLength={120} />
            <Campo
              label="RUC"
              name="ruc"
              opcional
              defaultValue={bodega.ruc ?? ""}
              inputMode="numeric"
              maxLength={11}
              pattern="\d{11}"
              placeholder="20123456789"
              ayuda="11 dígitos. Si lo dejas vacío, la boleta dirá “RUC: —”."
            />
            <Campo
              label="Dirección"
              name="direccion"
              opcional
              defaultValue={bodega.direccion ?? ""}
              maxLength={200}
              placeholder="Av. Los Olivos 123, San Martín de Porres"
            />
            <Boton cargando="Guardando…">Guardar cambios</Boton>
          </form>
          <EnlacesLegales />
        </div>
      </div>
    </AppShell>
  );
}
