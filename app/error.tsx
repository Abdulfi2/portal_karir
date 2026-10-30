"use client";

import Link from "next/link";
import { CircleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

// Sengaja tidak me-log `error`: pesan teknis tidak perlu tampil ke pelamar.
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Container className="py-12 sm:py-16">
      <h1 className="text-3xl sm:text-4xl">Terjadi gangguan</h1>
      <Alert variant="destructive" className="mt-6">
        <CircleAlertIcon aria-hidden="true" />
        <AlertTitle>Maaf, halaman belum dapat dimuat</AlertTitle>
        <AlertDescription>
          Terjadi kesalahan saat memuat halaman ini. Silakan coba lagi dalam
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
  );
}
