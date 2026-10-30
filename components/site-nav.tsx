"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MenuIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/lowongan", label: "Lowongan" },
  { href: "/status", label: "Cek Status Lamaran" },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Navigasi utama: daftar tautan di desktop, Sheet (hamburger) di mobile. */
export function SiteNav({ className }: { className?: string }) {
  return <NavBody className={className} pathname={usePathname()} />;
}

/**
 * Fallback <Suspense> untuk SiteNav: tautan yang sama tanpa penanda aktif.
 * Dengan cacheComponents, usePathname() di rute dinamis (/lowongan/[slug]) harus
 * di dalam Suspense; fallback ini menjaga navigasi tetap ada di HTML statis.
 */
export function SiteNavFallback({ className }: { className?: string }) {
  return <NavBody className={className} pathname="" />;
}

function NavBody({ className, pathname }: { className?: string; pathname: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={className}>
      <nav aria-label="Navigasi utama" className="hidden md:block">
        <ul className="flex gap-x-4">
          {navItems.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-md px-2 font-heading font-semibold transition-colors duration-200 hover:text-primary hover:underline hover:decoration-zs-orange hover:decoration-2 hover:underline-offset-8",
                    active
                      ? "text-primary underline decoration-zs-orange decoration-2 underline-offset-8"
                      : "text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <Button variant="ghost" size="icon-lg" className="size-11 md:hidden" />
          }
        >
          <MenuIcon className="size-6" aria-hidden="true" />
          <span className="sr-only">Buka menu</span>
        </SheetTrigger>
        <SheetContent side="right" showCloseButton={false}>
          <SheetHeader className="flex-row items-center justify-between">
            <SheetTitle className="text-lg font-bold">Menu</SheetTitle>
            <SheetClose render={<Button variant="ghost" size="icon-lg" className="size-11" />}>
              <XIcon className="size-5" aria-hidden="true" />
              <span className="sr-only">Tutup menu</span>
            </SheetClose>
          </SheetHeader>
          <nav aria-label="Navigasi utama" className="px-4">
            <ul className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex min-h-12 items-center rounded-lg border-l-4 px-3 font-heading text-base font-semibold transition-colors duration-200 hover:bg-muted",
                        active
                          ? "border-zs-orange bg-muted text-primary"
                          : "border-transparent text-foreground",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
