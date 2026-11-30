"use client";

import { X } from "lucide-react";

/** Diálogo modal con el estilo de la app. Escape o la X lo cierran. */
export function Dialogo({
  titulo,
  onCerrar,
  children,
  ancho = "max-w-md",
}: {
  titulo: string;
  onCerrar: () => void;
  children: React.ReactNode;
  ancho?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 duration-200 animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-dialogo"
      onKeyDown={(e) => e.key === "Escape" && onCerrar()}
    >
      <div className={`flex max-h-full w-full ${ancho} flex-col gap-5 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl duration-200 animate-in zoom-in-95`}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="titulo-dialogo" className="text-2xl font-bold">
            {titulo}
          </h2>
          <button onClick={onCerrar} aria-label="Cerrar" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-6 w-6" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export { estiloCampo as campo } from "./form-bodega";
