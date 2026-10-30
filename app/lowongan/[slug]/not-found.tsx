import { Button, Container, EmptyState } from "@/components/ui";

export default function LowonganNotFound() {
  return (
    <Container className="py-12 sm:py-16">
      <h1 className="sr-only">Lowongan tidak ditemukan</h1>
      <EmptyState
        title="Lowongan tidak ditemukan"
        description="Lowongan ini mungkin sudah ditutup atau alamatnya salah. Silakan lihat lowongan lain yang masih dibuka."
        action={<Button href="/lowongan">Lihat semua lowongan</Button>}
      />
    </Container>
  );
}
