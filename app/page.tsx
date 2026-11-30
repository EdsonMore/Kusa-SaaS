import { redirect } from "next/navigation";
import { auth } from "@/auth";

// Login y registro aterrizan aquí: cada rol va a su pantalla. proxy.ts ya garantiza sesión.
export const instant = false; // depende de la sesión: render por request
export default async function Home() {
  const session = await auth();
  if (!session) redirect("/login");
  redirect(session.user.rol === "dueño" ? "/dashboard" : "/caja");
}
