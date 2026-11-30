"use client";

import { X } from "lucide-react";

/** Botones de la boleta: solo en pantalla, no salen en el papel. Imprimir no cambia la URL. */
export function AccionesBoleta() {
  return (
    <div className="flex flex-col gap-3 print:hidden">
      <button
        autoFocus
        onClick={() => window.print()}
        className="h-16 rounded-xl bg-indigo-600 text-xl font-bold text-white shadow-sm transition-colors hover:bg-indigo-700"
      >
        🖨️ Imprimir Ahora
      </button>
      <button
        onClick={() => window.close()}
        className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white font-semibold hover:bg-slate-50"
      >
        <X className="h-5 w-5" aria-hidden /> Cerrar
      </button>
    </div>
  );
}
