"use client";

import { startTransition, useActionState, useId, type ComponentProps, type ReactNode } from "react";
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
