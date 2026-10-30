import Link from "next/link";
import { BriefcaseIcon, SearchXIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";

export default function LowonganNotFound() {
  return (
    <Container className="py-12 sm:py-16">
      <h1 className="sr-only">Lowongan tidak ditemukan</h1>
      <Empty className="border bg-muted">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="bg-background text-zs-orange-dark">
            <SearchXIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Lowongan tidak ditemukan</EmptyTitle>
          <EmptyDescription>
            Lowongan ini mungkin sudah ditutup atau alamatnya salah. Silakan
            lihat lowongan lain yang masih dibuka.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/lowongan" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
            <BriefcaseIcon aria-hidden="true" />
            Lihat semua lowongan
          </Link>
        </EmptyContent>
      </Empty>
    </Container>
  );
}
