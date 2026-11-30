"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { ScanBarcode } from "lucide-react";
import { estiloCampo } from "./form-bodega";

/** Modal con la cámara: llama a onCodigo con el primer código de barras que lee. */
export function Escaner({ onCodigo, onCerrar }: { onCodigo: (codigo: string) => void; onCerrar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const listo = useRef(onCodigo);
  listo.current = onCodigo;

  useEffect(() => {
    let controles: IScannerControls | undefined;
    let cerrado = false;
    new BrowserMultiFormatReader()
      .decodeFromConstraints({ video: { facingMode: "environment" } }, video.current!, (r, _e, c) => {
        if (!r || cerrado) return;
        cerrado = true;
        c.stop();
        listo.current(r.getText());
      })
      .then((c) => (cerrado ? c.stop() : (controles = c)))
      .catch(() => setError("No se pudo abrir la cámara. Revisa que le diste permiso al navegador."));
    return () => {
      cerrado = true;
      controles?.stop();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="titulo-escaner">
      <div className="flex w-full max-w-lg flex-col gap-4 rounded-2xl bg-white p-5 text-black">
        <h2 id="titulo-escaner" className="flex items-center justify-center gap-3 text-2xl font-bold">
          <ScanBarcode className="h-7 w-7" aria-hidden /> Apunta al código
        </h2>
        {error ? (
          <p role="alert" className="rounded-xl border-4 border-red-700 bg-red-100 p-4 text-2xl font-bold text-red-800">
            {error}
          </p>
        ) : (
          <video ref={video} muted playsInline className="aspect-video w-full rounded-xl bg-black object-cover" />
        )}
        <button onClick={onCerrar} className="h-16 rounded-2xl bg-gray-200 text-2xl font-bold">
          Cerrar
        </button>
      </div>
    </div>
  );
}

/** Campo "código de barras" de un formulario, con botón para leerlo con la cámara. */
export function CampoCodigo({ label, name }: { label: string; name: string }) {
  const [codigo, setCodigo] = useState("");
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="flex flex-col gap-1.5 font-semibold text-slate-800">
      <label htmlFor={name}>
        {label} <span className="font-normal text-slate-500">(opcional)</span>
      </label>
      <div className="flex gap-2">
        <input
          id={name}
          name={name}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          className={`${estiloCampo} min-w-0 flex-1 font-mono font-normal`}
        />
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="flex h-14 shrink-0 items-center gap-2 rounded-xl bg-slate-900 px-4 font-semibold text-white shadow-sm transition-colors hover:bg-slate-800"
        >
          <ScanBarcode className="h-6 w-6" aria-hidden />
          <span className="hidden sm:inline">Escanear</span>
        </button>
      </div>
      {abierto && (
        <Escaner
          onCodigo={(c) => {
            setCodigo(c);
            setAbierto(false);
          }}
          onCerrar={() => setAbierto(false)}
        />
      )}
    </div>
  );
}
