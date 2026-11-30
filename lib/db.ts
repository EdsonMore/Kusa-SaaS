import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

// Singleton: evita abrir conexiones nuevas en cada hot-reload de `next dev`
const g = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  g.prisma ??
  new PrismaClient({
    // TimeZone=UTC: el adaptador manda las fechas que genera Prisma (p. ej. createdAt) sin zona horaria;
    // con la sesión en hora local (-05) Postgres las guardaba 5 horas en el futuro.
    adapter: new PrismaPg({ connectionString: process.env.APP_DATABASE_URL!, options: "-c TimeZone=UTC" }),
  });

if (process.env.NODE_ENV !== "production") g.prisma = prisma;

/** Ejecuta consultas como `userId` para que apliquen las políticas RLS. */
export function comoUsuario<T>(
  userId: string,
  fn: (tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]) => Promise<T>,
) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`select set_config('app.user_id', ${userId}, true)`;
    return fn(tx);
  });
}
