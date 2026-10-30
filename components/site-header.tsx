import Image from "next/image";
import Link from "next/link";
import { Container } from "./ui/container";

const navItems = [
  { href: "/lowongan", label: "Lowongan" },
  { href: "/status", label: "Cek Status Lamaran" },
];

/**
 * Header situs. Sesuai zs-brand-guard untuk materi publik:
 * logo Sahabat Berbagi kiri atas, logo Zakat Sukses kanan atas.
 * Navigasi hanya 2 tautan, jadi di mobile cukup turun ke baris kedua (tanpa toggle/JS).
 */
export function SiteHeader() {
  return (
    <header className="border-b border-zs-gray bg-white">
      <Container className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
        <Image
          src="/brand/logo_sahabat_berbagi.png"
          alt="Sahabat Berbagi"
          width={249}
          height={113}
          className="h-9 w-auto sm:h-11"
          priority
        />

        <nav
          aria-label="Navigasi utama"
          className="order-last w-full sm:order-none sm:ml-auto sm:w-auto"
        >
          <ul className="flex flex-wrap gap-x-2 sm:gap-x-4">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-md px-2 font-heading font-semibold text-zs-text transition-colors duration-200 hover:text-zs-green-dark hover:underline hover:decoration-zs-orange hover:decoration-2 hover:underline-offset-8"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <Link href="/" className="rounded-md" aria-label="Karir Zakat Sukses, ke beranda">
          <Image
            src="/brand/logo_zakat_sukses.png"
            alt=""
            width={480}
            height={387}
            className="h-12 w-auto sm:h-16"
            priority
          />
        </Link>
      </Container>
    </header>
  );
}
