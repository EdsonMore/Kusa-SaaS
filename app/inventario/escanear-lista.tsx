"use client";

import { useState } from "react";
import { Camera, FileUp, Plus, Trash2 } from "lucide-react";
import { Dialogo } from "@/components/dialogo";
import { leerLineasTexto, validarFilas, type FilaTexto } from "@/lib/importar";
import { importarProductos } from "./acciones";

const MAX_PAGINAS = 10;
type Imagen = File | HTMLCanvasElement;

/** OCR en el navegador (tesseract.js). El idioma se descarga la primera vez (~2 MB) y queda en caché. */
async function ocr(imagenes: Imagen[], progreso: (t: string) => void) {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("spa", 1, {
    logger: (m) => m.status === "recognizing text" && progreso(`Leyendo texto… ${Math.round(m.progress * 100)}%`),
  });
  try {
    let texto = "";
    for (const img of imagenes) texto += (await worker.recognize(img)).data.text + "\n";
    return texto;
  } finally {
    await worker.terminate();
  }
}

/** Texto de un PDF. Si es escaneado (sin texto), dibuja cada página y le pasa OCR. */
async function leerPdf(archivo: File, progreso: (t: string) => void) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const pdf = await pdfjs.getDocument({ data: await archivo.arrayBuffer() }).promise;
  const paginas = Math.min(pdf.numPages, MAX_PAGINAS);

  let texto = "";
  for (let n = 1; n <= paginas; n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    for (const i of items) if ("str" in i) texto += i.str + (i.hasEOL ? "\n" : " ");
    texto += "\n";
  }
  if (texto.trim()) return texto;

  progreso("El PDF es escaneado: preparando páginas…");
  const lienzos: HTMLCanvasElement[] = [];
  for (let n = 1; n <= paginas; n++) {
    const page = await pdf.getPage(n);
    const viewport = page.getViewport({ scale: 2 }); // más resolución = mejor OCR
    const canvas = Object.assign(document.createElement("canvas"), { width: viewport.width, height: viewport.height });
    await page.render({ canvas, viewport }).promise;
    lienzos.push(canvas);
  }
  return ocr(lienzos, progreso);
}

