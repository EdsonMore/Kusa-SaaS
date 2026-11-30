"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  Banknote,
  Check,
  ChevronUp,
  CreditCard,
  Delete,
  Lock,
  PackageOpen,
  FileText,
  ScanBarcode,
  Search,
  ShoppingCart,
  Smartphone,
  X,
} from "lucide-react";
import { Escaner } from "@/components/escaner";
import { cobrar } from "./acciones";

type Producto = { id: string; nombre: string; codigoBarras: string | null; precio: number; stock: number };
type Linea = Producto & { cantidad: number };

const METODOS = [
  { id: "efectivo", label: "Efectivo", Icono: Banknote, color: "bg-emerald-700 hover:bg-emerald-800" },
  { id: "yape", label: "Yape", Icono: Smartphone, color: "bg-purple-800 hover:bg-purple-900" },
  { id: "plin", label: "Plin", Icono: Smartphone, color: "bg-cyan-700 hover:bg-cyan-800" },
  { id: "tarjeta", label: "Tarjeta", Icono: CreditCard, color: "bg-slate-800 hover:bg-slate-900" },
] as const;

const soles = (n: number) => `S/ ${n.toFixed(2)}`;

export function Caja({ productos }: { productos: Producto[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [carrito, setCarrito] = useState<Linea[]>([]);
  const [sel, setSel] = useState<string | null>(null); // línea que edita el teclado
  const [entrada, setEntrada] = useState(""); // lo tecleado en el teclado
  const [eligiendoPago, setEligiendoPago] = useState(false);
  const [escaneando, setEscaneando] = useState(false);
  const [recibido, setRecibido] = useState<string | null>(null); // null = aún eligiendo método
  const [cliente, setCliente] = useState({ nombre: "", doc: "" }); // vacío = "Cliente: Varios"
  const [hoja, setHoja] = useState(false); // carrito abierto (solo celular)
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [exito, setExito] = useState<{ id: string; boleta: string; total: number; vuelto: number | null } | null>(null);
  const [guardando, startTransition] = useTransition();
  const arrastre = useRef<{ y: number; movio: boolean }>({ y: 0, movio: false });

  const q = busqueda.trim().toLowerCase();
  const lista = productos.filter((p) => p.nombre.toLowerCase().includes(q) || p.codigoBarras?.includes(q));
  const total = carrito.reduce((s, l) => s + l.precio * l.cantidad, 0);
  const unidades = carrito.reduce((s, l) => s + l.cantidad, 0);
  const lineaSel = carrito.find((l) => l.id === sel);
  const vuelto = Math.round((Number(recibido) - total) * 100) / 100; // en céntimos exactos
  const factura = cliente.doc.length === 11;
  const errorCliente =
    cliente.doc && !/^(\d{8}|\d{11})$/.test(cliente.doc)
      ? "El DNI tiene 8 dígitos y el RUC 11"
      : factura && !cliente.nombre.trim()
        ? "Para factura escribe la razón social"
        : "";

  // Los avisos de éxito se van solos; los errores se quedan hasta cerrarlos
  useEffect(() => {
    if (!aviso?.ok) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  function agregar(p: Producto) {
    setAviso(null);
    setCarrito((c) =>
      c.some((l) => l.id === p.id)
        ? c.map((l) => (l.id === p.id ? { ...l, cantidad: l.cantidad + 1 } : l))
        : [...c, { ...p, cantidad: 1 }],
    );
    setSel(null);
    setEntrada("");
  }

  function tecla(t: string) {
    if (!lineaSel) return;
    if (t === "listo") return setSel(null);
    const nueva = t === "borrar" ? entrada.slice(0, -1) : (entrada + t).replace(/^0+/, "");
    setEntrada(nueva);
    if (nueva) setCarrito((c) => c.map((l) => (l.id === sel ? { ...l, cantidad: Number(nueva) } : l)));
  }

  function quitar(id: string) {
    setCarrito((c) => c.filter((l) => l.id !== id));
    if (sel === id) setSel(null);
  }

  function limpiar() {
    setCarrito([]);
    setSel(null);
    setEntrada("");
  }

  function cerrarPago() {
    setEligiendoPago(false);
    setRecibido(null);
  }

  function pagar(metodo: (typeof METODOS)[number]["id"]) {
    startTransition(async () => {
      const r = await cobrar(
        carrito.map((l) => ({ productoId: l.id, cantidad: l.cantidad })),
        metodo,
        metodo === "efectivo" ? Number(recibido) : undefined,
        cliente,
      );
      cerrarPago();
      if (r.ok) {
        limpiar();
        setCliente({ nombre: "", doc: "" });
        setHoja(false);
        setAviso(null);
        setExito({ id: r.id, boleta: r.boleta, total: r.total, vuelto: metodo === "efectivo" ? r.vuelto : null });
      } else {
        setAviso({ ok: false, texto: r.error });
      }
    });
  }

  return (
    <div className="flex h-full min-h-0">
      {/* Productos */}
      <section className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-6">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              autoFocus
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={(e) => {
                // Lector de código de barras: escribe el código y manda Enter
                if (e.key !== "Enter") return;
                const p =
                  productos.find((x) => x.codigoBarras === busqueda.trim()) ?? (lista.length === 1 ? lista[0] : undefined);
                if (p && p.stock > 0) {
                  agregar(p);
                  setBusqueda("");
                }
              }}
              placeholder="Buscar por nombre o código"
              aria-label="Buscar producto por nombre o código de barras"
              className="h-14 w-full rounded-xl border border-slate-300 bg-white pl-12 pr-4 text-lg shadow-sm transition placeholder:text-slate-500 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
            />
          </div>
          <button
            onClick={() => setEscaneando(true)}
            aria-label="Escanear código con la cámara"
            className="flex h-14 shrink-0 items-center gap-2 rounded-xl bg-slate-900 px-4 text-base font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 sm:px-5"
          >
            <ScanBarcode className="h-6 w-6" aria-hidden />
            <span className="hidden sm:inline">Escanear</span>
          </button>
          <Link
            href="/dashboard/cierre"
            aria-label="Cerrar mi caja"
            title="Cerrar mi caja"
            className="flex h-14 shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-base font-semibold shadow-sm transition-colors hover:bg-slate-50"
          >
            <Lock className="h-5 w-5" aria-hidden />
            <span className="hidden xl:inline">Cerrar mi caja</span>
          </Link>
        </div>

        <div className="-mx-1 grid min-h-0 flex-1 grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] content-start gap-3 overflow-y-auto px-1 pb-28 sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] md:pb-2">
          {lista.map((p) => {
            const enCarrito = carrito.find((l) => l.id === p.id)?.cantidad;
            return (
              <button
                key={p.id}
                onClick={() => agregar(p)}
                disabled={p.stock <= 0}
                className={`relative flex min-h-[7.5rem] flex-col justify-between rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:shadow-none disabled:hover:translate-y-0 ${
                  enCarrito ? "border-indigo-500 ring-1 ring-indigo-500" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <span className={`line-clamp-2 shrink-0 text-base font-semibold leading-snug ${enCarrito ? "pr-8" : ""}`}>{p.nombre}</span>
                <span className="mt-3 flex flex-col">
                  <span className="text-lg font-bold tabular-nums">{soles(p.precio)}</span>
                  <span
                    className={`text-sm font-medium ${
                      p.stock <= 0 ? "text-red-700" : p.stock < 5 ? "text-amber-700" : "text-slate-500"
                    }`}
                  >
                    {p.stock > 0 ? `${p.stock} und.` : "Agotado"}
                  </span>
                </span>
                {enCarrito && (
                  <span className="absolute right-3 top-3 flex h-7 min-w-7 items-center justify-center rounded-full bg-indigo-600 px-2 text-sm font-bold text-white">
                    {enCarrito}
                  </span>
                )}
              </button>
            );
          })}
          {lista.length === 0 && (
            <div className="col-span-full flex flex-col items-center gap-3 py-16 text-center text-slate-500">
              <PackageOpen className="h-12 w-12 text-slate-300" aria-hidden />
              <p className="text-lg">
                {productos.length === 0 ? "Aún no hay productos en tu bodega" : `No hay productos con “${busqueda}”`}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Carrito: columna fija en tablet/PC, hoja deslizable desde abajo en celular */}
      {hoja && <div className="fixed inset-0 z-30 bg-slate-900/40 md:hidden" onClick={() => setHoja(false)} aria-hidden />}
      <aside
        aria-label="Venta actual"
        className={`fixed inset-x-0 bottom-0 z-40 flex h-[85dvh] flex-col rounded-t-3xl bg-white shadow-[0_-8px_30px_rgba(15,23,42,0.15)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:static md:z-auto md:h-auto md:w-80 md:translate-y-0 md:rounded-none md:border-l md:border-slate-200 md:shadow-none lg:w-[26rem] ${
          hoja ? "translate-y-0" : "translate-y-[calc(100%-5rem)]"
        }`}
      >
        <button
          type="button"
          aria-expanded={hoja}
          onPointerDown={(e) => (arrastre.current = { y: e.clientY, movio: false })}
          onPointerUp={(e) => {
            const dy = e.clientY - arrastre.current.y;
            if (Math.abs(dy) < 30) return;
            arrastre.current.movio = true;
            setHoja(dy < 0);
          }}
          onClick={() => {
            if (!arrastre.current.movio) setHoja((h) => !h);
            arrastre.current.movio = false;
          }}
          className="flex h-20 shrink-0 touch-none flex-col justify-center gap-2 px-5 text-left md:pointer-events-none md:h-16 md:border-b md:border-slate-200"
        >
          <span className="mx-auto h-1.5 w-12 rounded-full bg-slate-300 md:hidden" aria-hidden />
          <span className="flex items-center gap-3">
            <ShoppingCart className="h-6 w-6 text-slate-500" aria-hidden />
            <span className="flex-1 whitespace-nowrap text-lg font-bold">
              <span className="hidden md:inline">Venta actual </span>
              <span className="md:ml-1 md:text-base md:font-medium md:text-slate-500">
                {unidades} {unidades === 1 ? "producto" : "productos"}
              </span>
            </span>
            <span className="text-xl font-black tabular-nums md:hidden">{soles(total)}</span>
            <ChevronUp
              className={`h-6 w-6 text-slate-500 transition-transform md:hidden ${hoja ? "rotate-180" : ""}`}
              aria-hidden
            />
          </span>
        </button>

        <ul className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
          {carrito.length === 0 && (
            <li className="flex flex-col items-center gap-3 py-12 text-center text-slate-500">
              <ShoppingCart className="h-10 w-10 text-slate-300" aria-hidden />
              Toca un producto para agregarlo
            </li>
          )}
          {carrito.map((l) => (
            <li key={l.id} className="flex items-center gap-1">
              <button
                onClick={() => {
                  setSel(l.id === sel ? null : l.id);
                  setEntrada("");
                }}
                aria-label={`Cambiar cantidad de ${l.nombre}`}
                className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors ${
                  l.id === sel ? "bg-indigo-50 ring-2 ring-indigo-600" : "hover:bg-slate-50"
                }`}
              >
                <span className="flex h-10 min-w-10 items-center justify-center rounded-lg bg-slate-100 px-2 text-lg font-bold tabular-nums">
                  {l.cantidad}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{l.nombre}</span>
                  <span className={`block text-sm ${l.cantidad > l.stock ? "font-semibold text-red-700" : "text-slate-500"}`}>
                    {l.cantidad > l.stock ? `Solo hay ${l.stock}` : `${soles(l.precio)} c/u`}
                  </span>
                </span>
                <span className="text-lg font-bold tabular-nums">{soles(l.precio * l.cantidad)}</span>
              </button>
              <button
                onClick={() => quitar(l.id)}
                aria-label={`Quitar ${l.nombre}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 flex-col gap-3 border-t border-slate-200 p-4">
          {/* Teclado: solo al elegir una línea del carrito */}
          {lineaSel && (
            <div className="rounded-2xl bg-slate-100 p-3 duration-200 animate-in fade-in slide-in-from-bottom-2">
              <p className="mb-2 flex items-baseline justify-between gap-2 px-1">
                <span className="truncate text-sm font-semibold text-slate-600">{lineaSel.nombre}</span>
                <span className="text-2xl font-black tabular-nums">{entrada || lineaSel.cantidad}</span>
              </p>
              <div className="grid grid-cols-3 gap-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "borrar", "0", "listo"].map((t) => (
                  <button
                    key={t}
                    onClick={() => tecla(t)}
                    aria-label={t === "borrar" ? "Borrar" : t === "listo" ? "Listo" : undefined}
                    className={`flex h-12 items-center justify-center rounded-xl text-xl font-bold shadow-sm transition-colors ${
                      t === "listo" ? "bg-indigo-600 text-white hover:bg-indigo-700" : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    {t === "borrar" ? <Delete className="h-6 w-6" aria-hidden /> : t === "listo" ? "OK" : t}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-semibold text-slate-500">Total</span>
            <span className="text-4xl font-black tabular-nums">{soles(total)}</span>
          </div>
          <div className="grid grid-cols-[1fr_2fr] gap-3">
            <button
              onClick={() => {
                limpiar();
                setAviso(null);
              }}
              disabled={carrito.length === 0}
              className="h-16 rounded-xl border border-red-200 bg-red-50 text-lg font-bold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              onClick={() => setEligiendoPago(true)}
              disabled={carrito.length === 0}
              className="h-16 rounded-xl bg-emerald-700 text-2xl font-bold text-white shadow-sm transition-colors hover:bg-emerald-800 disabled:opacity-40"
            >
              Cobrar
            </button>
          </div>
        </div>
      </aside>

      {/* Aviso flotante */}
      {aviso && (
        <div
          role={aviso.ok ? "status" : "alert"}
          className={`fixed left-1/2 top-4 z-50 flex w-[min(32rem,calc(100%-2rem))] -translate-x-1/2 items-center gap-3 rounded-2xl px-5 py-4 text-lg font-semibold shadow-lg duration-300 animate-in fade-in slide-in-from-top-4 ${
            aviso.ok ? "bg-emerald-700 text-white" : "bg-red-700 text-white"
          }`}
        >
          <span className="flex-1">{aviso.texto}</span>
          <button onClick={() => setAviso(null)} aria-label="Cerrar aviso" className="rounded-lg p-1 hover:bg-white/15">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
      )}

      {escaneando && (
        <Escaner
          onCodigo={(codigo) => {
            setEscaneando(false);
            setBusqueda(codigo);
            const p = productos.find((x) => x.codigoBarras === codigo);
            if (!p) setAviso({ ok: false, texto: `No hay producto con el código ${codigo}` });
            else if (p.stock <= 0) setAviso({ ok: false, texto: `${p.nombre} está agotado` });
            else agregar(p);
          }}
          onCerrar={() => setEscaneando(false)}
        />
      )}

      {/* Modal: cobro exitoso */}
      {exito && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 duration-200 animate-in fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-exito"
          onKeyDown={(e) => e.key === "Escape" && setExito(null)}
        >
          <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl bg-white p-6 text-center shadow-2xl duration-200 animate-in zoom-in-95">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check className="h-9 w-9" strokeWidth={3} aria-hidden />
            </span>
            <div>
              <h2 id="titulo-exito" className="text-2xl font-bold">
                Venta realizada
              </h2>
              <p className="font-mono text-slate-500">Boleta {exito.boleta}</p>
            </div>
            <p className="text-4xl font-black tabular-nums">{soles(exito.total)}</p>
            {exito.vuelto !== null && (
              <div className="w-full rounded-2xl bg-emerald-700 p-3 text-white">
                <div className="text-sm font-bold">VUELTO</div>
                <div className="text-5xl font-black tabular-nums">{soles(exito.vuelto)}</div>
              </div>
            )}
            <div className="grid w-full grid-cols-2 gap-3">
              <a
                href={`/boleta/${exito.id}`}
                target="_blank"
                className="flex h-16 items-center justify-center gap-2 rounded-xl border border-slate-300 text-lg font-bold transition-colors hover:bg-slate-50"
              >
                <FileText className="h-6 w-6" aria-hidden /> Ver Boleta
              </a>
              <button
                autoFocus
                onClick={() => setExito(null)}
                className="h-16 rounded-xl bg-emerald-700 text-lg font-bold text-white shadow-sm transition-colors hover:bg-emerald-800"
              >
                Nueva venta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: método de pago */}
      {eligiendoPago && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 duration-200 animate-in fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-pago"
        >
          <div className="flex w-full max-w-lg flex-col gap-5 rounded-3xl bg-white p-6 shadow-2xl duration-200 animate-in zoom-in-95">
            <h2 id="titulo-pago" className="flex items-baseline justify-between gap-3">
              <span className="text-2xl font-bold">{recibido === null ? "¿Cómo paga?" : "Pago en efectivo"}</span>
              <span className="text-3xl font-black tabular-nums">{soles(total)}</span>
            </h2>
            {recibido === null && (
              <details open={!!(cliente.doc || cliente.nombre)} className="rounded-2xl border border-slate-200 p-3">
                <summary className="cursor-pointer select-none font-semibold text-slate-700">
                  Datos del cliente <span className="font-normal text-slate-500">(opcional · boleta o factura)</span>
                </summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-[10rem_1fr]">
                  <label className="flex flex-col gap-1 text-sm font-semibold">
                    DNI o RUC
                    <input
                      value={cliente.doc}
                      onChange={(e) => setCliente((c) => ({ ...c, doc: e.target.value.replace(/\D/g, "").slice(0, 11) }))}
                      inputMode="numeric"
                      placeholder="8 u 11 dígitos"
                      className="h-12 rounded-xl border border-slate-300 px-3 text-base font-normal tabular-nums focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-semibold">
                    {factura ? "Razón social" : "Nombre del cliente"}
                    <input
                      value={cliente.nombre}
                      onChange={(e) => setCliente((c) => ({ ...c, nombre: e.target.value }))}
                      maxLength={150}
                      placeholder={factura ? "Ej. Comercial Andina S.A.C." : "Varios"}
                      className="h-12 rounded-xl border border-slate-300 px-3 text-base font-normal focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
                    />
                  </label>
                </div>
                <p className={`mt-2 text-sm ${errorCliente ? "font-semibold text-red-700" : "text-slate-500"}`} aria-live="polite">
                  {errorCliente || (factura ? "Se emitirá FACTURA (serie F001)" : "Se emitirá BOLETA (serie B001)")}
                </p>
              </details>
            )}
            {recibido === null ? (
              <div className="grid grid-cols-2 gap-3">
                {METODOS.map(({ id, label, Icono, color }) => (
                  <button
                    key={id}
                    onClick={() => (id === "efectivo" ? setRecibido("") : pagar(id))}
                    disabled={guardando || !!errorCliente}
                    className={`flex h-24 flex-col items-center justify-center gap-1 rounded-2xl text-xl font-bold text-white shadow-sm transition-colors disabled:opacity-40 ${color}`}
                  >
                    <Icono className="h-7 w-7" aria-hidden />
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <form
                className="flex flex-col gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (recibido && vuelto >= 0) pagar("efectivo");
                }}
              >
                <label className="flex flex-col gap-2 text-lg font-semibold">
                  ¿Con cuánto paga el cliente?
                  <input
                    autoFocus
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={recibido}
                    onChange={(e) => setRecibido(e.target.value)}
                    placeholder="0.00"
                    className="h-20 rounded-2xl border border-slate-300 px-5 text-4xl font-black tabular-nums shadow-sm focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
                  />
                </label>
                <div
                  aria-live="polite"
                  className={`rounded-2xl p-4 text-center text-white transition-colors ${
                    !recibido ? "bg-slate-400" : vuelto >= 0 ? "bg-emerald-700" : "bg-red-700"
                  }`}
                >
                  <div className="text-lg font-bold">{recibido && vuelto < 0 ? "FALTA" : "VUELTO"}</div>
                  <div className="text-6xl font-black tabular-nums">{soles(recibido ? Math.abs(vuelto) : 0)}</div>
                </div>
                <button
                  disabled={guardando || !recibido || vuelto < 0}
                  className="h-16 rounded-xl bg-emerald-700 text-2xl font-bold text-white shadow-sm transition-colors hover:bg-emerald-800 disabled:opacity-40"
                >
                  Cobrar
                </button>
              </form>
            )}
            <p className="text-center text-lg font-semibold" aria-live="polite">
              {guardando ? "Guardando venta…" : ""}
            </p>
            <button
              onClick={() => (recibido === null ? cerrarPago() : setRecibido(null))}
              disabled={guardando}
              className="h-14 rounded-xl border border-slate-300 text-lg font-semibold transition-colors hover:bg-slate-50 disabled:opacity-40"
            >
              Volver
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
