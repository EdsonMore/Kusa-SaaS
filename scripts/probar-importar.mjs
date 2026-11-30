// Prueba la validación de la importación. Uso: node scripts/probar-importar.mjs  (Node 23.6+ lee .ts)
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { PLANTILLA, PLANTILLA_CSV, leerLineasTexto, validarFilas } from "../lib/importar.ts";

// La plantilla se lee igual que en el navegador y pasa sin errores
const libro = XLSX.read(PLANTILLA_CSV, { type: "string", raw: true });
const plantilla = validarFilas(XLSX.utils.sheet_to_json(libro.Sheets[libro.SheetNames[0]], { defval: "" }));
assert.deepEqual(plantilla.errores, []);
assert.equal(plantilla.validos.length, 3);
assert.deepEqual(plantilla.validos[0], { nombre: "Inca Kola 500 ml", precio: 2.5, stock: 24, codigoBarras: "7750182002363" });
assert.equal(plantilla.validos[1].codigoBarras, null);
assert.equal(plantilla.validos[2].nombre, "Galleta Soda, paquete x6");

// La plantilla .xlsx (escrita y leída de vuelta como en el navegador) da lo mismo que la CSV
const xlsx = XLSX.read(XLSX.write({ SheetNames: ["P"], Sheets: { P: XLSX.utils.aoa_to_sheet(PLANTILLA) } }, { type: "buffer", bookType: "xlsx" }));
assert.deepEqual(validarFilas(XLSX.utils.sheet_to_json(xlsx.Sheets.P, { defval: "" })), plantilla);

const r = validarFilas([
  { " Nombre ": "Leche", Precio: "3,50", Stock: 6, "Código de barras": "0012" }, // encabezados con tildes/espacios, coma decimal
  { nombre: "", precio: 1, stock: 1 },
  { nombre: "Pan", precio: -1, stock: 1 },
  { nombre: "Azúcar", precio: "abc", stock: 1 },
  { nombre: "Sal", precio: 1, stock: "" },
  { nombre: "Fideos", precio: 1, stock: 2.5 },
  { nombre: "", precio: "", stock: "", codigo_barras: "" }, // fila vacía: se ignora
  { nombre: "Atún", precio: "S/ 6.90", stock: 0 },
]);
assert.deepEqual(r.validos, [
  { nombre: "Leche", precio: 3.5, stock: 6, codigoBarras: "0012" },
  { nombre: "Atún", precio: 6.9, stock: 0, codigoBarras: null },
]);
assert.deepEqual(r.errores, [
  { fila: 3, motivo: "Falta el nombre" },
  { fila: 4, motivo: "El precio no puede ser negativo" },
  { fila: 5, motivo: "El precio no es un número" },
  { fila: 6, motivo: "Falta el stock" },
  { fila: 7, motivo: "El stock debe ser un número entero" },
]);
// Texto de PDF / OCR → filas
const texto = `LISTA DE PRECIOS - DISTRIBUIDORA
Producto   Cant.  Precio
Inca Kola 500 ml  24  S/ 2.50
7750182002363 | Coca Cola 1 L | 12 | 4,20
24 Galleta Soda x6 3.20
Arroz Costeño 1 kg  4.80
--------
TOTAL  45.00
123 456`;
const leidas = leerLineasTexto(texto);
assert.deepEqual(leidas, [
  { nombre: "Inca Kola 500 ml", precio: "2.50", stock: "24", codigo_barras: "" },
  { nombre: "Coca Cola 1 L", precio: "4,20", stock: "12", codigo_barras: "7750182002363" },
  { nombre: "Galleta Soda x6", precio: "3.20", stock: "24", codigo_barras: "" },
  { nombre: "Arroz Costeño 1 kg", precio: "4.80", stock: "0", codigo_barras: "" },
]);
// y pasan la misma validación que el Excel
assert.equal(validarFilas(leidas).errores.length, 0);
assert.equal(validarFilas(leidas).validos[1].precio, 4.2);
console.log("OK: importar");
