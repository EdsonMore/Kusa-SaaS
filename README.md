# Kusa · La caja de tu bodega, ordenada

**Kusa** es un SaaS de punto de venta e inventario pensado para bodegas y pequeños comercios del Perú. Funciona en celular, tablet y PC: vende con lector de código de barras o la cámara, cobra con vuelto exacto, emite boleta o factura con IGV desglosado y cierra tu caja en un toque.

Cada bodega es un *tenant* aislado a nivel de base de datos (Row Level Security de PostgreSQL), con roles de **dueño** y **vendedor**.

---

## Funcionalidades

| Módulo | Qué hace |
| --- | --- |
| **Caja (POS)** | Búsqueda por nombre o código, escáner por cámara o lector USB, teclado de cantidades, cobro en efectivo (con vuelto), Yape, Plin o tarjeta. |
| **Boleta / Factura** | Datos opcionales del cliente: sin datos sale *Cliente: Varios*; con DNI (8 dígitos) boleta **B001**; con RUC (11 dígitos) y razón social, factura **F001**. Numeración correlativa por serie y bodega. Formato para impresora térmica de 80 mm. |
| **IGV 18%** | Los precios de la caja ya incluyen IGV; el comprobante desglosa *Subtotal*, *IGV (18%)* y *Total*. La BD calcula y guarda el IGV de cada venta. |
| **Inventario** | Alta, edición, reabastecimiento, activar/desactivar y alertas de stock bajo. |
| **Importación masiva** | Excel/CSV con plantilla descargable (hasta 5 000 productos por carga). |
| **Escanear lista (OCR)** | Foto del cuaderno con la cámara, imagen o PDF del proveedor. El texto se extrae en el navegador (pdf.js y Tesseract.js, también para PDF escaneados) y se muestra en una tabla editable para confirmar antes de importar. |
| **Dashboard y reportes** | Ventas por periodo, método de pago y producto; exportación CSV; cierre de caja imprimible. |
| **Vendedores** | El dueño crea cuentas de vendedor; cada vendedor solo ve sus ventas del día. |
| **Legal** | Registro con aceptación obligatoria de [Términos](app/terminos/page.tsx) y [Privacidad](app/privacidad/page.tsx) (Ley N.° 29733). |

## Tecnologías

- **[Next.js 16](https://nextjs.org)** (App Router, Server Actions, React 19) + **TypeScript**
- **[Prisma 7](https://www.prisma.io)** con adaptador `@prisma/adapter-pg`
- **PostgreSQL**: RLS por bodega, triggers que fijan precios, totales, IGV, vuelto y numeración (el navegador nunca decide montos)
- **[Auth.js](https://authjs.dev)** (credenciales + bcrypt, sesión JWT)
- **Tailwind CSS** + componentes estilo shadcn/ui, íconos Lucide
- **Recharts** (gráficos), **SheetJS** (Excel), **ZXing** (códigos de barras), **pdf.js** y **Tesseract.js** (OCR)

## Instalación local

### Requisitos

- Node.js **23.6 o superior** (los scripts de prueba importan `.ts` directamente)
- PostgreSQL **15 o superior**

### Pasos

```bash
# 1. Clonar e instalar
git clone https://github.com/EdsonMore/Kusa-SaaS.git
cd Kusa-SaaS
npm install

# 2. Crear la base de datos
createdb kusa            # o: psql -c "create database kusa"

# 3. Variables de entorno
cp .env.example .env     # completa DATABASE_URL y AUTH_SECRET (npx auth secret)

# 4. Migraciones (crean tablas, el rol kusa_app, RLS y triggers) y cliente de Prisma
npx prisma migrate deploy
npx prisma generate

# 5. Levantar
npm run dev
```

Abre <http://localhost:3000/register>, crea tu bodega y empieza a vender.

> **Producción:** la primera migración crea el rol `kusa_app` con una contraseña de desarrollo. En producción crea ese rol fuera de la migración con una contraseña secreta y actualiza `APP_DATABASE_URL`.

### Pruebas

Scripts sin framework, con `assert`. Los que usan la BD trabajan dentro de una transacción que se deshace:

```bash
node scripts/probar-importar.mjs      # validación de Excel/CSV y lectura de listas por OCR/PDF
node scripts/probar-reportes.mjs      # rangos de fechas y CSV
node scripts/probar-cliente-igv.mjs   # IGV, cliente, serie boleta/factura (BD)
node scripts/probar-boleta.mjs        # numeración correlativa (BD)
node scripts/probar-vuelto.mjs        # vuelto y productos inactivos (BD)
node scripts/probar-vendedores.mjs    # alta de vendedores y permisos (BD)
node scripts/probar-configuracion.mjs # datos de la bodega (BD)
```

## Estructura

```
app/            Rutas (caja, inventario, dashboard, reportes, boleta, vendedores, configuracion, legales)
components/     UI compartida (shell, sidebar, diálogos, escáner)
lib/            Prisma (db.ts), lógica pura de reportes e importación
prisma/         schema.prisma y migraciones SQL (incluye RLS y triggers escritos a mano)
scripts/        Pruebas
```

## Aviso

Los comprobantes que genera Kusa son representaciones impresas internas y **aún no se envían a SUNAT**. Para emitir comprobantes electrónicos válidos se requiere integrar un OSE/PSE.
