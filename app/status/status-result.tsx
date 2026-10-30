import type { ReactNode } from "react";
import {
  CalendarIcon,
  CheckIcon,
  CircleCheckIcon,
  HashIcon,
  HeartHandshakeIcon,
  RefreshCwIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  APPLICATION_STAGES,
  STAGE_LABELS,
  type ApplicationStatus,
} from "@/lib/career/types";
import { cn } from "@/lib/utils";

// Zona waktu tetap agar render server (tanpa JS) dan klien sama.
const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeZone: "Asia/Jakarta",
});

function formatDate(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateFormat.format(date);
}

type StepState = "done" | "current" | "ended" | "upcoming";

export function StatusResult({ status }: { status: ApplicationStatus }) {
  const rejected = status.stage === "ditolak";
  // Ditolak: tampilkan tahap s.d. rejectedAtStage saja. Selain itu: semua tahap.
  const currentIndex = rejected
    ? status.rejectedAtStage
      ? APPLICATION_STAGES.indexOf(status.rejectedAtStage)
      : -1
    : APPLICATION_STAGES.indexOf(
        status.stage as (typeof APPLICATION_STAGES)[number],
      );
  const stages = rejected
    ? APPLICATION_STAGES.slice(0, currentIndex + 1)
    : APPLICATION_STAGES;
  const accepted = status.stage === "diterima";
  // Tahap yang tidak dikenal (belum ada di STAGE_LABELS): label netral dan stepper disembunyikan.
  const known = Object.hasOwn(STAGE_LABELS, status.stage);
  const inProgress = !rejected && !accepted;

  function stepState(index: number): StepState {
    if (index < currentIndex) return "done";
    if (index === currentIndex)
      return rejected ? "ended" : accepted ? "done" : "current";
    return "upcoming";
  }

  return (
    <Card>
      <CardHeader className="border-b">
        <CardDescription>Posisi yang dilamar</CardDescription>
        <CardTitle>
          <h2 className="text-xl sm:text-2xl">{status.jobTitle}</h2>
        </CardTitle>
        <CardAction>
          <Badge
            variant={rejected ? "secondary" : accepted ? "default" : "outline"}
            className={cn(
              "h-6 px-2.5 text-sm",
              inProgress && "border-zs-orange text-zs-orange-dark",
            )}
          >
            {accepted && <CheckIcon aria-hidden="true" />}
            {known ? STAGE_LABELS[status.stage] : "Sedang diproses"}
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="grid gap-6">
        <dl className="grid gap-4 rounded-xl bg-muted p-4 sm:grid-cols-3">
          <MetaItem icon={HashIcon} label="Kode lamaran">
            <span className="font-mono tracking-wide">{status.kode}</span>
          </MetaItem>
          <MetaItem icon={CalendarIcon} label="Tanggal melamar">
            <time dateTime={status.submittedAt}>
              {formatDate(status.submittedAt)}
            </time>
          </MetaItem>
          <MetaItem icon={RefreshCwIcon} label="Terakhir diperbarui">
            <time dateTime={status.updatedAt}>
              {formatDate(status.updatedAt)}
            </time>
          </MetaItem>
        </dl>

        {known && stages.length > 0 && (
          <section aria-labelledby="tahapan-heading">
            <h3 id="tahapan-heading" className="text-lg">
              Tahapan seleksi
            </h3>
            <ol className="mt-4">
              {stages.map((stage, index) => {
                const state = stepState(index);
                const isLast = index === stages.length - 1;
                return (
                  <li
                    key={stage}
                    aria-current={index === currentIndex ? "step" : undefined}
                    className="relative flex gap-4 pb-6 last:pb-0"
                  >
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute top-9 bottom-1 left-4 w-0.5 -translate-x-1/2 rounded-full",
                          index < currentIndex ? "bg-primary" : "bg-border",
                        )}
                      />
                    )}
                    <StepMarker state={state} number={index + 1} />
                    <div className="pt-0.5">
                      <p
                        className={cn(
                          "text-base leading-6 font-medium text-foreground",
                          state === "current" && "font-semibold text-primary",
                          state === "upcoming" &&
                            "font-normal text-muted-foreground",
                        )}
                      >
                        {STAGE_LABELS[stage]}
                      </p>
                      <p
                        className={cn(
                          "text-sm text-muted-foreground",
                          state === "current" && "font-medium text-primary",
                        )}
                      >
                        {STEP_TEXT[state]}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {rejected && (
          <div className="flex gap-3 rounded-xl bg-muted p-4">
            <HeartHandshakeIcon
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-primary"
            />
            <div>
              <p className="font-heading font-bold">
                Terima kasih atas minat Anda
              </p>
              <p className="mt-1 leading-relaxed">
                Setelah melalui pertimbangan yang cermat, lamaran Anda untuk
                posisi ini belum dapat kami lanjutkan ke tahap berikutnya. Kami
                sangat menghargai waktu dan usaha yang telah Anda berikan, dan
                kami mengundang Anda untuk melamar kembali pada lowongan lain
                yang sesuai.
              </p>
            </div>
          </div>
        )}

        {accepted && (
          <div className="flex gap-3 rounded-xl border border-zs-green bg-zs-green/10 p-4">
            <CircleCheckIcon
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-zs-green-dark"
            />
            <p className="leading-relaxed">
              Selamat! Tim kami akan menghubungi Anda untuk langkah selanjutnya.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function MetaItem({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof HashIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-2.5">
      <Icon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
      />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 font-semibold break-words text-foreground">
          {children}
        </dd>
      </div>
    </div>
  );
}

const STEP_TEXT: Record<StepState, string> = {
  done: "Selesai",
  current: "Sedang berlangsung",
  ended: "Tahap terakhir",
  upcoming: "Belum dimulai",
};

function StepMarker({ state, number }: { state: StepState; number: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold",
        state === "done" && "border-primary bg-primary text-primary-foreground",
        state === "current" &&
          "border-primary bg-background text-primary ring-4 ring-primary/15",
        state === "ended" &&
          "border-muted-foreground/60 bg-muted text-muted-foreground",
        state === "upcoming" &&
          "border-muted-foreground/40 bg-background text-muted-foreground",
      )}
    >
      {state === "done" ? (
        <CheckIcon className="size-4" strokeWidth={3} />
      ) : (
        number
      )}
    </span>
  );
}
