"use client";

import Link from "next/link";
import { CircleAlertIcon, RotateCwIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

// Sengaja tidak me-log `error`: pesan teknis tidak perlu tampil ke pelamar.
export default function LowonganError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Container className="py-12 sm:py-16">
      <h1 className="text-3xl tracking-tight sm:text-4xl">Lowongan</h1>
      <Alert variant="destructive" className="mt-6 max-w-2xl">
        <CircleAlertIcon aria-hidden="true" />
        <AlertTitle className="font-semibold">
          Maaf, lowongan belum dapat dimuat
        </AlertTitle>
        <AlertDescription>
          Layanan karir sedang mengalami gangguan. Silakan coba lagi dalam
          beberapa saat.
        </AlertDescription>
      </Alert>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button size="lg" className="h-11 px-5" onClick={() => retry()}>
          <RotateCwIcon aria-hidden="true" />
          Coba lagi
        </Button>
        <Link
          href="/"
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5")}
        >
          Kembali ke beranda
        </Link>
      </div>
    </Container>
  );
}
