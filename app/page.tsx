import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

// Placeholder sementara; halaman beranda lengkap dikerjakan jobs-agent (Fase 2).
export default function Home() {
  return (
    <Container className="py-16 sm:py-24">
      <h1 className="text-3xl sm:text-4xl">Karir di Zakat Sukses</h1>
      <p className="mt-4 max-w-prose text-lg">
        Bergabunglah bersama kami menghadirkan kebaikan melalui pengelolaan
        zakat, infak, dan sedekah yang amanah dan profesional.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button href="/lowongan">Lihat Lowongan</Button>
        <Button href="/status" variant="secondary">
          Cek Status Lamaran
        </Button>
      </div>
    </Container>
  );
}
