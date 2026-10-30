"use client";

import {
  LANGUAGE_LEVEL_LABELS,
  LANGUAGE_LEVELS,
  LIMITS,
  SKILL_LEVEL_LABELS,
  SKILL_LEVELS,
  type AchievementItem,
  type LanguageItem,
  type SkillItem,
  type TrainingItem,
} from "@/lib/career/career-api";

import {
  currentYear,
  emptyAchievement,
  emptyLanguage,
  emptySkill,
  emptyTraining,
  yearRange,
  type StepProps,
} from "./draft";
import { SelectField, TextareaField, TextField, YearField } from "./fields";
import { RepeatableList } from "./repeatable-list";

export function StepSkills({ draft, errors, set }: StepProps) {
  const years = yearRange(currentYear(), LIMITS.minYear);

  return (
    <div className="flex flex-col gap-10">
      <RepeatableList<SkillItem>
        listKey="cv.skills"
        title="Keahlian"
        itemLabel="Keahlian"
        description="Minimal satu. Nama keahlian tidak boleh dobel."
        items={draft.cv.skills}
        min={LIMITS.skills.min}
        max={LIMITS.skills.max}
        errors={errors}
        onChange={(items) => set("cv.skills", items)}
        createItem={emptySkill}
        renderItem={(item, _i, key) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              k={key("name")}
              label="Nama keahlian"
              required
              errors={errors}
              placeholder="Microsoft Excel"
              maxLength={LIMITS.skills.name}
              value={item.name}
              onChange={(v) => set(key("name"), v)}
            />
            <SelectField
              k={key("level")}
              label="Tingkat"
              required
              errors={errors}
              options={SKILL_LEVELS.map((l) => [l, SKILL_LEVEL_LABELS[l]] as const)}
              value={item.level}
              onChange={(v) => set(key("level"), v)}
            />
          </div>
        )}
      />

      <RepeatableList<LanguageItem>
        listKey="cv.languages"
        title="Bahasa"
        itemLabel="Bahasa"
        description="Opsional."
        items={draft.cv.languages ?? []}
        max={LIMITS.languages.max}
        errors={errors}
        onChange={(items) => set("cv.languages", items)}
        createItem={emptyLanguage}
        renderItem={(item, _i, key) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              k={key("name")}
              label="Bahasa"
              required
              errors={errors}
              placeholder="Bahasa Inggris"
              maxLength={LIMITS.languages.name}
              value={item.name}
              onChange={(v) => set(key("name"), v)}
            />
            <SelectField
              k={key("level")}
              label="Tingkat"
              required
              errors={errors}
              options={LANGUAGE_LEVELS.map((l) => [l, LANGUAGE_LEVEL_LABELS[l]] as const)}
              value={item.level}
              onChange={(v) => set(key("level"), v)}
            />
          </div>
        )}
      />

      <RepeatableList<TrainingItem>
        listKey="cv.trainings"
        title="Pelatihan & sertifikasi"
        itemLabel="Pelatihan"
        description="Opsional."
        items={draft.cv.trainings ?? []}
        max={LIMITS.trainings.max}
        errors={errors}
        onChange={(items) => set("cv.trainings", items)}
        createItem={emptyTraining}
        renderItem={(item, _i, key) => (
          <>
            <TextField
              k={key("name")}
              label="Nama pelatihan"
              required
              errors={errors}
              maxLength={LIMITS.trainings.name}
              value={item.name}
              onChange={(v) => set(key("name"), v)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                k={key("organizer")}
                label="Penyelenggara"
                errors={errors}
                maxLength={LIMITS.trainings.organizer}
                value={item.organizer}
                onChange={(v) => set(key("organizer"), v)}
              />
              <YearField
                k={key("year")}
                label="Tahun"
                errors={errors}
                years={years}
                value={item.year}
                onChange={(v) => set(key("year"), v)}
              />
            </div>
            <TextField
              k={key("certificate_number")}
              label="Nomor sertifikat"
              errors={errors}
              maxLength={LIMITS.trainings.certificateNumber}
              value={item.certificate_number}
              onChange={(v) => set(key("certificate_number"), v)}
            />
          </>
        )}
      />

      <RepeatableList<AchievementItem>
        listKey="cv.achievements"
        title="Prestasi"
        itemLabel="Prestasi"
        description="Opsional."
        items={draft.cv.achievements ?? []}
        max={LIMITS.achievements.max}
        errors={errors}
        onChange={(items) => set("cv.achievements", items)}
        createItem={emptyAchievement}
        renderItem={(item, _i, key) => (
          <>
            <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
              <TextField
                k={key("title")}
                label="Nama prestasi"
                required
                errors={errors}
                maxLength={LIMITS.achievements.title}
                value={item.title}
                onChange={(v) => set(key("title"), v)}
              />
              <YearField
                k={key("year")}
                label="Tahun"
                errors={errors}
                years={years}
                value={item.year}
                onChange={(v) => set(key("year"), v)}
              />
            </div>
            <TextareaField
              k={key("description")}
              label="Keterangan"
              errors={errors}
              maxLength={LIMITS.achievements.description}
              value={item.description}
              onChange={(v) => set(key("description"), v)}
            />
          </>
        )}
      />
    </div>
  );
}
