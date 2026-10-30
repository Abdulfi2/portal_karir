import Image from "next/image";
import { Separator } from "./ui/separator";
import { Container } from "./ui/container";

/** Footer brand: gambar footer resmi Zakat Sukses, lebar penuh konten (zs-brand-guard). */
export function SiteFooter() {
  return (
    <footer className="mt-16 bg-background">
      <Separator />
      <Container className="py-6">
        <p className="mb-4 text-sm">
          Portal Karir LAZ Zakat Sukses &middot;{" "}
          <a
            href="https://zakatsukses.org"
            className="font-semibold text-primary underline underline-offset-4 hover:text-foreground"
          >
            zakatsukses.org
          </a>
        </p>
        <Image
          src="/brand/footer_zakat_sukses.png"
          alt="Zakat Sukses: www.zakatsukses.org, Facebook, Instagram, Twitter, TikTok, YouTube @zakatsukses. Penghargaan Indonesia Fundraising Award 2021, BAZNAS Award 2021 dan 2022, Audit Keuangan WTP."
          width={1600}
          height={160}
          sizes="(min-width: 1024px) 976px, 100vw"
          className="h-auto w-full"
        />
      </Container>
    </footer>
  );
}
