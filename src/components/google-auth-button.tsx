import Link from "next/link";
import { googleAuthConfigured, type GoogleAuthMode } from "@/lib/google-auth";

export function GoogleAuthButton({ mode }: { mode: GoogleAuthMode }) {
  if (!googleAuthConfigured()) return null;
  const signup = mode === "signup";
  return <div className="google-auth-block">
    <div className="auth-divider" aria-hidden><span>o</span></div>
    <Link className="button outline google-auth-button" href={`/api/auth/google?mode=${mode}`}>
      <span className="google-mark" aria-hidden>G</span>
      {signup ? "Registrarme con Google" : "Continuar con Google"}
    </Link>
    {signup && <p className="muted google-auth-note">Al continuar con Google aceptás los términos y el aviso de privacidad.</p>}
  </div>;
}