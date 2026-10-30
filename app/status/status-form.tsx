"use client";

import { useActionState, useEffect, useRef } from "react";

import { Alert, Button, Card, FieldError, Input, Label } from "@/components/ui";

import { checkStatus, type StatusFormState } from "./actions";
import { StatusResult } from "./status-result";

const initialState: StatusFormState = {
  values: { kode: "", email: "" },
  fieldErrors: {},
  error: null,
  result: null,
};

export function StatusForm() {
  const [state, formAction, pending] = useActionState(
    checkStatus,
    initialState,
  );
  const { values, fieldErrors } = state;
  const kodeRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  // Validasi gagal: pindahkan fokus ke field pertama yang salah.
  useEffect(() => {
    if (state.fieldErrors.kode) kodeRef.current?.focus();
    else if (state.fieldErrors.email) emailRef.current?.focus();
  }, [state]);

  return (
    <div className="grid gap-8">
      <Card>
        {/* Server Action selalu dikirim via POST (juga tanpa JS), jadi email tidak pernah masuk ke URL. */}
        <form action={formAction} noValidate className="grid gap-5">
          <div>
            <Label htmlFor="kode" required>
              Kode lamaran
            </Label>
            <Input
              ref={kodeRef}
              id="kode"
              name="kode"
              type="text"
              required
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="LMR-2026-0001"
              defaultValue={values.kode}
              key={`kode-${values.kode}`}
              aria-invalid={fieldErrors.kode ? true : undefined}
              aria-describedby={fieldErrors.kode ? "kode-error" : "kode-hint"}
            />
            {fieldErrors.kode ? (
              <FieldError id="kode-error">{fieldErrors.kode}</FieldError>
            ) : (
              <p id="kode-hint" className="mt-1.5 text-sm">
                Kode tercantum pada halaman konfirmasi setelah Anda melamar.
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="email" required>
              Email
            </Label>
            <Input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              defaultValue={values.email}
              key={`email-${values.email}`}
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={
                fieldErrors.email ? "email-error" : "email-hint"
              }
            />
            {fieldErrors.email ? (
              <FieldError id="email-error">{fieldErrors.email}</FieldError>
            ) : (
              <p id="email-hint" className="mt-1.5 text-sm">
                Gunakan email yang sama dengan saat melamar.
              </p>
            )}
          </div>

          <div>
            <Button
              type="submit"
              disabled={pending}
              className="w-full sm:w-auto"
            >
              {pending ? "Memeriksa…" : "Cek status"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Wilayah live: hasil dan pesan error diumumkan pembaca layar. */}
      <div aria-live="polite" aria-busy={pending}>
        {state.error && (
          <Alert variant="error" title="Status tidak dapat ditampilkan">
            {state.error}
          </Alert>
        )}
        {state.result && <StatusResult status={state.result} />}
      </div>
    </div>
  );
}
