"use client";

import { useState } from "react";
import { X } from "lucide-react";

/** Botones de la boleta: solo en pantalla, no salen en el papel. Imprimir no cambia la URL. */
export function AccionesBoleta({ enlace, cerrar }: { enlace: string; cerrar?: boolean }) {
  const [aviso, setAviso] = useState("");

  // Siempre comparte el enlace público (el cliente no tiene cuenta), no la URL actual
  async function compartir() {
    const url = location.origin + enlace;
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url });
      } catch {} // el usuario cerró el menú de compartir
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setAviso("Enlace copiado");
    } catch {
      setAviso("No se pudo copiar el enlace");
    }
    setTimeout(() => setAviso(""), 2500);
  }

  return (
    <div className="flex flex-col gap-3 print:hidden">
      <div className="grid grid-cols-[2fr_1fr] gap-3">
        <button
          autoFocus
          onClick={() => window.print()}
          className="h-16 rounded-xl bg-indigo-600 text-xl font-bold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          🖨️ Imprimir Ahora
        </button>
        <button
          onClick={compartir}
          className="h-16 rounded-xl bg-emerald-700 text-lg font-bold text-white shadow-sm transition-colors hover:bg-emerald-800"
        >
          📤 Compartir
        </button>
      </div>
      <p role="status" className="-my-1.5 h-5 text-center font-semibold text-emerald-800">
        {aviso}
      </p>
      {cerrar && (
        <button
          onClick={() => window.close()}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white font-semibold hover:bg-slate-50"
        >
          <X className="h-5 w-5" aria-hidden /> Cerrar
        </button>
      )}
    </div>
  );
}
