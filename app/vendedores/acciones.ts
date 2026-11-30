"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { comoUsuario } from "@/lib/db";

type Resultado = { ok: true } | { ok: false; error: string };

/** Crea un vendedor en la bodega del dueño. La BD (crear_vendedor) fija tenant y rol. */
export async function crearVendedor(datos: { nombre: string; email: string; password: string }): Promise<Resultado> {
  const session = await auth();
  if (session?.user.rol !== "dueño") return { ok: false, error: "Solo el dueño puede crear vendedores" };

  const nombre = datos.nombre.trim();
  if (!nombre || nombre.length > 60) return { ok: false, error: "Escribe el nombre del vendedor" };
  const email = datos.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Escribe un correo válido" };
  if (datos.password.length < 8) return { ok: false, error: "La contraseña debe tener al menos 8 caracteres" };

  const hash = await bcrypt.hash(datos.password, 10);
  try {
    const [{ id }] = await comoUsuario(session.user.id, (tx) =>
      tx.$queryRaw<{ id: string | null }[]>`select crear_vendedor(${nombre}, ${email}, ${hash}) as id`,
    );
    if (!id) return { ok: false, error: "Ya existe una cuenta con ese correo" };
  } catch (e) {
    console.error("crearVendedor:", e);
    return { ok: false, error: "No se pudo crear el vendedor. Intenta de nuevo." };
  }
  revalidatePath("/vendedores");
  return { ok: true };
}
