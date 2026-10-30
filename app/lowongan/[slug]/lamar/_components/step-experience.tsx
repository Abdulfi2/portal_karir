"use client";

import {
  EMPLOYMENT_TYPE_LABELS,
  EMPLOYMENT_TYPES,
  LIMITS,
  type ExperienceItem,
  type OrganizationItem,
} from "@/lib/career/career-api";

import { currentYear, emptyExperience, emptyOrganization, yearRange, type StepProps } from "./draft";
import { CheckboxField, SelectField, TextareaField, TextField, YearField } from "./fields";
import { MonthInput } from "./month-input";
import { RepeatableList } from "./repeatable-list";

export function StepExperience({
  draft,
  errors,
  set,
  noExperience,
  onNoExperienceChange,
}: StepProps & { noExperience: boolean; onNoExperienceChange: (value: boolean) => void }) {
  const years = yearRange(currentYear(), LIMITS.minYear);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-6">
        <CheckboxField
          k="no-experience"
          label="Saya belum punya pengalaman kerja"
          hint="Lulusan baru boleh melewati bagian pengalaman kerja."
          errors={{}}
          checked={noExperience}
          onChange={(c) => {
            onNoExperienceChange(c);
            if (c) set("cv.experiences", []);
          }}
        />

        {!noExperience && (
          <RepeatableList<ExperienceItem>
            listKey="cv.experiences"
            title="Pengalaman kerja"
            itemLabel="Pengalaman"
            description="Termasuk magang, kerja paruh waktu, dan relawan. Mulai dari yang terbaru."
            items={draft.cv.experiences ?? []}
            max={LIMITS.experiences.max}
            errors={errors}
            onChange={(items) => set("cv.experiences", items)}
            createItem={emptyExperience}
            emptyText="Belum ada pengalaman kerja yang ditambahkan."
            renderItem={(item, _i, key) => (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    k={key("organization")}
                    label="Nama perusahaan / lembaga"
                    required
                    errors={errors}
                    maxLength={LIMITS.experiences.organization}
                    value={item.organization}
                    onChange={(v) => set(key("organization"), v)}
                  />
                  <TextField
                    k={key("position")}
                    label="Jabatan"
                    required
                    errors={errors}
                    maxLength={LIMITS.experiences.position}
                    value={item.position}
                    onChange={(v) => set(key("position"), v)}
                  />
                </div>
                <SelectField
                  k={key("employment_type")}
                  label="Jenis pekerjaan"
                  required
                  errors={errors}
                  options={EMPLOYMENT_TYPES.map((t) => [t, EMPLOYMENT_TYPE_LABELS[t]] as const)}
                  value={item.employment_type}
                  onChange={(v) => set(key("employment_type"), v)}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <MonthInput
                    k={key("start_month")}
                    label="Mulai"
                    required
                    errors={errors}
                    value={item.start_month}
                    onChange={(v) => set(key("start_month"), v)}
                  />
                  {item.end_month !== undefined && (
                    <MonthInput
                      k={key("end_month")}
                      label="Selesai"
                      errors={errors}
                      value={item.end_month}
                      onChange={(v) => set(key("end_month"), v || null)}
                    />
                  )}
                </div>
                <CheckboxField
                  k={`${key("end_month")}-current`}
                  label="Masih bekerja di sini"
                  errors={{}}
                  checked={item.end_month === undefined}
                  // undefined = masih bekerja (dikirim null lewat toPayload); null = belum dipilih.
                  onChange={(c) => set(key("end_month"), c ? undefined : null)}
                />
                <TextareaField
                  k={key("description")}
                  label="Uraian tugas"
                  errors={errors}
                  maxLength={LIMITS.experiences.description}
                  value={item.description}
                  onChange={(v) => set(key("description"), v)}
                />
              </>
            )}
          />
        )}
      </div>

      <RepeatableList<OrganizationItem>
        listKey="cv.organizations"
        title="Pengalaman organisasi"
        itemLabel="Organisasi"
        description="Opsional. Mis. OSIS, BEM, karang taruna, komunitas."
        items={draft.cv.organizations ?? []}
        max={LIMITS.organizations.max}
        errors={errors}
        onChange={(items) => set("cv.organizations", items)}
        createItem={emptyOrganization}
        renderItem={(item, _i, key) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                k={key("name")}
                label="Nama organisasi"
                required
                errors={errors}
                maxLength={LIMITS.organizations.name}
                value={item.name}
                onChange={(v) => set(key("name"), v)}
              />
              <TextField
                k={key("role")}
                label="Peran / jabatan"
                required
                errors={errors}
                maxLength={LIMITS.organizations.role}
                value={item.role}
                onChange={(v) => set(key("role"), v)}
              />
              <YearField
                k={key("start_year")}
                label="Tahun mulai"
                errors={errors}
                years={years}
                value={item.start_year}
                onChange={(v) => set(key("start_year"), v)}
              />
              <YearField
                k={key("end_year")}
                label="Tahun selesai"
                errors={errors}
                years={years}
                value={item.end_year}
                onChange={(v) => set(key("end_year"), v)}
              />
            </div>
            <TextareaField
              k={key("description")}
              label="Uraian kegiatan"
              errors={errors}
              maxLength={LIMITS.organizations.description}
              value={item.description}
              onChange={(v) => set(key("description"), v)}
            />
          </>
        )}
      />
    </div>
  );
}
