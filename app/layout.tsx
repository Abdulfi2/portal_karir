import type { Metadata } from "next";
import { Montserrat, Poppins } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// Font brand Zakat Sukses (zs-brand-guard): Montserrat untuk judul, Poppins untuk body.
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    template: "%s | Karir Zakat Sukses",
    default: "Karir Zakat Sukses",
  },
  description:
    "Portal karir LAZ Zakat Sukses. Lihat lowongan terbuka, kirim lamaran, dan cek status lamaran Anda.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${montserrat.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#konten"
          className="sr-only rounded-md bg-zs-green-dark px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
        >
          Langsung ke konten
        </a>
        <SiteHeader />
        <main id="konten" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
