"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, FileText, Package, PanelLeftClose, PanelLeftOpen, Settings, ShoppingCart, Users } from "lucide-react";

export function Sidebar({ esDueno }: { esDueno: boolean }) {
  const [abierto, setAbierto] = useState(true); // solo aplica en pantallas grandes; en chicas siempre íconos
  const ruta = usePathname();
  const items: { href: string; label: string; Icono: typeof Package; tambien?: string }[] = [
    { href: "/caja", label: "Caja", Icono: ShoppingCart },
    ...(esDueno
      ? [
          { href: "/dashboard", label: "Dashboard", Icono: BarChart3 },
          { href: "/reportes", label: "Reportes", Icono: FileText },
          { href: "/inventario", label: "Inventario", Icono: Package, tambien: "/productos" },
          { href: "/vendedores", label: "Vendedores", Icono: Users },
          { href: "/configuracion", label: "Configuración", Icono: Settings },
        ]
      : []),
  ];
  const conTexto = abierto ? "lg:inline" : "";

  return (
    <nav
      aria-label="Principal"
      className={`flex w-16 shrink-0 flex-col gap-1 bg-slate-900 print:hidden p-2 text-slate-300 transition-[width] duration-200 ease-out ${
        abierto ? "lg:w-56" : ""
      }`}
    >
      <div className="mb-4 flex h-12 items-center gap-3 px-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500 text-lg font-black text-white">
          K
        </span>
        <span className={`hidden text-xl font-black tracking-tight text-white ${conTexto}`}>Kusa</span>
      </div>
      {items.map(({ href, label, Icono, tambien }) => {
        const activo = ruta.startsWith(href) || (!!tambien && ruta.startsWith(tambien));
        return (
          <Link
            key={href}
            href={href}
            title={label}
            aria-current={activo ? "page" : undefined}
            className={`flex h-12 items-center gap-3 rounded-xl px-3 text-base font-semibold transition-colors ${
              activo ? "bg-indigo-600 text-white shadow-sm" : "hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Icono className="h-6 w-6 shrink-0" aria-hidden />
            <span className={`hidden ${conTexto}`}>{label}</span>
          </Link>
        );
      })}
      <button
        onClick={() => setAbierto((a) => !a)}
        aria-label={abierto ? "Contraer menú" : "Expandir menú"}
        className="mt-auto hidden h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold hover:bg-slate-800 hover:text-white lg:flex"
      >
        {abierto ? <PanelLeftClose className="h-6 w-6 shrink-0" aria-hidden /> : <PanelLeftOpen className="h-6 w-6 shrink-0" aria-hidden />}
        <span className={`hidden ${conTexto}`}>Contraer</span>
      </button>
    </nav>
  );
}
