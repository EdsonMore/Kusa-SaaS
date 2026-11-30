// Validación pura de la importación de productos (sin BD: se prueba con scripts/probar-importar.mjs).

export const MAX_FILAS = 5000;

// Código de barras como texto: en Excel no se vuelve 7.75E+12 ni pierde ceros a la izquierda
export const PLANTILLA: (string | number)[][] = [
  ["nombre", "precio", "stock", "codigo_barras"],
  ["Inca Kola 500 ml", 2.5, 24, "7750182002363"],
  ["Arroz Costeño 1 kg", 4.8, 10, ""],
  ["Galleta Soda, paquete x6", 3.2, 15, "7750885004121"],
];

export const PLANTILLA_CSV =
  "﻿" +
  PLANTILLA.map((f) => f.map((v) => (typeof v === "number" ? v.toFixed(2).replace(/\.00$/, "") : /[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",")).join("\r\n") +
  "\r\n";

export type ProductoImportado = { nombre: string; precio: number; stock: number; codigoBarras: string | null };
export type ErrorFila = { fila: number; motivo: string };

// "Código de Barras " -> "codigo_de_barras"
const clave = (k: string) =>
  k.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase().replace(/\s+/g, "_");

const texto = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

/** Acepta 3.5, "3.50", "3,50" y "S/ 3.50" */
function numero(v: unknown) {
  if (typeof v === "number") return v;
  let s = texto(v).replace(/^s\/\s*/i, "");
  if (!s.includes(".")) s = s.replace(",", ".");
  return s === "" || !/^-?\d+(\.\d+)?$/.test(s) ? NaN : Number(s);
}

/** Valida filas leídas del archivo. `fila` es el número de fila en Excel (la 1 es el encabezado). */
export function validarFilas(filas: Record<string, unknown>[]) {
  const validos: ProductoImportado[] = [];
  const errores: ErrorFila[] = [];

  filas.forEach((original, i) => {
    const f: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(original ?? {})) f[clave(k)] = v;
    const fila = i + 2;
    const nombre = texto(f.nombre);
    const precio = numero(f.precio);
    const stock = numero(f.stock);
    const codigo = texto(f.codigo_barras ?? f.codigo_de_barras ?? f.codigo);

    if (!nombre && texto(f.precio) === "" && texto(f.stock) === "" && !codigo) return; // fila vacía: se ignora
    const motivo =
      !nombre ? "Falta el nombre"
      : nombre.length > 120 ? "El nombre es muy largo (máx. 120)"
      : texto(f.precio) === "" ? "Falta el precio"
      : !Number.isFinite(precio) ? "El precio no es un número"
      : precio < 0 ? "El precio no puede ser negativo"
      : precio > 99_999_999 ? "El precio es demasiado alto"
      : texto(f.stock) === "" ? "Falta el stock"
      : !Number.isInteger(stock) ? "El stock debe ser un número entero"
      : stock < 0 ? "El stock no puede ser negativo"
      : stock > 1_000_000 ? "El stock es demasiado alto"
      : codigo.length > 64 ? "El código de barras es muy largo"
      : null;

    if (motivo) errores.push({ fila, motivo });
    else validos.push({ nombre, precio: Math.round(precio * 100) / 100, stock, codigoBarras: codigo || null });
  });

  return { validos, errores };
}
