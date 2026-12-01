import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

type Rol = "dueño" | "vendedor";

declare module "next-auth" {
  interface User {
    tenantId: string;
    rol: Rol;
  }
  interface Session {
    user: { id: string; tenantId: string; rol: Rol } & DefaultSession["user"];
  }
}

const RUTAS_PUBLICAS = ["/login", "/register"];
const RUTAS_LEGALES = ["/terminos", "/privacidad"]; // visibles con o sin sesión

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(c) {
        const email = String(c?.email ?? "").trim().toLowerCase();
        const password = String(c?.password ?? "");
        if (!email || !password) return null;

        const [u] = await prisma.$queryRaw<
          { id: string; tenant_id: string; rol: Rol; password_hash: string }[]
        >`select * from login_buscar(${email})`;

        if (!u || !(await bcrypt.compare(password, u.password_hash))) return null;
        return { id: u.id, email, tenantId: u.tenant_id, rol: u.rol };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) Object.assign(token, { id: user.id, tenantId: user.tenantId, rol: user.rol });
      return token;
    },
    session({ session, token }) {
      Object.assign(session.user, { id: token.id, tenantId: token.tenantId, rol: token.rol });
      return session;
    },
    // Lo usa proxy.ts: sin sesión → /login; con sesión, /login y /register → inicio
    authorized({ auth, request: { nextUrl } }) {
      if (RUTAS_LEGALES.includes(nextUrl.pathname)) return true;
      if (nextUrl.pathname.startsWith("/boleta/publica/")) return true; // la página valida el token
      const publica = RUTAS_PUBLICAS.includes(nextUrl.pathname);
      if (publica && auth) return Response.redirect(new URL("/", nextUrl));
      return publica || !!auth;
    },
  },
});
