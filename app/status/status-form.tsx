"use client";

import { useActionState, useEffect, useRef } from "react";
import { CircleAlertIcon, SearchIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

import { checkStatus, type StatusFormState } from "./actions";
import { StatusResult } from "./status-result";

const initialState: StatusFormState = {
  values: { kode: "", email: "" },
  fieldErrors: {},
  error: null,
  result: null,
};

function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-zs-orange-dark">
      *
    </span>
  );
}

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
        <CardHeader>
          <CardTitle>
            <h2 className="text-lg">Data lamaran</h2>
          </CardTitle>
          <CardDescription>
            Kolom bertanda * wajib diisi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Server Action selalu dikirim via POST (juga tanpa JS), jadi email tidak pernah masuk ke URL. */}
          <form action={formAction} noValidate>
            <FieldGroup className="gap-5">
              <Field data-invalid={fieldErrors.kode ? true : undefined}>
                <FieldLabel htmlFor="kode">
                  Kode lamaran <RequiredMark />
                </FieldLabel>
                <Input
                  ref={kodeRef}
                  id="kode"
                  name="kode"
                  type="text"
                  required
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder="ZS-XXXXXXXX"
                  className="font-mono tracking-wide"
                  defaultValue={values.kode}
                  key={`kode-${values.kode}`}
                  aria-invalid={fieldErrors.kode ? true : undefined}
                  aria-describedby={
                    fieldErrors.kode ? "kode-hint kode-error" : "kode-hint"
                  }
                />
                <FieldDescription id="kode-hint">
                  Kode tercantum pada halaman konfirmasi setelah Anda melamar.
                </FieldDescription>
                <FieldError id="kode-error">{fieldErrors.kode}</FieldError>
              </Field>

              <Field data-invalid={fieldErrors.email ? true : undefined}>
                <FieldLabel htmlFor="email">
                  Email <RequiredMark />
                </FieldLabel>
                <Input
                  ref={emailRef}
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  spellCheck={false}
                  placeholder="nama@contoh.com"
                  maxLength={150}
                  defaultValue={values.email}
                  key={`email-${values.email}`}
                  aria-invalid={fieldErrors.email ? true : undefined}
                  aria-describedby={
                    fieldErrors.email ? "email-hint email-error" : "email-hint"
                  }
                />
                <FieldDescription id="email-hint">
                  Gunakan email yang sama dengan saat melamar. Email hanya
                  dipakai untuk mencocokkan data lamaran.
                </FieldDescription>
                <FieldError id="email-error">{fieldErrors.email}</FieldError>
              </Field>

              <div>
                <Button
                  type="submit"
                  size="lg"
                  disabled={pending}
                  className="h-11 w-full px-5 sm:w-auto"
                >
                  {pending ? (
                    <Spinner aria-hidden="true" />
                  ) : (
                    <SearchIcon aria-hidden="true" />
                  )}
                  {pending ? "Memeriksa…" : "Cek status"}
                </Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      {/* Wilayah live: hasil dan pesan error diumumkan pembaca layar. */}
      <div aria-live="polite" aria-busy={pending}>
        {state.error && (
          <Alert variant="destructive">
            <CircleAlertIcon aria-hidden="true" />
            <AlertTitle>Status tidak dapat ditampilkan</AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}
        {state.result && <StatusResult status={state.result} />}
      </div>
    </div>
  );
}
