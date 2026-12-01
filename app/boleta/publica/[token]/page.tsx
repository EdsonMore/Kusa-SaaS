import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaBoleta, UUID, cargarBoleta } from "../../ticket";

// Enlace que se manda al cliente (WhatsApp): sin sesión, solo con el token. Que no lo indexen buscadores.
export const metadata: Metadata = { title: "Boleta electrónica", robots: { index: false, follow: false } };

export const instant = false;
export default async function BoletaPublica({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!UUID.test(token)) notFound();
  const venta = await cargarBoleta(token);
  if (!venta) notFound();
  return <PaginaBoleta venta={venta} token={token} />;
}
