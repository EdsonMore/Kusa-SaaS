"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Eye, EyeOff, PackageOpen, PackagePlus, Pencil, Plus, ScanBarcode, ScanText, Search, Trash2, X } from "lucide-react";
import { Escaner } from "@/components/escaner";
import { Dialogo, campo } from "@/components/dialogo";
import { MAX_FILAS, PLANTILLA, PLANTILLA_CSV, type ErrorFila } from "@/lib/importar";
import { cambiarActivo, editarProducto, eliminarProducto, importarProductos, reabastecer } from "./acciones";
import { EscanearLista } from "./escanear-lista";

type Producto = { id: string; nombre: string; precio: number; stock: number; codigoBarras: string | null; activo: boolean };
type Modal = { tipo: "editar" | "reabastecer" | "eliminar"; p: Producto } | null;

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const POCO_STOCK = 5;
// Columnas compartidas por el encabezado y las filas (Acciones con ancho fijo para alinear)
const COLS =
  "md:grid-cols-[minmax(0,2fr)_6.5rem_5.5rem_minmax(0,1.2fr)_12.5rem] xl:grid-cols-[minmax(0,2fr)_6.5rem_5.5rem_minmax(0,1.2fr)_28rem]";

function estado({ stock, activo }: Producto) {
  if (!activo) return { fila: "border-slate-200 bg-slate-100 text-slate-500 shadow-none", badge: "bg-slate-500 text-white", texto: "INACTIVO" };
  if (stock <= 0) return { fila: "border-red-200 bg-red-50", badge: "bg-red-700 text-white", texto: "AGOTADO" };
  if (stock < POCO_STOCK) return { fila: "border-amber-300 bg-amber-50", badge: "bg-amber-400 text-amber-950", texto: "¡Por agotarse!" };
  return { fila: "border-slate-200 bg-white", badge: "", texto: "" };
}

