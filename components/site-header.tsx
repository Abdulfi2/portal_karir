import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { SiteNav, SiteNavFallback } from "./site-nav";
import { Container } from "./ui/container";

/**
 * Header situs. Sesuai zs-brand-guard untuk materi publik:
 * logo Sahabat Berbagi kiri atas, logo Zakat Sukses kanan atas.
 * Navigasi (client component kecil) di antara keduanya; di mobile jadi tombol menu (Sheet).
 */
export function SiteHeader() {
  return (
    <header className="border-b border-border bg-background">
      <Container className="flex items-center gap-x-4 py-3 sm:gap-x-6">
        <Link
          href="/"
          className="rounded-md"
          aria-label="Karir Zakat Sukses, ke beranda"
        >
          <Image
            src="/brand/logo_zakat_sukses.png"
            alt=""
            width={480}
            height={387}
            className="h-12 w-auto sm:h-16"
            priority
          />
        </Link>
        <Suspense fallback={<SiteNavFallback className="ml-auto" />}>
          <SiteNav className="ml-auto" />
        </Suspense>
      </Container>
    </header>
  );
}
