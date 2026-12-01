"use client";

import type { ReactNode } from "react";
import { PencilIcon } from "lucide-react";

import { formatDate } from "@/components/jobs/format";
import { Button } from "@/components/ui/button";
import {
  ATTACHMENT_TYPE_LABELS,
  EDUCATION_LEVEL_LABELS,
  EMPLOYMENT_TYPE_LABELS,
  GENDER_LABELS,
  LANGUAGE_LEVEL_LABELS,
  SKILL_LEVEL_LABELS,
} from "@/lib/career/career-api";

import { STEPS } from "../validation";
import type { AttachmentRow } from "./attachments-input";
import { formatBytes, type Draft } from "./draft";
import { PhotoPreview, type PhotoValue } from "./step-photo";

const monthFormat = new Intl.DateTimeFormat("id-ID", { month: "short", year: "numeric", timeZone: "UTC" });

/** "Jan 2021"; pilihan setengah jadi/tidak valid (mis. "2021-") ditampilkan apa adanya. */
function formatMonth(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(`${value}-01T00:00:00Z`);
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && !Number.isNaN(date.getTime()) ? monthFormat.format(date) : value;
}

/** Gabung bagian yang terisi dengan " · ". */
function join(...parts: Array<string | number | null | undefined | false>): string {
  return parts.filter((p) => p !== null && p !== undefined && p !== false && String(p).trim() !== "").join(" · ");
}

/** "2016–2020", "2021–sekarang", atau "" bila kosong. */
function period(start: string | number | null | undefined, end: string | number | null | undefined, ongoing: boolean) {
  if (ongoing) return `${start || "?"}–sekarang`;
  if (!start && !end) return "";
  return `${start || "?"}–${end || "?"}`;
}