export function EscanearLista({ onCerrar, onListo }: { onCerrar: () => void; onListo: (texto: string) => void }) {
  const [leyendo, setLeyendo] = useState("");
  const [error, setError] = useState("");
  const [filas, setFilas] = useState<FilaTexto[] | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function leer(archivo: File) {
    setError("");
    setLeyendo("Abriendo archivo…");
    try {
      const esPdf = archivo.type === "application/pdf" || /\.pdf$/i.test(archivo.name);
      const texto = esPdf ? await leerPdf(archivo, setLeyendo) : await ocr([archivo], setLeyendo);
      const leidas = leerLineasTexto(texto);
      if (!leidas.length)
        setError("No encontré productos con precio. Prueba con una foto más nítida y de frente, o escribe la lista en la plantilla de Excel.");
      else setFilas(leidas);
    } catch (e) {
      console.error("escanear:", e);
      setError("No se pudo leer el archivo. Sube una foto (JPG/PNG) o un PDF.");
    } finally {
      setLeyendo("");
    }
  }

  async function importar() {
    if (!filas) return;
    setGuardando(true);
    setError("");
    const r = await importarProductos(filas);
    setGuardando(false);
    if (!r.ok) return setError(r.error);
    const fallaron = r.errores.length + r.repetidos;
    onListo(`Se importaron ${r.importados} productos${fallaron ? `, ${fallaron} no (revisa precios o códigos repetidos)` : ""}`);
  }

  const cambiar = (i: number, campo: keyof FilaTexto, valor: string) =>
    setFilas((f) => f!.map((x, j) => (j === i ? { ...x, [campo]: valor } : x)));

  // Misma validación que el servidor, para marcar las filas con problemas antes de importar
  const revision = validarFilas(filas ?? []);
  const errores = new Map(revision.errores.map((e) => [e.fila - 2, e.motivo]));
  const celda = "h-10 w-full rounded-lg border border-slate-300 px-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100";

  return (
    <Dialogo titulo="Escanear lista" onCerrar={onCerrar} ancho="max-w-3xl">
      {!filas ? (
        <div className="flex flex-col gap-4">
          <p className="text-slate-600">
            Toma una foto de tu cuaderno o sube el PDF de tu proveedor. Cada línea debe tener el <b>nombre</b> y el <b>precio</b>; la
            cantidad y el código de barras son opcionales. Revisarás todo antes de guardar.
          </p>
          <div className={`grid gap-3 sm:grid-cols-2 ${leyendo ? "pointer-events-none opacity-50" : ""}`}>
            <Selector Icono={Camera} texto="Tomar foto" accept="image/*" capture onArchivo={leer} />
            <Selector Icono={FileUp} texto="Subir PDF o imagen" accept="application/pdf,.pdf,image/*" onArchivo={leer} />
          </div>
          {leyendo && (
            <p role="status" className="rounded-xl bg-indigo-50 p-3 text-center font-semibold text-indigo-900">
              {leyendo}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-slate-600">
            Encontré <b>{filas.length}</b> líneas. Corrige lo que el escáner leyó mal y borra lo que no sea producto.
          </p>
          <div className="max-h-[50vh] overflow-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-2">Nombre</th>
                  <th className="w-24 p-2">Precio</th>
                  <th className="w-20 p-2">Stock</th>
                  <th className="w-36 p-2">Código</th>
                  <th className="w-10 p-2">
                    <span className="sr-only">Quitar</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f, i) => (
                  <tr key={i} className={`border-t border-slate-100 align-top ${errores.has(i) ? "bg-red-50" : ""}`}>
                    <td className="p-1.5">
                      <input aria-label={`Nombre, fila ${i + 1}`} value={f.nombre} onChange={(e) => cambiar(i, "nombre", e.target.value)} className={celda} />
                      {errores.has(i) && <span className="text-xs font-semibold text-red-700">{errores.get(i)}</span>}
                    </td>
                    <td className="p-1.5">
                      <input aria-label={`Precio, fila ${i + 1}`} inputMode="decimal" value={f.precio} onChange={(e) => cambiar(i, "precio", e.target.value)} className={`${celda} tabular-nums`} />
                    </td>
                    <td className="p-1.5">
                      <input aria-label={`Stock, fila ${i + 1}`} inputMode="numeric" value={f.stock} onChange={(e) => cambiar(i, "stock", e.target.value)} className={`${celda} tabular-nums`} />
                    </td>
                    <td className="p-1.5">
                      <input aria-label={`Código de barras, fila ${i + 1}`} value={f.codigo_barras} onChange={(e) => cambiar(i, "codigo_barras", e.target.value)} className={`${celda} font-mono`} />
                    </td>
                    <td className="p-1.5">
                      <button
                        onClick={() => setFilas(filas.filter((_, j) => j !== i))}
                        aria-label={`Quitar fila ${i + 1}`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            onClick={() => setFilas([...filas, { nombre: "", precio: "", stock: "0", codigo_barras: "" }])}
            className="flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-slate-300 px-4 font-semibold hover:bg-slate-50"
          >
            <Plus className="h-5 w-5" aria-hidden /> Agregar fila
          </button>
          <div className="grid grid-cols-[1fr_2fr] gap-3">
            <button onClick={() => setFilas(null)} className="h-14 rounded-xl border border-slate-300 text-lg font-semibold hover:bg-slate-50">
              Volver
            </button>
            <button
              onClick={importar}
              disabled={guardando || revision.validos.length === 0}
              className="h-14 rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40"
            >
              {guardando ? "Importando…" : `Importar ${revision.validos.length} productos`}
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 font-semibold text-red-700">
          {error}
        </p>
      )}
    </Dialogo>
  );
}

function Selector({
  Icono,
  texto,
  accept,
  capture,
  onArchivo,
}: {
  Icono: typeof Camera;
  texto: string;
  accept: string;
  capture?: boolean;
  onArchivo: (f: File) => void;
}) {
  return (
    <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50 p-6 text-center font-semibold text-indigo-900 hover:bg-indigo-100 focus-within:ring-4 focus-within:ring-indigo-100">
      <Icono className="h-8 w-8" aria-hidden />
      {texto}
      <input
        type="file"
        accept={accept}
        capture={capture ? "environment" : undefined}
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onArchivo(f);
        }}
      />
    </label>
  );
}
