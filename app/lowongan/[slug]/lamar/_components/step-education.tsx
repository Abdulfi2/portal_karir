"use client";

import { EDUCATION_LEVEL_LABELS, EDUCATION_LEVELS, LIMITS, type EducationItem } from "@/lib/career/career-api";

import { currentYear, emptyEducation, yearRange, type StepProps } from "./draft";
import { CheckboxField, SelectField, TextField, YearField } from "./fields";
import { RepeatableList } from "./repeatable-list";

export function StepEducation({ draft, errors, set }: StepProps) {
  const year = currentYear();
  const startYears = yearRange(year, LIMITS.minYear);
  const endYears = yearRange(year + 6, LIMITS.minYear);

  return (
    <RepeatableList<EducationItem>
      listKey="cv.education"
      title="Riwayat pendidikan"
      itemLabel="Pendidikan"
      description="Mulai dari pendidikan terakhir. Minimal satu."
      items={draft.cv.education}
      min={LIMITS.education.min}
      max={LIMITS.education.max}
      errors={errors}
      onChange={(items) => set("cv.education", items)}
      createItem={emptyEducation}
      renderItem={(item, _i, key) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              k={key("level")}
              label="Jenjang"
              required
              errors={errors}
              options={EDUCATION_LEVELS.map((l) => [l, EDUCATION_LEVEL_LABELS[l]] as const)}
              value={item.level}
              onChange={(v) => set(key("level"), v)}
            />
            <TextField
              k={key("score")}
              label="IPK / nilai"
              errors={errors}
              placeholder="3.45"
              maxLength={LIMITS.education.score}
              value={item.score}
              onChange={(v) => set(key("score"), v)}
            />
          </div>
          <TextField
            k={key("institution")}
            label="Nama sekolah / kampus"
            required
            errors={errors}
            maxLength={LIMITS.education.institution}
            value={item.institution}
            onChange={(v) => set(key("institution"), v)}
          />
          <TextField
            k={key("major")}
            label="Jurusan"
            errors={errors}
            maxLength={LIMITS.education.major}
            value={item.major}
            onChange={(v) => set(key("major"), v)}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <YearField
              k={key("start_year")}
              label="Tahun masuk"
              errors={errors}
              years={startYears}
              value={item.start_year}
              onChange={(v) => set(key("start_year"), v)}
            />
            {item.end_year !== undefined && (
              <YearField
                k={key("end_year")}
                label="Tahun lulus"
                errors={errors}
                years={endYears}
                hint="Boleh perkiraan bila belum lulus."
                value={item.end_year}
                onChange={(v) => set(key("end_year"), v)}
              />
            )}
          </div>
          <CheckboxField
            k={`${key("end_year")}-ongoing`}
            label="Masih menempuh pendidikan ini"
            errors={{}}
            checked={item.end_year === undefined}
            // undefined = "masih menempuh" (dikirim tanpa end_year, sama dengan null bagi HRIS);
            // null = belum dipilih. Membedakan keduanya agar dropdown tahun lulus bisa disembunyikan.
            onChange={(c) => set(key("end_year"), c ? undefined : null)}
          />
        </>
      )}
    />
  );
}
