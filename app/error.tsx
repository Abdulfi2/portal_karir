"use client";

import { Alert, Button, Container } from "@/components/ui";

// Sengaja tidak me-log `error`: pesan teknis tidak perlu tampil ke pelamar.
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Container className="py-12 sm:py-16">
      <h1 className="text-3xl sm:text-4xl">Terjadi gangguan</h1>
      <Alert variant="error" title="Maaf, halaman belum dapat dimuat" className="mt-6">
        Terjadi kesalahan saat memuat halaman ini. Silakan coba lagi dalam
        beberapa saat.
      </Alert>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>Coba lagi</Button>
        <Button href="/" variant="secondary">
          Kembali ke beranda
        </Button>
      </div>
    </Container>
  );
}
