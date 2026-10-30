// State form lamaran. Bentuknya sama persis dengan body JSON (ApplicationPayload), sehingga key
// error 422 seperti "cv.education.0.level" langsung menunjuk field dan id elemennya.

import type {
  AchievementItem,
  EducationItem,
  ExperienceItem,
  LanguageItem,
  OrganizationItem,
  ReferenceItem,
  SkillItem,
  TrainingItem,
} from "@/lib/career/career-api";

import type { ApplicationPayload, FieldErrors } from "../validation";

export type Draft = ApplicationPayload;

/** Setter berbasis key titik, mis. set("cv.education.0.level", "S1"). */
export type SetField = (key: string, value: unknown) => void;

export interface StepProps {
  draft: Draft;
  errors: FieldErrors;
  set: SetField;
}

// Enum yang belum dipilih disimpan sebagai "" supaya dropdown menampilkan "Pilih...".
// validateApplication (dan HRIS) menolaknya dengan pesan per field.
const UNSET = "" as never;

export const emptyEducation = (): EducationItem => ({
  level: UNSET,
  institution: "",
  major: "",
  start_year: null,
  end_year: null,
  score: "",
});
export const emptyExperience = (): ExperienceItem => ({
  organization: "",
  position: "",
  employment_type: UNSET,
  start_month: "",
  end_month: null,
  description: "",
});
export const emptyOrganization = (): OrganizationItem => ({
  name: "",
  role: "",
  start_year: null,
  end_year: null,
  description: "",
});
export const emptyTraining = (): TrainingItem => ({ name: "", organizer: "", year: null, certificate_number: "" });
export const emptySkill = (): SkillItem => ({ name: "", level: UNSET });
export const emptyLanguage = (): LanguageItem => ({ name: "", level: UNSET });
export const emptyAchievement = (): AchievementItem => ({ title: "", year: null, description: "" });
export const emptyReference = (): ReferenceItem => ({ name: "", relationship: "", organization: "", phone: "" });

export function initialDraft(jobSlug: string): Draft {
  return {
    job_slug: jobSlug,
    full_name: "",
    email: "",
    phone: "",
    gender: UNSET,
    birth_date: "",
    address: "",
    willing_other_position: false,
    consent: false,
    cv: {
      birth_place: "",
      domicile_city: "",
      summary: "",
      linkedin_url: "",
      portfolio_url: "",
      expected_salary: null,
      available_from: "",
      education: [emptyEducation()],
      experiences: [],
      organizations: [],
      trainings: [],
      skills: [emptySkill()],
      languages: [],
      achievements: [],
      references: [],
    },
  };
}

/**
 * Payload untuk validasi & Server Action. Di form, `end_year`/`end_month` bernilai `undefined` berarti
 * "masih menempuh / masih bekerja" (centang aktif, dropdown disembunyikan); ke API dikirim `null`.
 */
export function toPayload(draft: Draft): Draft {
  return {
    ...draft,
    cv: {
      ...draft.cv,
      education: draft.cv.education.map((e) => ({ ...e, end_year: e.end_year ?? null })),
      experiences: (draft.cv.experiences ?? []).map((e) => ({ ...e, end_month: e.end_month ?? null })),
    },
  };
}

/** Salin-ubah nilai pada path titik (indeks array berupa angka). */
export function setIn<T>(obj: T, path: string[], value: unknown): T {
  if (path.length === 0) return value as T;
  const [head, ...rest] = path;
  if (Array.isArray(obj)) {
    const copy = [...obj];
    copy[Number(head)] = setIn(copy[Number(head)], rest, value);
    return copy as T;
  }
  const record = (obj ?? {}) as Record<string, unknown>;
  return { ...record, [head]: setIn(record[head], rest, value) } as T;
}

/** Hapus error untuk key itu dan semua turunannya (mis. baris yang dihapus menggeser indeks). */
export function withoutErrors(errors: FieldErrors, key: string): FieldErrors {
  const keys = Object.keys(errors).filter((k) => k === key || k.startsWith(`${key}.`));
  if (keys.length === 0) return errors;
  const next = { ...errors };
  for (const k of keys) delete next[k];
  return next;
}

/** "350 KB" / "1,4 MB". */
export function formatBytes(bytes: number): string {
  const fmt = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
  if (bytes >= 1024 * 1024) return `${fmt.format(bytes / (1024 * 1024))} MB`;
  return `${fmt.format(Math.max(1, Math.round(bytes / 1024)))} KB`;
}

/** Tahun ini (WIB). */
export function currentYear(): number {
  return Number(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric" }).format(new Date()));
}

/** Daftar tahun menurun dari `max` ke `min`. */
export function yearRange(max: number, min: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, i) => max - i);
}