export function Inventario({ productos }: { productos: Producto[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [modal, setModal] = useState<Modal>(null);
  const [importando, setImportando] = useState(false);
  const [escaneando, setEscaneando] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [guardando, startTransition] = useTransition();

  const q = busqueda.trim().toLowerCase();
  const lista = productos.filter((p) => p.nombre.toLowerCase().includes(q) || p.codigoBarras?.includes(q));
  const activos = productos.filter((p) => p.activo);
  const porAgotarse = activos.filter((p) => p.stock > 0 && p.stock < POCO_STOCK).length;
  const agotados = activos.filter((p) => p.stock <= 0).length;
  const inactivos = productos.length - activos.length;

  useEffect(() => {
    if (!aviso?.ok) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  function ejecutar(accion: () => Promise<{ ok: true } | { ok: false; error: string }>, exito: string) {
    startTransition(async () => {
      const r = await accion();
      if (r.ok) {
        setModal(null);
        setAviso({ ok: true, texto: exito });
      } else setAviso({ ok: false, texto: r.error });
    });
  }

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black">Inventario</h1>
            <p className="text-slate-500">
              {productos.length} productos
              {porAgotarse > 0 && <span className="font-semibold text-amber-700"> · {porAgotarse} por agotarse</span>}
              {agotados > 0 && (
                <span className="font-semibold text-red-700">
                  {" "}
                  · {agotados} {agotados === 1 ? "agotado" : "agotados"}
                </span>
              )}
              {inactivos > 0 && (
                <span>
                  {" "}
                  · {inactivos} {inactivos === 1 ? "inactivo" : "inactivos"}
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setImportando(true)}
              className="flex h-12 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 font-semibold shadow-sm transition-colors hover:bg-slate-50"
            >
              📤 Importar productos
            </button>
            <button
              onClick={() => setEscaneando(true)}
              className="flex h-12 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 font-semibold shadow-sm transition-colors hover:bg-slate-50"
            >
              <ScanText className="h-5 w-5" aria-hidden /> Escanear lista
            </button>
            <Link
              href="/productos/nuevo"
              className="flex h-12 items-center gap-2 rounded-xl bg-indigo-600 px-4 font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              <Plus className="h-5 w-5" aria-hidden /> Nuevo producto
            </Link>
          </div>
        </header>

        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o código"
            aria-label="Buscar producto por nombre o código de barras"
            className="h-14 w-full rounded-xl border border-slate-300 bg-white pl-12 pr-4 text-lg shadow-sm placeholder:text-slate-500 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
          />
        </div>

        {/* Una sola lista: filas de tabla desde md, tarjetas en celular */}
        <div role="table" aria-label="Productos" className="flex flex-col gap-2">
          <div
            role="row"
            className={`hidden px-4 text-sm font-semibold text-slate-500 md:grid md:gap-4 ${COLS}`}
          >
            <span role="columnheader">Nombre</span>
            <span role="columnheader">Precio</span>
            <span role="columnheader">Stock</span>
            <span role="columnheader">Código de barras</span>
            <span role="columnheader" className="text-right">
              Acciones
            </span>
          </div>
          {lista.map((p) => {
            const e = estado(p);
            return (
              <div
                key={p.id}
                role="row"
                className={`grid grid-cols-2 items-center gap-x-4 gap-y-2 rounded-2xl border p-4 shadow-sm ${COLS} ${e.fila}`}
              >
                <span role="cell" className="col-span-2 flex flex-wrap items-center gap-2 md:col-span-1">
                  <span className="font-semibold">{p.nombre}</span>
                  {e.texto && <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${e.badge}`}>{e.texto}</span>}
                </span>
                <span role="cell" className="text-lg font-bold tabular-nums">
                  {soles(p.precio)}
                </span>
                <span role="cell" className="text-right tabular-nums md:text-left">
                  <span className="text-lg font-bold">{p.stock}</span> <span className="text-sm text-slate-500">und.</span>
                </span>
                <span role="cell" className="col-span-2 truncate font-mono text-sm text-slate-600 md:col-span-1">
                  {p.codigoBarras ?? <span className="font-sans text-slate-400">Sin código</span>}
                </span>
                <span role="cell" className="col-span-2 flex justify-end gap-2 md:col-span-1">
                  <Accion onClick={() => setModal({ tipo: "reabastecer", p })} Icono={PackagePlus} texto="Reabastecer" fuerte />
                  <Accion onClick={() => setModal({ tipo: "editar", p })} Icono={Pencil} texto="Editar" />
                  <Accion
                    onClick={() => ejecutar(() => cambiarActivo(p.id, !p.activo), p.activo ? `${p.nombre} ya no sale en la caja` : `${p.nombre} vuelve a la caja`)}
                    Icono={p.activo ? EyeOff : Eye}
                    texto={p.activo ? "Desactivar" : "Activar"}
                  />
                  <Accion onClick={() => setModal({ tipo: "eliminar", p })} Icono={Trash2} texto="Eliminar" peligro />
                </span>
              </div>
            );
          })}
          {lista.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-16 text-center text-slate-500">
              <PackageOpen className="h-12 w-12 text-slate-300" aria-hidden />
              <p className="text-lg">
                {productos.length === 0 ? "Aún no hay productos en tu bodega" : `No hay productos con “${busqueda}”`}
              </p>
            </div>
          )}
        </div>
      </div>

      {modal?.tipo === "editar" && (
        <Editar
          p={modal.p}
          guardando={guardando}
          onCerrar={() => setModal(null)}
          onGuardar={(d) => ejecutar(() => editarProducto(modal.p.id, d), `${d.nombre} actualizado`)}
        />
      )}
      {modal?.tipo === "reabastecer" && (
        <Reabastecer
          p={modal.p}
          guardando={guardando}
          onCerrar={() => setModal(null)}
          onSumar={(n) => ejecutar(() => reabastecer(modal.p.id, n), `+${n} unidades de ${modal.p.nombre}`)}
        />
      )}
      {modal?.tipo === "eliminar" && (
        <Dialogo titulo="¿Eliminar producto?" onCerrar={() => setModal(null)}>
          <p className="text-lg">
            Vas a eliminar <b>{modal.p.nombre}</b>. Esta acción no se puede deshacer.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setModal(null)} className="h-14 rounded-xl border border-slate-300 text-lg font-semibold hover:bg-slate-50">
              Cancelar
            </button>
            <button
              onClick={() => ejecutar(() => eliminarProducto(modal.p.id), `${modal.p.nombre} eliminado`)}
              disabled={guardando}
              className="h-14 rounded-xl bg-red-700 text-lg font-bold text-white hover:bg-red-800 disabled:opacity-40"
            >
              {guardando ? "Eliminando…" : "Sí, eliminar"}
            </button>
          </div>
        </Dialogo>
      )}

      {importando && <Importar onCerrar={() => setImportando(false)} />}
      {escaneando && (
        <EscanearLista
          onCerrar={() => setEscaneando(false)}
          onListo={(texto) => {
            setEscaneando(false);
            setAviso({ ok: true, texto });
          }}
        />
      )}

      {aviso && (
        <div
          role={aviso.ok ? "status" : "alert"}
          className={`fixed left-1/2 top-4 z-[60] flex w-[min(32rem,calc(100%-2rem))] -translate-x-1/2 items-center gap-3 rounded-2xl px-5 py-4 text-lg font-semibold text-white shadow-lg duration-300 animate-in fade-in slide-in-from-top-4 ${
            aviso.ok ? "bg-emerald-700" : "bg-red-700"
          }`}
        >
          <span className="flex-1">{aviso.texto}</span>
          <button onClick={() => setAviso(null)} aria-label="Cerrar aviso" className="rounded-lg p-1 hover:bg-white/15">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

function Accion({
  onClick,
  Icono,
  texto,
  fuerte,
  peligro,
}: {
  onClick: () => void;
  Icono: typeof Pencil;
  texto: string;
  fuerte?: boolean;
  peligro?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={texto}
      title={texto}
      className={`flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors ${
        fuerte
          ? "bg-slate-900 text-white hover:bg-slate-800"
          : peligro
            ? "border border-slate-300 bg-white text-red-700 hover:border-red-300 hover:bg-red-50"
            : "border border-slate-300 bg-white hover:bg-slate-50"
      }`}
    >
      <Icono className="h-5 w-5 shrink-0" aria-hidden />
      <span className="hidden xl:inline">{texto}</span>
    </button>
  );
}

function Editar({
  p,
  guardando,
  onCerrar,
  onGuardar,
}: {
  p: Producto;
  guardando: boolean;
  onCerrar: () => void;
  onGuardar: (d: { nombre: string; precio: number; codigo: string }) => void;
}) {
  const [nombre, setNombre] = useState(p.nombre);
  const [precio, setPrecio] = useState(p.precio.toFixed(2));
  const [codigo, setCodigo] = useState(p.codigoBarras ?? "");
  const [escaneando, setEscaneando] = useState(false);

  return (
    <Dialogo titulo="Editar producto" onCerrar={onCerrar}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          onGuardar({ nombre, precio: Number(precio), codigo });
        }}
      >
        <label className="flex flex-col gap-1.5 font-semibold">
          Nombre
          <input required autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} />
        </label>
        <label className="flex flex-col gap-1.5 font-semibold">
          Precio (S/)
          <input
            required
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            className={`${campo} tabular-nums`}
          />
        </label>
        <div className="flex flex-col gap-1.5 font-semibold">
          <label htmlFor="codigo-editar">Código de barras (opcional)</label>
          <div className="flex gap-2">
            <input id="codigo-editar" value={codigo} onChange={(e) => setCodigo(e.target.value)} className={`${campo} font-mono`} />
            <button
              type="button"
              onClick={() => setEscaneando(true)}
              aria-label="Escanear código con la cámara"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white hover:bg-slate-800"
            >
              <ScanBarcode className="h-6 w-6" aria-hidden />
            </button>
          </div>
        </div>
        <button
          disabled={guardando}
          className="mt-1 h-14 rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40"
        >
          {guardando ? "Guardando…" : "Guardar cambios"}
        </button>
      </form>
      {escaneando && (
        <Escaner
          onCodigo={(c) => {
            setCodigo(c);
            setEscaneando(false);
          }}
          onCerrar={() => setEscaneando(false)}
        />
      )}
    </Dialogo>
  );
}

type Resumen = { importados: number; repetidos: number; errores: ErrorFila[] };

function Importar({ onCerrar }: { onCerrar: () => void }) {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [resumen, setResumen] = useState<Resumen | null>(null);

  function descargarCsv() {
    const url = URL.createObjectURL(new Blob([PLANTILLA_CSV], { type: "text/csv;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: "plantilla_productos.csv" }).click();
    URL.revokeObjectURL(url);
  }

  async function descargarXlsx() {
    const XLSX = await import("xlsx");
    const hoja = XLSX.utils.aoa_to_sheet(PLANTILLA);
    hoja["!cols"] = [{ wch: 28 }, { wch: 10 }, { wch: 8 }, { wch: 16 }];
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, "Productos");
    XLSX.writeFile(libro, "plantilla_productos.xlsx");
  }

  async function subir(archivo: File) {
    setCargando(true);
    setError("");
    setResumen(null);
    try {
      const XLSX = await import("xlsx"); // solo se descarga al importar
      // CSV como texto (UTF-8, conserva ceros a la izquierda del código); Excel como binario
      const libro = /\.csv$/i.test(archivo.name)
        ? XLSX.read(await archivo.text(), { type: "string", raw: true })
        : XLSX.read(await archivo.arrayBuffer());
      const hoja = libro.Sheets[libro.SheetNames[0]];
      const filas = hoja ? XLSX.utils.sheet_to_json<Record<string, unknown>>(hoja, { defval: "" }) : [];
      if (filas.length > MAX_FILAS) {
        setError(
          `Tu archivo tiene ${filas.length.toLocaleString("es-PE")} filas y el máximo es ${MAX_FILAS.toLocaleString("es-PE")} por carga. Divídelo en varios archivos y súbelos uno por uno.`,
        );
        return;
      }
      const r = await importarProductos(filas);
      if (r.ok) setResumen(r);
      else setError(r.error);
    } catch (e) {
      console.error("importar:", e);
      setError("No se pudo leer el archivo. Usa la plantilla en formato .csv o .xlsx.");
    } finally {
      setCargando(false);
    }
  }

  const fallaron = resumen ? resumen.errores.length + resumen.repetidos : 0;

  return (
    <Dialogo titulo="Importar productos" onCerrar={onCerrar}>
      {resumen ? (
        <div className="flex flex-col gap-4">
          <p className={`rounded-xl p-4 text-lg font-semibold ${fallaron ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-800"}`}>
            Se importaron {resumen.importados} {resumen.importados === 1 ? "producto" : "productos"} correctamente
            {fallaron > 0 && `, ${fallaron} ${fallaron === 1 ? "falló" : "fallaron"} por errores`}.
          </p>
          {(resumen.errores.length > 0 || resumen.repetidos > 0) && (
            <ul className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 text-sm">
              {resumen.repetidos > 0 && (
                <li className="border-b border-slate-100 px-3 py-2">
                  {resumen.repetidos} con código de barras que ya existe en tu bodega o repetido en el archivo
                </li>
              )}
              {resumen.errores.map((e) => (
                <li key={e.fila} className="border-b border-slate-100 px-3 py-2 last:border-0">
                  <b className="tabular-nums">Fila {e.fila}:</b> {e.motivo}
                </li>
              ))}
            </ul>
          )}
          <button onClick={onCerrar} className="h-14 rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm hover:bg-indigo-700">
            Listo
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-slate-600">
            Columnas: <b>nombre</b>, <b>precio</b>, <b>stock</b> y <b>codigo_barras</b> (opcional). La primera fila debe ser el encabezado.
          </p>
          <div className="flex flex-col gap-2">
            <span className="font-semibold">Plantilla de ejemplo</span>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={descargarXlsx} className="h-12 rounded-xl border border-slate-300 font-semibold hover:bg-slate-50">
                ⬇️ Excel (.xlsx)
              </button>
              <button onClick={descargarCsv} className="h-12 rounded-xl border border-slate-300 font-semibold hover:bg-slate-50">
                ⬇️ CSV
              </button>
            </div>
          </div>
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <b>Ojo:</b> si abres el CSV en Excel y todo aparece en una sola columna, guárdalo como{" "}
            <b>“CSV delimitado por comas”</b>. O usa la plantilla de Excel (.xlsx) y te evitas el problema.
          </p>
          <label
            className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50 p-6 text-center font-semibold text-indigo-900 hover:bg-indigo-100 focus-within:ring-4 focus-within:ring-indigo-100 ${cargando ? "pointer-events-none opacity-50" : ""}`}
          >
            {cargando ? "Importando…" : "Elige tu archivo .csv o .xlsx"}
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              className="sr-only"
              disabled={cargando}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = ""; // permite volver a subir el mismo archivo corregido
                if (f) subir(f);
              }}
            />
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 font-semibold text-red-700">
              {error}
            </p>
          )}
        </div>
      )}
    </Dialogo>
  );
}

function Reabastecer({
  p,
  guardando,
  onCerrar,
  onSumar,
}: {
  p: Producto;
  guardando: boolean;
  onCerrar: () => void;
  onSumar: (n: number) => void;
}) {
  const [cantidad, setCantidad] = useState("");
  const n = Number(cantidad);
  const valido = Number.isInteger(n) && n > 0;

  return (
    <Dialogo titulo="Reabastecer" onCerrar={onCerrar}>
      <p className="text-lg">
        <b>{p.nombre}</b> · ahora hay <b className="tabular-nums">{p.stock}</b> und.
      </p>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (valido) onSumar(n);
        }}
      >
        <label className="flex flex-col gap-1.5 font-semibold">
          ¿Cuántas unidades llegaron?
          <input
            autoFocus
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            placeholder="0"
            className={`${campo} h-16 text-3xl font-black tabular-nums`}
          />
        </label>
        <div className="grid grid-cols-4 gap-2">
          {[6, 12, 24, 50].map((x) => (
            <button
              key={x}
              type="button"
              onClick={() => setCantidad(String(x))}
              className="h-12 rounded-xl border border-slate-300 font-bold tabular-nums hover:bg-slate-50"
            >
              +{x}
            </button>
          ))}
        </div>
        <button
          disabled={guardando || !valido}
          className="h-14 rounded-xl bg-emerald-700 text-lg font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-40"
        >
          {guardando ? "Guardando…" : valido ? `Sumar ${n} · quedará en ${p.stock + n}` : "Sumar al stock"}
        </button>
      </form>
    </Dialogo>
  );
}
