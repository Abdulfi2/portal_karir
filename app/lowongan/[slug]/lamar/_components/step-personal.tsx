"use client";

import { FieldGroup } from "@/components/ui/field";
import { GENDER_LABELS, GENDERS, LIMITS } from "@/lib/career/career-api";

import type { StepProps } from "./draft";
import { SelectField, TextareaField, TextField } from "./fields";

export function StepPersonal({ draft, errors, set }: StepProps) {
  const summaryLength = draft.cv.summary.trim().length;
  const summaryHint =
    summaryLength < LIMITS.summaryMin
      ? `${summaryLength}/${LIMITS.summaryMax} karakter. Minimal ${LIMITS.summaryMin}, kurang ${LIMITS.summaryMin - summaryLength} lagi.`
      : `${summaryLength}/${LIMITS.summaryMax} karakter. Sisa ${LIMITS.summaryMax - summaryLength}.`;

  return (
    <FieldGroup>
      <TextField
        k="full_name"
        label="Nama lengkap"
        required
        errors={errors}
        autoComplete="name"
        maxLength={LIMITS.fullName}
        value={draft.full_name}
        onChange={(v) => set("full_name", v)}
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          k="email"
          label="Email"
          required
          errors={errors}
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={LIMITS.email}
          hint="Dipakai untuk cek status lamaran."
          value={draft.email}
          onChange={(v) => set("email", v)}
        />
        <TextField
          k="phone"
          label="No. HP"
          required
          errors={errors}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="081234567890"
          maxLength={LIMITS.phone}
          value={draft.phone}
          onChange={(v) => set("phone", v)}
        />
        <SelectField
          k="gender"
          label="Jenis kelamin"
          required
          errors={errors}
          options={GENDERS.map((g) => [g, GENDER_LABELS[g]] as const)}
          value={draft.gender}
          onChange={(v) => set("gender", v)}
        />
        <TextField
          k="birth_date"
          label="Tanggal lahir"
          required
          errors={errors}
          type="date"
          autoComplete="bday"
          value={draft.birth_date}
          onChange={(v) => set("birth_date", v)}
        />
        <TextField
          k="cv.birth_place"
          label="Tempat lahir"
          required
          errors={errors}
          maxLength={LIMITS.birthPlace}
          value={draft.cv.birth_place}
          onChange={(v) => set("cv.birth_place", v)}
        />
        <TextField
          k="cv.domicile_city"
          label="Kota domisili"
          required
          errors={errors}
          autoComplete="address-level2"
          maxLength={LIMITS.domicileCity}
          hint="Kota tempat Anda tinggal saat ini."
          value={draft.cv.domicile_city}
          onChange={(v) => set("cv.domicile_city", v)}
        />
      </div>

      <TextareaField
        k="address"
        label="Alamat"
        required
        errors={errors}
        maxLength={LIMITS.address}
        value={draft.address}
        onChange={(v) => set("address", v)}
      />

      <TextareaField
        k="cv.summary"
        label="Ringkasan profil"
        required
        errors={errors}
        rows={5}
        maxLength={LIMITS.summaryMax}
        hint={summaryHint}
        value={draft.cv.summary}
        onChange={(v) => set("cv.summary", v)}
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          k="cv.linkedin_url"
          label="Profil LinkedIn"
          errors={errors}
          type="url"
          inputMode="url"
          placeholder="https://www.linkedin.com/in/..."
          maxLength={LIMITS.url}
          value={draft.cv.linkedin_url}
          onChange={(v) => set("cv.linkedin_url", v)}
        />
        <TextField
          k="cv.portfolio_url"
          label="Portofolio"
          errors={errors}
          type="url"
          inputMode="url"
          placeholder="https://..."
          maxLength={LIMITS.url}
          value={draft.cv.portfolio_url}
          onChange={(v) => set("cv.portfolio_url", v)}
        />
      </div>
    </FieldGroup>
  );
}
