"use client";

export function BotonImprimir() {
  return (
    <button
      onClick={() => window.print()}
      className="h-16 flex-1 rounded-2xl bg-amber-500 text-xl font-black text-slate-900 active:bg-amber-600"
    >
      🖨️ Imprimir Reporte
    </button>
  );
}
