"use client";

import { startTransition, useActionState, useId, useState, type ComponentProps, type ReactNode } from "react";
import type { FormState } from "@/lib/forms";

export function ActionForm({ action, children, submit, className }: {
  action: (previous: FormState, data: FormData) => Promise<FormState>;
  children?: ReactNode;
  submit: string;
  className?: string;
}) {
  const [state, dispatch, pending] = useActionState(action, { message: "" });
  return <form action={dispatch} className={`stack ${className ?? ""}`} onSubmit={(event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  }}>
    {children}
    {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? "form-success" : "form-error"}>{state.message}</p>}
    <button className="button primary" type="submit" disabled={pending}>{pending ? "Guardando…" : submit}</button>
  </form>;
}

export function Field({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label><input id={id} {...props} /></div>;
}

function displayBirthDate(value: string | undefined) {
  if (!value) return "";
  const match = value.match(/^(\\d{4})-(\\d{2})-(\\d{2})$/);
  return match ? \`${match[3]}/${match[2]}/${match[1]}\` : value;
}

export function BirthDateField({ label, defaultValue, ...props }: ComponentProps<"input"> & { label: string }) {
  const id = useId();
  const [value, setValue] = useState(displayBirthDate(defaultValue?.toString()));
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <input id={id} {...props} type="text" inputMode="numeric" autoComplete="bday" placeholder="DD/MM/AAAA"
      pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" maxLength={10} value={value}
      onChange={(event) => {
        const digits = event.target.value.replace(/\\D/g, "").slice(0, 8);
        const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean);
        setValue(parts.join("/"));
      }} />
  </div>;
}

export function PasswordField({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className="password-field">
      <input id={id} {...props} type={visible ? "text" : "password"} />
      <button className="password-toggle" type="button" aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        aria-pressed={visible} onClick={() => setVisible((current) => !current)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          {visible ? <><path d="M3 3l18 18" /><path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" /><path d="M9.9 4.2A10.8 10.8 0 0 1 12 4c5.2 0 9.2 4.2 10 8-.3 1.3-.9 2.5-1.7 3.5M6.2 6.2C4.5 7.5 3.3 9.3 2 12c.8 3.8 4.8 8 10 8 1.5 0 2.9-.4 4.1-1" /></>
            : <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="2.6" /></>}
        </svg>
      </button>
    </div>
  </div>;
}

export function TextArea({ label, ...props }: ComponentProps<"textarea"> & { label: string }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label><textarea id={id} rows={3} {...props} /></div>;
}

export function Select({ label, children, ...props }: ComponentProps<"select"> & { label: string }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label><select id={id} {...props}>{children}</select></div>;
}

export function Check({ children, ...props }: ComponentProps<"input"> & { children: ReactNode }) {
  const id = useId();
  return <div className="check"><input id={id} type="checkbox" {...props} /><label htmlFor={id}>{children}</label></div>;
}
