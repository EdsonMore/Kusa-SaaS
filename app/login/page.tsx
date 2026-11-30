import Link from "next/link";
import { login } from "@/app/acciones-auth";
import { Aviso, Boton, Campo, Pantalla } from "@/components/form-bodega";

export const instant = false;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <Pantalla titulo="Entrar" subtitulo="Ingresa con tu cuenta de la bodega">
      {error && <Aviso>Correo o contraseña incorrectos</Aviso>}
      <form action={login} className="flex flex-col gap-5">
        <Campo label="Correo" name="email" type="email" autoComplete="email" />
        <Campo label="Contraseña" name="password" type="password" autoComplete="current-password" />
        <Boton cargando="Entrando…">Entrar</Boton>
      </form>
      <p className="text-center text-slate-600">
        ¿Bodega nueva?{" "}
        <Link href="/register" className="font-semibold text-indigo-700 underline-offset-4 hover:underline">
          Regístrate
        </Link>
      </p>
    </Pantalla>
  );
}
