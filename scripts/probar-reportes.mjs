// Prueba las funciones puras de reportes. Uso: node scripts/probar-reportes.mjs  (Node 23.6+ lee .ts)
import assert from "node:assert/strict";
import { calcularRango, filaCsv, hoyLima, numeroBoleta, textoQrSunat } from "../lib/reportes.ts";

const hoy = "2026-11-30"; // lunes
assert.deepEqual(calcularRango("hoy", null, null, hoy), { periodo: "hoy", desde: hoy, hasta: hoy });
assert.deepEqual(calcularRango("ayer", null, null, hoy), { periodo: "ayer", desde: "2026-11-29", hasta: "2026-11-29" });
assert.deepEqual(calcularRango("semana", null, null, hoy), { periodo: "semana", desde: hoy, hasta: hoy }); // lunes
assert.deepEqual(calcularRango("semana", null, null, "2026-12-06"), { periodo: "semana", desde: hoy, hasta: "2026-12-06" }); // domingo
assert.deepEqual(calcularRango("mes", null, null, hoy), { periodo: "mes", desde: "2026-11-01", hasta: hoy });
assert.deepEqual(calcularRango("ayer", null, null, "2026-03-01"), { periodo: "ayer", desde: "2026-02-28", hasta: "2026-02-28" });
assert.deepEqual(calcularRango("rango", "2026-11-20", "2026-11-10", hoy), { periodo: "rango", desde: "2026-11-10", hasta: "2026-11-20" });
assert.deepEqual(calcularRango("rango", "2026-02-31", "basura", hoy), { periodo: "rango", desde: hoy, hasta: hoy });
assert.deepEqual(calcularRango("xyz", null, null, hoy).periodo, "hoy");

assert.equal(hoyLima(new Date("2026-12-01T03:00:00Z")), "2026-11-30"); // 10 p. m. en Lima: aún es 30
assert.equal(numeroBoleta({ serie: "B001", correlativo: 12 }), "B001-00000012");
assert.equal(filaCsv(["a,b", 'di "hola"', null, 3.5]), '"a,b","di ""hola""","","3.5"');
assert.equal(filaCsv(["=HYPERLINK(1)"]), `"'=HYPERLINK(1)"`); // sin fórmulas en Excel
const qr = { ruc: "20123456789", serie: "B001", correlativo: 12, igv: 1.53, total: 10, fechaIso: "2026-11-30", resumen: "abc" };
assert.equal(textoQrSunat({ ...qr, clienteDoc: null }), "20123456789|03|B001|00000012|1.53|10.00|2026-11-30|-|-|abc|");
assert.equal(textoQrSunat({ ...qr, clienteDoc: "12345678" }).split("|").slice(7, 9).join(), "1,12345678");
assert.equal(textoQrSunat({ ...qr, clienteDoc: "20999999991" }).split("|").slice(1, 2)[0], "01"); // RUC → factura
console.log("OK: reportes");
