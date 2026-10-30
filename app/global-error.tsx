"use client";

import Link from "next/link";
import { CircleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";
// global-error menggantikan root layout, jadi gaya global dimuat sendiri di sini.
import "./globals.css";

// Sengaja tidak me-log `error`: pesan teknis tidak perlu tampil ke pelamar.
// Tanpa next/font di sini (layout tidak dirender), jadi font jatuh ke fallback Arial/Helvetica.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>Terjadi gangguan | Karir Zakat Sukses</title>
        <main className="flex-1">
          <Container className="py-12 sm:py-16">
            <h1 className="text-3xl sm:text-4xl">Terjadi gangguan</h1>
            <Alert variant="destructive" className="mt-6">
              <CircleAlertIcon aria-hidden="true" />
              <AlertTitle>Maaf, portal karir belum dapat dimuat</AlertTitle>
              <AlertDescription>
                Terjadi kesalahan pada sistem kami. Silakan coba lagi dalam
                beberapa saat.
              </AlertDescription>
            </Alert>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" className="h-11 px-5" onClick={() => retry()}>
                Coba lagi
              </Button>
              <Link href="/" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5")}>
                Kembali ke beranda
              </Link>
            </div>
          </Container>
        </main>
      </body>
    </html>
  );
}
