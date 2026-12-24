import { SignIn } from "@/components/sign-in";
export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { alta, cambio, verificado, google } = await searchParams;
  const notice = alta === "1" ? "Ingresá con tu email y contraseña. Si configuramos verificación, vas a recibir un enlace." :
    cambio === "1" ? "Se actualizó tu contraseña. Ya podés ingresar." : verificado === "1" ? "Tu email quedó verificado." :
    google === "no-configurado" ? "El acceso con Google todavía no está configurado." :
    google === "cancelado" ? "Cancelaste el acceso con Google." :
    google === "registro-no-disponible" ? "No pudimos habilitar tu cuenta nueva en este momento. Intentá nuevamente más tarde." :
    google === "inactiva" ? "Tu cuenta no está habilitada. Comunicate con la barbería." :
    google === "sesion-vinculacion" ? "Para vincular Google, volvé a ingresar a tu cuenta y abrí Editar perfil." :
    google === "admin" ? "El acceso administrativo se realiza con email y contraseña." :
    google ? "No pudimos completar el acceso con Google. Intentá nuevamente." : undefined;
  return <SignIn notice={notice} />;
}
