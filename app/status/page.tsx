import type { Metadata } from "next";

import { Container } from "@/components/ui/container";

import { StatusForm } from "./status-form";

export const metadata: Metadata = {
  title: "Cek Status Lamaran",
  description:
    "Lihat tahapan seleksi lamaran Anda dengan kode lamaran dan email.",
};

export default function StatusPage() {
  return (
    <Container className="py-12 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl">Cek Status Lamaran</h1>
        <p className="mt-3 max-w-prose text-lg text-muted-foreground">
          Masukkan kode lamaran dan email yang Anda gunakan saat melamar untuk
          melihat tahapan seleksi.
        </p>
        <div className="mt-8">
          <StatusForm />
        </div>
      </div>
    </Container>
  );
}
