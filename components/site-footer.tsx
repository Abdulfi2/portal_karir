import { Container } from "./ui/container";

/** Footer brand: gambar footer resmi Zakat Sukses, lebar penuh konten (zs-brand-guard). */
export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-zs-gray bg-white">
      <Container className="py-6 text-center text-xs text-muted-foreground">
        KARIR APP V.1 · All content © 2025 Zakat Sukses
      </Container>
    </footer>
  );
}
