import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";
import { ArrowLeft } from "lucide-react";
import { Aviso, Boton, Campo } from "@/components/form-bodega";
import { CampoCodigo } from "@/components/escaner";
import { AppShell } from "@/components/app-shell";

const ERRORES: Record<string, string> = {
  datos: "Revisa los datos: nombre, precio y stock no pueden estar vacíos ni ser negativos",
  codigo: "Ya tienes otro producto con ese código de barras",
};

async function crearProducto(form: FormData) {
  "use server";
  const session = await auth();
  if (session?.user.rol !== "dueño") redirect("/caja"); // RLS también lo bloquea

  const nombre = String(form.get("nombre") ?? "").trim();
  const precio = Number(form.get("precio"));
  const stock = Number(form.get("stock"));
  const codigoBarras = String(form.get("codigo") ?? "").trim() || null;
  if (!nombre || !(precio >= 0) || !Number.isInteger(stock) || stock < 0) redirect("/productos/nuevo?error=datos");

  try {
    await comoUsuario(session.user.id, (tx) =>
      tx.producto.create({
        data: { tenantId: session.user.tenantId, nombre, precio, stock, codigoBarras },
        select: { id: true },
      }),
    );
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") redirect("/productos/nuevo?error=codigo");
    throw e;
  }
  redirect("/inventario");
}

export const instant = false;
export default async function NuevoProducto({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await auth();
  if (session?.user.rol !== "dueño") redirect("/caja");
  const { error } = await searchParams;

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto flex max-w-xl flex-col gap-5">
          <header>
            <Link href="/inventario" className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline">
              <ArrowLeft className="h-4 w-4" aria-hidden /> Inventario
            </Link>
            <h1 className="mt-2 text-3xl font-black">Nuevo producto</h1>
          </header>
          <form
            action={crearProducto}
            className="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            {error && <Aviso>{ERRORES[error] ?? "Algo salió mal"}</Aviso>}
            <Campo label="Nombre" name="nombre" placeholder="Ej. Inca Kola 500 ml" />
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo label="Precio (S/)" name="precio" type="number" min={0} step="0.01" placeholder="0.00" />
              <Campo label="Stock inicial" name="stock" type="number" min={0} step="1" placeholder="0" />
            </div>
            <CampoCodigo label="Código de barras" name="codigo" />
            <Boton cargando="Guardando…">Guardar producto</Boton>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
