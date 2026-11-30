"use client";

// Piezas de formulario con el estilo de la app (slate + índigo, alto contraste, controles grandes).
import { useFormStatus } from "react-dom";
import { AlertCircle } from "lucide-react";

/** Pantalla de acceso (login / registro): panel de marca + tarjeta con el formulario. */
export function Pantalla({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-slate-50 text-slate-900 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="hidden flex-col justify-between bg-slate-900 p-12 text-white lg:flex">
        <Marca grande />
        <div className="flex flex-col gap-4">
          <p className="text-4xl font-black leading-tight tracking-tight">La caja de tu bodega, ordenada.</p>
          <p className="max-w-sm text-lg text-slate-300">Vende, cobra con vuelto exacto y cierra tu caja en un toque.</p>
        </div>
        <p className="text-sm text-slate-400">Hecho para bodegas del Perú</p>
      </aside>
      <div className="flex items-center justify-center p-4 sm:p-8">
        <div className="flex w-full max-w-md flex-col gap-6">
          <div className="lg:hidden">
            <Marca />
          </div>
          <div className="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.08)] sm:p-8">
            <div>
              <h1 className="text-3xl font-black tracking-tight">{titulo}</h1>
              {subtitulo && <p className="mt-1 text-slate-500">{subtitulo}</p>}
            </div>
            {children}
          </div>
          <EnlacesLegales />
        </div>
      </div>
    </main>
  );
}

/** Términos y Privacidad: footer del login/registro y de Configuración. */
export function EnlacesLegales() {
  const estilo = "underline-offset-4 hover:text-slate-900 hover:underline";
  return (
    <p className="flex justify-center gap-4 text-sm text-slate-500">
      <a href="/terminos" className={estilo}>
        Términos y Condiciones
      </a>
      <span aria-hidden>·</span>
      <a href="/privacidad" className={estilo}>
        Política de Privacidad
      </a>
    </p>
  );
}

function Marca({ grande }: { grande?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span
        className={`flex items-center justify-center rounded-xl bg-indigo-500 font-black text-white ${
          grande ? "h-12 w-12 text-2xl" : "h-10 w-10 text-xl"
        }`}
      >
        K
      </span>
      <span className={`font-black tracking-tight ${grande ? "text-3xl" : "text-2xl"}`}>Kusa</span>
    </span>
  );
}

export const estiloCampo =
  "h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-lg shadow-sm transition placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100";

export function Campo(props: {
  label: string;
  name: string;
  type?: string;
  minLength?: number;
  min?: number;
  step?: string;
  opcional?: boolean;
  autoComplete?: string;
  placeholder?: string;
  ayuda?: string;
  defaultValue?: string;
  maxLength?: number;
  pattern?: string;
  inputMode?: "numeric";
}) {
  return (
    <label className="flex flex-col gap-1.5 font-semibold text-slate-800">
      <span>
        {props.label}
        {props.opcional && <span className="font-normal text-slate-500"> (opcional)</span>}
      </span>
      <input
        name={props.name}
        type={props.type ?? "text"}
        minLength={props.minLength}
        min={props.min}
        step={props.step}
        required={!props.opcional}
        autoComplete={props.autoComplete}
        placeholder={props.placeholder}
        defaultValue={props.defaultValue}
        maxLength={props.maxLength}
        pattern={props.pattern}
        inputMode={props.inputMode ?? (props.type === "number" ? "decimal" : undefined)}
        className={`${estiloCampo} font-normal`}
      />
      {props.ayuda && <span className="text-sm font-normal text-slate-500">{props.ayuda}</span>}
    </label>
  );
}

/** Botón principal del formulario; muestra el estado mientras la acción del servidor trabaja. */
export function Boton({ children, cargando }: { children: React.ReactNode; cargando?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="h-14 rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-60"
    >
      {pending ? (cargando ?? "Un momento…") : children}
    </button>
  );
}

export function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 font-semibold text-red-800">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
