import { googleAuthConfigured, type GoogleAuthMode } from "@/lib/google-auth";
import { legalEdition } from "@/lib/legal";

export function GoogleAuthButton({ mode }: { mode: GoogleAuthMode }) {
  if (!googleAuthConfigured()) return null;
  const signup = mode === "signup";
  const legal = legalEdition();
  return <div className="google-auth-block">
    <div className="auth-divider" aria-hidden><span>o</span></div>
    <a className="button outline google-auth-button" href={`/api/auth/google?mode=${mode}`}>
      <span className="google-mark" aria-hidden>G</span>
      {signup ? "Registrarme con Google" : "Continuar con Google"}
    </a>
    <p className="muted google-auth-note">Si es tu primera vez, creamos tu cuenta con tu nombre y correo de Google.</p>
    {legal && <p className="muted google-auth-note">Al continuar con Google aceptás los <a href={legal.terms}>términos</a> y el <a href={legal.privacy}>aviso de privacidad</a>.</p>}
  </div>;
}
