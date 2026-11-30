import Link from "next/link";

// ponytail: reemplaza por el correo y razón social reales antes de publicar
export const CONTACTO = "contacto@tu-dominio.com";
export const ACTUALIZADO = "30 de noviembre de 2026";

/** Página de texto legal: legible, imprimible y accesible sin sesión. */
export function PaginaLegal({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-slate-50 px-4 py-10 text-slate-800 sm:px-8">
      <article className="mx-auto flex max-w-3xl flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 leading-relaxed shadow-sm sm:p-10 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc">
        <header className="flex flex-col gap-2 border-b border-slate-200 pb-6">
          <Link href="/" className="text-sm font-semibold text-indigo-700 underline-offset-4 hover:underline">
            ← Volver a Kusa
          </Link>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">{titulo}</h1>
          <p className="text-sm text-slate-500">Última actualización: {ACTUALIZADO}</p>
        </header>
        {children}
        <footer className="flex gap-4 border-t border-slate-200 pt-6 text-sm text-slate-500">
          <Link href="/terminos" className="underline-offset-4 hover:underline">
            Términos y Condiciones
          </Link>
          <Link href="/privacidad" className="underline-offset-4 hover:underline">
            Política de Privacidad
          </Link>
        </footer>
      </article>
    </main>
  );
}
