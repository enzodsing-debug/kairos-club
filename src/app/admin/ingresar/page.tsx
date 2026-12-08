import { SignIn } from "@/components/sign-in";
export const dynamic = "force-dynamic";
export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ creado?: string }> }) {
  const { creado } = await searchParams;
  return <SignIn admin notice={creado === "1" ? "Administrador creado. Ya podés ingresar con el email y la contraseña elegidos." : undefined} />;
}