export function StepReview({
  draft,
  photo,
  coverLetter,
  coverLetterRejected,
  attachments,
  noExperience,
  onEdit,
}: {
  draft: Draft;
  photo: PhotoValue | null;
  coverLetter: File | null;
  /** Berkas surat lamaran terakhir yang dipilih ditolak di browser (bukan PDF/terlalu besar). */
  coverLetterRejected: boolean;
  attachments: AttachmentRow[];
  noExperience: boolean;
  onEdit: (step: number) => void;
}) {
  const { cv } = draft;
  const experiences = cv.experiences ?? [];
  const organizations = cv.organizations ?? [];
  const languages = cv.languages ?? [];
  const trainings = cv.trainings ?? [];
  const achievements = cv.achievements ?? [];
  const references = cv.references ?? [];

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        Periksa kembali isian Anda. Pilih &ldquo;Ubah&rdquo; untuk memperbaiki bagian tertentu, lalu kirim lamaran.
      </p>

      <Section step={1} onEdit={onEdit}>
        <Row label="Nama lengkap">{draft.full_name}</Row>
        {/* Seperti yang akan dikirim (normalizePayload): di-trim dan huruf kecil. */}
        <Row label="Email">{draft.email.trim().toLowerCase()}</Row>
        <Row label="No. HP">{draft.phone}</Row>
        <Row label="Jenis kelamin">{GENDER_LABELS[draft.gender]}</Row>
        <Row label="Tempat, tanggal lahir">
          {join(cv.birth_place, draft.birth_date && formatDate(draft.birth_date))}
        </Row>
        <Row label="Alamat">{draft.address}</Row>
        <Row label="Kota domisili">{cv.domicile_city}</Row>
        <Row label="Ringkasan profil">{cv.summary}</Row>
        <Row label="LinkedIn">{cv.linkedin_url}</Row>
        <Row label="Portofolio">{cv.portfolio_url}</Row>
      </Section>

      <Section step={2} onEdit={onEdit}>
        <Row label="Pendidikan">
          <List
            items={cv.education.map((e) =>
              join(
                EDUCATION_LEVEL_LABELS[e.level],
                e.institution,
                e.major,
                period(e.start_year, e.end_year, e.end_year === undefined),
                e.score && `Nilai ${e.score}`,
              ),
            )}
          />
        </Row>
      </Section>

      <Section step={3} onEdit={onEdit}>
        <Row label="Pengalaman kerja">
          {noExperience ? (
            "Belum punya pengalaman kerja"
          ) : (
            <List
              items={experiences.map((e) =>
                join(
                  e.position,
                  e.organization,
                  EMPLOYMENT_TYPE_LABELS[e.employment_type],
                  period(formatMonth(e.start_month), formatMonth(e.end_month), e.end_month === undefined),
                ),
              )}
            />
          )}
        </Row>
        <Row label="Organisasi">
          <List items={organizations.map((o) => join(o.role, o.name, period(o.start_year, o.end_year, false)))} />
        </Row>
      </Section>

      <Section step={4} onEdit={onEdit}>
        <Row label="Keahlian">
          <List items={cv.skills.map((s) => join(s.name, SKILL_LEVEL_LABELS[s.level]))} />
        </Row>
        <Row label="Bahasa">
          <List items={languages.map((l) => join(l.name, LANGUAGE_LEVEL_LABELS[l.level]))} />
        </Row>
        <Row label="Pelatihan">
          <List items={trainings.map((t) => join(t.name, t.organizer, t.year, t.certificate_number))} />
        </Row>
        <Row label="Prestasi">
          <List items={achievements.map((a) => join(a.title, a.year))} />
        </Row>
      </Section>

      <Section step={5} onEdit={onEdit}>
        <Row label="Gaji yang diharapkan">
          {cv.expected_salary != null && `Rp${new Intl.NumberFormat("id-ID").format(cv.expected_salary)} per bulan`}
        </Row>
        <Row label="Siap bekerja mulai">{cv.available_from && formatDate(cv.available_from)}</Row>
        <Row label="Surat lamaran">
          {coverLetter
            ? `${coverLetter.name} (${formatBytes(coverLetter.size)})`
            : coverLetterRejected
              ? "Tidak dilampirkan (berkas yang dipilih ditolak: harus PDF, maksimal 1 MB)."
              : "Tidak dilampirkan"}
        </Row>
        <Row label="Lampiran tambahan">
          <List
            items={attachments.map((a) =>
              join(a.type && ATTACHMENT_TYPE_LABELS[a.type], a.file && `${a.file.name} (${formatBytes(a.file.size)})`),
            )}
          />
        </Row>
        <Row label="Referensi">
          <List items={references.map((r) => join(r.name, r.relationship, r.organization, r.phone))} />
        </Row>
      </Section>

      <Section step={6} onEdit={onEdit}>
        <Row label="Pas foto">
          {photo && (
            <PhotoPreview file={photo.file} alt="Pas foto yang akan dikirim" className="aspect-[3/4] w-24 rounded-xl object-cover" />
          )}
        </Row>
        <Row label="Bersedia di posisi lain">{draft.willing_other_position ? "Ya" : "Tidak"}</Row>
        <Row label="Persetujuan data pribadi">{draft.consent ? "Disetujui" : "Belum disetujui"}</Row>
      </Section>
    </div>
  );
}

function Section({ step, onEdit, children }: { step: number; onEdit: (step: number) => void; children: ReactNode }) {
  const title = STEPS[step - 1]?.title ?? `Langkah ${step}`;
  return (
    <section aria-label={title} className="rounded-2xl p-4 ring-1 ring-zs-gray sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base">{title}</h3>
        <Button variant="outline" size="lg" className="h-11 px-4" onClick={() => onEdit(step)}>
          <PencilIcon aria-hidden="true" />
          Ubah<span className="sr-only"> {title}</span>
        </Button>
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[12rem_1fr]">{children}</dl>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  const empty = children === null || children === undefined || children === false || children === "";
  return (
    <div className="flex flex-col gap-0.5 sm:contents">
      <dt className="font-semibold text-foreground">{label}</dt>
      <dd className="min-w-0 break-words whitespace-pre-line text-muted-foreground">{empty ? "-" : children}</dd>
    </div>
  );
}

function List({ items }: { items: string[] }) {
  if (items.length === 0) return <>-</>;
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
