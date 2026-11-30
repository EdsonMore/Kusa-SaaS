"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/db";

async function entrar(email: string, password: string, siFalla: string) {
  try {
    await signIn("credentials", { email, password, redirectTo: "/" });
  } catch (e) {
    if (e instanceof AuthError) redirect(siFalla);
    throw e; // el redirect de éxito llega como excepción: hay que relanzarlo
  }
}

export async function login(form: FormData) {
  await entrar(String(form.get("email")), String(form.get("password")), "/login?error=1");
}

export async function registrar(form: FormData) {
  const bodega = String(form.get("bodega") ?? "").trim();
  const nombre = String(form.get("nombre") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!bodega || !nombre || !email.includes("@") || password.length < 8) redirect("/register?error=datos");
  if (form.get("terminos") !== "on") redirect("/register?error=terminos");

  const hash = await bcrypt.hash(password, 10);
  const [{ id }] = await prisma.$queryRaw<{ id: string | null }[]>`
    select registrar_dueno(${bodega}, ${nombre}, ${email}, ${hash}) as id`;
  if (!id) redirect("/register?error=email");

  await entrar(email, password, "/login");
}

export async function salir() {
  await signOut({ redirectTo: "/login" });
}
