// Next 16: proxy.ts reemplaza a middleware.ts. La lógica de acceso está en `authorized` (auth.ts).
export { auth as proxy } from "@/auth";

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
