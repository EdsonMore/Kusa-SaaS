import Link from "next/link";
import { registrar } from "@/app/acciones-auth";
import { Aviso, Boton, Campo, Pantalla } from "@/components/form-bodega";

const ERRORES: Record<string, string> = {
  email: "Ese correo ya está registrado",
  datos: "Revisa los datos: todos los campos son obligatorios y la contraseña necesita al menos 8 caracteres",
};

export const instant = false;

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <Pantalla titulo="Nueva bodega" subtitulo="Crea tu cuenta de dueño en un minuto">
      {error && <Aviso>{ERRORES[error] ?? "Algo salió mal"}</Aviso>}
      <form action={registrar} className="flex flex-col gap-5">
        <Campo label="Nombre de la bodega" name="bodega" placeholder="Ej. Bodega Doña Rosa" />
        <Campo label="Tu nombre" name="nombre" autoComplete="name" placeholder="Ej. Rosa Huamán" />
        <Campo label="Correo" name="email" type="email" autoComplete="email" />
        <Campo label="Contraseña" name="password" type="password" minLength={8} autoComplete="new-password" ayuda="Mínimo 8 caracteres" />
        <Boton cargando="Creando tu bodega…">Crear mi bodega</Boton>
      </form>
      <p className="text-center text-slate-600">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-semibold text-indigo-700 underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </Pantalla>
  );
}
