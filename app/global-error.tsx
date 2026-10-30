"use client";

import { Alert, Button, Container } from "@/components/ui";
// global-error menggantikan root layout, jadi gaya global dimuat sendiri di sini.
import "./globals.css";

// Sengaja tidak me-log `error`: pesan teknis tidak perlu tampil ke pelamar.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>Terjadi gangguan | Karir Zakat Sukses</title>
        <main className="flex-1">
          <Container className="py-12 sm:py-16">
            <h1 className="text-3xl sm:text-4xl">Terjadi gangguan</h1>
            <Alert variant="error" title="Maaf, portal karir belum dapat dimuat" className="mt-6">
              Terjadi kesalahan pada sistem kami. Silakan coba lagi dalam
              beberapa saat.
            </Alert>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={() => retry()}>Coba lagi</Button>
              <Button href="/" variant="secondary">
                Kembali ke beranda
              </Button>
            </div>
          </Container>
        </main>
      </body>
    </html>
  );
}
