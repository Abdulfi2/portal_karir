import type { ReactNode } from "react";
import {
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
  APPLICATION_STATUS_LABELS,
  type ApplicationStatusCode,
  type ApplicationStatusResponse,
} from "@/lib/career/career-api";
import { cn } from "@/lib/utils";

// Zona waktu tetap agar render server (tanpa JS) dan klien sama.
const dateTimeFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function formatDateTime(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : `${dateTimeFormat.format(date)} WIB`;
}

/** Progres publik. `not_selected` sengaja tidak masuk: tidak ditampilkan sebagai stepper. */
const PROGRESS_STEPS = [
  "received",
  "in_process",
  "offer",
  "hired",
] as const satisfies readonly ApplicationStatusCode[];

type StepState = "done" | "current" | "upcoming";

export function StatusResult({
  status: result,
}: {
  status: ApplicationStatusResponse;
}) {
  const { code, label } = result.status;
  const notSelected = code === "not_selected";
  const hired = code === "hired";
  // Kode di luar 4 langkah (mis. kode baru dari server): badge netral, tanpa stepper.
  const currentIndex = (PROGRESS_STEPS as readonly string[]).indexOf(code);
  const inProgress = currentIndex !== -1 && !hired;
  const badgeText =
    label ||
    (Object.hasOwn(APPLICATION_STATUS_LABELS, code)
      ? APPLICATION_STATUS_LABELS[code]
      : "Sedang diproses");

  function stepState(index: number): StepState {
    if (index < currentIndex) return "done";
    if (index === currentIndex) return hired ? "done" : "current";
    return "upcoming";
  }

  return (
    <Card>
      <CardHeader className="border-b">
        <CardDescription>Posisi yang dilamar</CardDescription>
        <CardTitle>
          <h2
            className={cn(
              "text-xl sm:text-2xl",
              !result.job_title && "text-muted-foreground",
            )}
          >
            {result.job_title ?? "Posisi tidak tersedia"}
          </h2>
        </CardTitle>
        <CardAction>
          <Badge
            variant={hired ? "default" : notSelected ? "secondary" : "outline"}
            className={cn(
              "h-auto min-h-6 px-2.5 text-sm whitespace-normal",
              inProgress && "border-zs-orange text-zs-orange-dark",
            )}
          >
            {hired && <CheckIcon aria-hidden="true" />}
            {badgeText}
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="grid gap-6">
        <dl className="grid gap-4 rounded-xl bg-muted p-4 sm:grid-cols-2">
          <MetaItem icon={HashIcon} label="Kode lamaran">
            <span className="font-mono tracking-wide">
              {result.reference_code}
            </span>
          </MetaItem>
          {result.updated_at && (
            <MetaItem icon={RefreshCwIcon} label="Terakhir diperbarui">
              <time dateTime={result.updated_at}>
                {formatDateTime(result.updated_at)}
              </time>
            </MetaItem>
          )}
        </dl>

        {currentIndex !== -1 && (
          <section aria-labelledby="tahapan-heading">
            <h3 id="tahapan-heading" className="text-lg">
              Progres lamaran
            </h3>
            <ol className="mt-4">
              {PROGRESS_STEPS.map((step, index) => {
                const state = stepState(index);
                const isCurrent = index === currentIndex;
                const isLast = index === PROGRESS_STEPS.length - 1;
                return (
                  <li
                    key={step}
                    aria-current={isCurrent ? "step" : undefined}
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
                        {isCurrent && label
                          ? label
                          : APPLICATION_STATUS_LABELS[step]}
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

        {notSelected && (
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
                posisi ini belum lolos seleksi. Kami sangat menghargai waktu
                dan usaha yang telah Anda berikan, dan kami mengundang Anda
                untuk melamar kembali pada lowongan lain yang sesuai.
              </p>
            </div>
          </div>
        )}

        {hired && (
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
  current: "Tahap saat ini",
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
