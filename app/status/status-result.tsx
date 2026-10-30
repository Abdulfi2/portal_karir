import { Badge, Card, cn } from "@/components/ui";
import {
  APPLICATION_STAGES,
  STAGE_LABELS,
  type ApplicationStatus,
} from "@/lib/career/types";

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

  function stepState(index: number): StepState {
    if (index < currentIndex) return "done";
    if (index === currentIndex)
      return rejected ? "ended" : accepted ? "done" : "current";
    return "upcoming";
  }

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm">Posisi yang dilamar</p>
          <h2 className="mt-0.5 text-xl sm:text-2xl">{status.jobTitle}</h2>
        </div>
        <Badge tone={rejected ? "gray" : accepted ? "green" : "orange"}>
          {known ? STAGE_LABELS[status.stage] : "Sedang diproses"}
        </Badge>
      </div>

      <dl className="mt-5 grid gap-4 border-t border-zs-gray pt-5 sm:grid-cols-3">
        <div>
          <dt className="text-sm">Kode lamaran</dt>
          <dd className="mt-0.5 font-semibold tracking-wide">{status.kode}</dd>
        </div>
        <div>
          <dt className="text-sm">Tanggal melamar</dt>
          <dd className="mt-0.5 font-semibold">
            <time dateTime={status.submittedAt}>
              {formatDate(status.submittedAt)}
            </time>
          </dd>
        </div>
        <div>
          <dt className="text-sm">Terakhir diperbarui</dt>
          <dd className="mt-0.5 font-semibold">
            <time dateTime={status.updatedAt}>
              {formatDate(status.updatedAt)}
            </time>
          </dd>
        </div>
      </dl>

      {known && stages.length > 0 && (
        <>
          <h3 className="mt-6 text-lg">Tahapan seleksi</h3>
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
                        "absolute top-8 left-[0.9375rem] h-[calc(100%-2rem)] w-0.5",
                        state === "done" ? "bg-zs-green" : "bg-zs-gray",
                      )}
                    />
                  )}
                  <StepMarker state={state} number={index + 1} />
                  <div className="pt-1">
                    <p
                      className={cn(
                        "font-semibold",
                        state === "upcoming" && "font-normal text-zs-text/80",
                        state === "current" && "text-zs-green-dark",
                      )}
                    >
                      {STAGE_LABELS[stage]}
                    </p>
                    <p className="text-sm">{STEP_TEXT[state]}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      {rejected && (
        <div className="mt-6 rounded-md bg-zs-gray-soft p-4">
          <p className="font-heading font-bold">Terima kasih atas minat Anda</p>
          <p className="mt-1">
            Setelah melalui pertimbangan yang cermat, lamaran Anda untuk posisi
            ini belum dapat kami lanjutkan ke tahap berikutnya. Kami sangat
            menghargai waktu dan usaha yang telah Anda berikan, dan kami
            mengundang Anda untuk melamar kembali pada lowongan lain yang
            sesuai.
          </p>
        </div>
      )}

      {accepted && (
        <p className="mt-6 rounded-md bg-zs-green/10 p-4">
          Selamat! Tim kami akan menghubungi Anda untuk langkah selanjutnya.
        </p>
      )}
    </Card>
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
        state === "done" && "border-zs-green bg-zs-green text-white",
        state === "current" &&
          "border-zs-green-dark bg-white text-zs-green-dark ring-4 ring-zs-green/20",
        state === "ended" && "border-zs-text/60 bg-zs-gray-soft text-zs-text",
        state === "upcoming" && "border-zs-gray bg-white text-zs-text/80",
      )}
    >
      {state === "done" ? (
        <svg viewBox="0 0 20 20" fill="currentColor" className="size-4">
          <path
            fillRule="evenodd"
            d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z"
            clipRule="evenodd"
          />
        </svg>
      ) : (
        number
      )}
    </span>
  );
}
