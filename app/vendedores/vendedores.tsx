"use client";

import { useEffect, useState, useTransition } from "react";
import { Eye, EyeOff, UserPlus, X } from "lucide-react";
import { Dialogo, campo } from "@/components/dialogo";
import { crearVendedor } from "./acciones";

type Usuario = { id: string; nombre: string; email: string; rol: string; desde: string };

export function Vendedores({ usuarios, yo }: { usuarios: Usuario[]; yo: string }) {
  const [creando, setCreando] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const vendedores = usuarios.filter((u) => u.rol === "Vendedor").length;

  useEffect(() => {
    if (!aviso?.ok) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black">Vendedores</h1>
            <p className="text-slate-500">
              {vendedores} {vendedores === 1 ? "vendedor" : "vendedores"} en tu bodega
            </p>
          </div>
          <button
            onClick={() => setCreando(true)}
            className="flex h-12 items-center gap-2 rounded-xl bg-indigo-600 px-4 font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <UserPlus className="h-5 w-5" aria-hidden /> Nuevo vendedor
          </button>
        </header>

        <ul className="flex flex-col gap-2" aria-label="Usuarios de la bodega">
          {usuarios.map((u) => (
            <li key={u.id} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <span
                aria-hidden
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-bold uppercase ${
                  u.rol === "Dueño" ? "bg-indigo-600 text-white" : "bg-indigo-100 text-indigo-700"
                }`}
              >
                {u.nombre[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {u.nombre}
                  {u.id === yo && <span className="ml-2 text-sm font-normal text-slate-500">(tú)</span>}
                </p>
                <p className="truncate text-sm text-slate-500">{u.email} · desde el {u.desde}</p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                  u.rol === "Dueño" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {u.rol}
              </span>
            </li>
          ))}
        </ul>
        {vendedores === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-slate-500">
            Aún no tienes vendedores. Crea uno para que pueda usar la caja con su propia cuenta.
          </p>
        )}
      </div>

      {creando && (
        <NuevoVendedor
          onCerrar={() => setCreando(false)}
          onCreado={(nombre) => {
            setCreando(false);
            setAviso({ ok: true, texto: `${nombre} ya puede entrar a la caja` });
          }}
          onError={(texto) => setAviso({ ok: false, texto })}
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

function NuevoVendedor({
  onCerrar,
  onCreado,
  onError,
}: {
  onCerrar: () => void;
  onCreado: (nombre: string) => void;
  onError: (texto: string) => void;
}) {
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ver, setVer] = useState(false);
  const [guardando, startTransition] = useTransition();

  return (
    <Dialogo titulo="Nuevo vendedor" onCerrar={onCerrar}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const r = await crearVendedor({ nombre, email, password });
            if (r.ok) onCreado(nombre.trim());
            else onError(r.error);
          });
        }}
      >
        <label className="flex flex-col gap-1.5 font-semibold">
          Nombre
          <input
            required
            autoFocus
            maxLength={60}
            autoComplete="off"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Luis Quispe"
            className={campo}
          />
        </label>
        <label className="flex flex-col gap-1.5 font-semibold">
          Correo
          <input
            required
            type="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={campo}
          />
        </label>
        <div className="flex flex-col gap-1.5 font-semibold">
          <label htmlFor="password-vendedor">Contraseña</label>
          <div className="relative">
            <input
              id="password-vendedor"
              required
              minLength={8}
              type={ver ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${campo} pr-14`}
            />
            <button
              type="button"
              onClick={() => setVer((v) => !v)}
              aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            >
              {ver ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
            </button>
          </div>
          <span className="text-sm font-normal text-slate-500">Mínimo 8 caracteres. Entrégasela al vendedor.</span>
        </div>
        <button
          disabled={guardando}
          className="mt-1 h-14 rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40"
        >
          {guardando ? "Creando…" : "Crear vendedor"}
        </button>
      </form>
    </Dialogo>
  );
}
