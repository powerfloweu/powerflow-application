"use client";

import React from "react";
import Link from "next/link";
import EntryCard from "@/app/components/EntryCard";
import TagChip from "@/app/components/TagChip";
import {
  type Sentiment,
  type JournalEntry,
  THEME_DEFS,
  detectThemesWithCount,
  detectSentiment,
} from "@/lib/journal";
import {
  TRAINING_QUESTIONS,
  TRAINING_KEYS,
  MAX_JOURNAL_PROMPTS,
  MAIN_LIFTS,
  resolvePromptLabels,
  type TrainingEntry,
  type TrainingSet,
} from "@/lib/training";
import { ymdLocal } from "@/lib/date";
import { DateTabs, offsetDate } from "@/app/components/DateTabs";
import { useT } from "@/lib/i18n";
import { weekLabel, type WeeklyCheckin, type MonthlyCheckin } from "@/lib/weeklyCheckin";
import VoicePhotoCapture, { type ParsedResult } from "@/app/components/VoicePhotoCapture";
import { useWeeklyCheckin } from "@/app/components/WeeklyCheckinContext";
import { effectiveTier, canAccessPR } from "@/lib/plan";

/** Map TRAINING_QUESTIONS keys to journal-dict translation keys */
const TRAINING_QKEY: Record<string, string> = {
  thoughts_before: "journal.qThoughtsBefore",
  thoughts_after: "journal.qThoughtsAfter",
  what_went_well: "journal.qWentWell",
  frustrations: "journal.qFrustrations",
  next_session: "journal.qNextSession",
};

// ── Types ─────────────────────────────────────────────────────────────────────

/** Unified feed item — either a quick journal entry or a training day log */
type FeedItem =
  | { kind: "journal";  entry: JournalEntry }
  | { kind: "training"; entry: TrainingEntry };

type UserProfile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  role: "athlete" | "coach";
  coach_id: string | null;
  ai_access?: boolean;
  self_talk_mode?: string;
  plan_tier?: string;
  course_access?: boolean;
  test_access?: boolean;
  journal_prompt_labels?: string[] | null;
  coach_journal_prompt_labels?: string[] | null;
  coach_display_name?: string | null;
  set_logging_pilot?: boolean;
};

type CoachFeedbackItem = {
  content: string;
  created_at: string;
  coach_name: string;
};

/** Coach feedback on a weekly check-in. `audio_url` is a signed, expiring URL. */
type CheckinFeedbackItem = {
  content: string | null;
  audio_url: string | null;
  created_at: string;
  coach_name: string;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function detectThemesForEntry(text: string, sentiment: Sentiment): string[] {
  return THEME_DEFS
    .filter((def) => def.keywords.some((kw) => text.toLowerCase().includes(kw)))
    .map((def) => def.label);
}

function timeSinceJournal(
  iso: string,
  t: (key: string, vars?: Record<string, string | number>) => string,
): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffH   = Math.floor(diffMs / 3600000);
  const diffD   = Math.floor(diffMs / 86400000);
  if (diffMin < 1)  return t("journal.justNow");
  if (diffMin < 60) return t("journal.minAgo", { n: diffMin });
  if (diffH   < 24) return t("journal.hAgo", { n: diffH });
  return t("journal.dAgo", { n: diffD });
}

function localeForDate(loc: string): string {
  if (loc === "de") return "de-DE";
  if (loc === "hu") return "hu-HU";
  return "en-GB";
}

function dayLabel(
  d: Date,
  t: (key: string) => string,
  loc: string,
) {
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString())     return t("journal.today");
  if (d.toDateString() === yesterday.toDateString()) return t("journal.yesterday");
  return d.toLocaleDateString(localeForDate(loc), { weekday: "long", day: "numeric", month: "short" });
}

/** Returns a date string for a feed item — used for grouping by day */
function feedItemDate(item: FeedItem): Date {
  if (item.kind === "journal") return new Date(item.entry.created_at);
  // entry_date is YYYY-MM-DD local — parse at noon to avoid timezone edge cases
  return new Date(item.entry.entry_date + "T12:00:00");
}

function groupByDay(items: FeedItem[]): [string, FeedItem[]][] {
  const map = new Map<string, FeedItem[]>();
  const sorted = [...items].sort(
    (a, b) => feedItemDate(b).getTime() - feedItemDate(a).getTime(),
  );
  for (const item of sorted) {
    const key = feedItemDate(item).toDateString();
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return Array.from(map.entries());
}

function weekEntries(entries: JournalEntry[]) {
  const cut = new Date(); cut.setDate(cut.getDate() - 7);
  return entries.filter((e) => new Date(e.created_at) >= cut);
}

function streak(entries: JournalEntry[]) {
  if (!entries.length) return 0;
  let s = 0;
  const d = new Date();
  while (true) {
    if (entries.some((e) => new Date(e.created_at).toDateString() === d.toDateString())) {
      s++;
      d.setDate(d.getDate() - 1);
    } else break;
  }
  return s;
}

function shouldPromptCoach(entries: JournalEntry[], profile: UserProfile | null): boolean {
  if (!profile || profile.role !== "athlete" || profile.coach_id) return false;
  if (entries.length < 5) return false;
  const oldest = new Date(entries[entries.length - 1].created_at);
  const daysSinceFirst = (Date.now() - oldest.getTime()) / 86400000;
  return daysSinceFirst >= 14;
}

// ── Sentiment donut ────────────────────────────────────────────────────────────

function SentimentDonut({ pos, neg, neu }: { pos: number; neg: number; neu: number }) {
  const total = pos + neg + neu;
  const r = 28;
  const circ = 2 * Math.PI * r;

  if (total === 0) {
    return (
      <svg viewBox="0 0 72 72" className="w-[72px] h-[72px]">
        <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="9" />
        <text x="36" y="40" textAnchor="middle" fill="rgba(255,255,255,0.25)" fontSize="10" fontFamily="sans-serif">–</text>
      </svg>
    );
  }

  const segs = [
    { ratio: pos / total, stroke: "rgb(52,211,153)"  },
    { ratio: neg / total, stroke: "rgb(251,113,133)" },
    { ratio: neu / total, stroke: "rgb(125,211,252)" },
  ];

  let cum = 0;
  return (
    <svg viewBox="0 0 72 72" className="w-[72px] h-[72px] -rotate-90">
      <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="9" />
      {segs.map((s, i) => {
        if (s.ratio === 0) { cum += s.ratio * circ; return null; }
        const dash = s.ratio * circ;
        const el = (
          <circle key={i} cx="36" cy="36" r={r} fill="none" stroke={s.stroke}
            strokeWidth="9" strokeDasharray={`${dash} ${circ}`} strokeDashoffset={-cum} />
        );
        cum += dash;
        return el;
      })}
      <text x="36" y="40" textAnchor="middle" fill="white" fontSize="13" fontWeight="bold"
        fontFamily="sans-serif" transform="rotate(90 36 36)">
        {Math.round((pos / total) * 100)}%
      </text>
    </svg>
  );
}

// ── 7-day bar chart ────────────────────────────────────────────────────────────

function WeekBar({ entries }: { entries: JournalEntry[] }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const key = d.toDateString();
    const dayEntries = entries.filter((e) => new Date(e.created_at).toDateString() === key);
    const pos = dayEntries.filter((e) => e.sentiment === "positive").length;
    const neg = dayEntries.filter((e) => e.sentiment === "negative").length;
    const neu = dayEntries.filter((e) => e.sentiment === "neutral").length;
    return {
      label: d.toLocaleDateString("en-GB", { weekday: "short" }).slice(0, 1),
      total: dayEntries.length, pos, neg, neu,
    };
  });
  const maxTotal = Math.max(...days.map((d) => d.total), 1);

  return (
    <div className="flex items-end gap-[5px] h-14 w-full">
      {days.map((d, i) => {
        const h = (d.total / maxTotal) * 48;
        const isToday = i === 6;
        return (
          <div key={i} className="flex flex-col items-center gap-1 flex-1">
            {d.total > 0 ? (
              <div className="w-full rounded-sm overflow-hidden flex flex-col-reverse"
                style={{ height: `${Math.max(h, 4)}px` }} title={`${d.total} entries`}>
                {d.pos > 0 && <div className="bg-emerald-400/70" style={{ height: `${(d.pos / d.total) * 100}%` }} />}
                {d.neg > 0 && <div className="bg-rose-400/70"    style={{ height: `${(d.neg / d.total) * 100}%` }} />}
                {d.neu > 0 && <div className="bg-sky-400/50"     style={{ height: `${(d.neu / d.total) * 100}%` }} />}
              </div>
            ) : (
              <div className="w-full rounded-sm bg-white/5" style={{ height: "4px" }} />
            )}
            <span className={`font-saira text-[9px] uppercase tracking-wide ${isToday ? "text-purple-300" : "text-zinc-400"}`}>
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Tells an athlete their coach reads this — before they write, not after.
 *
 * Journal entries and training logs are visible to a linked coach by default.
 * Nothing in the composer said so, and the @mention picker ("Notify your
 * coach") actively implied the opposite: that a coach only sees what you
 * deliberately send them. Someone writing about drinking, guilt or sleep
 * deserves to know who is going to read it.
 *
 * Renders nothing for athletes with no coach.
 */
function CoachVisibilityNotice({ coachName }: { coachName?: string | null }) {
  const { t } = useT();
  if (!coachName) return null;

  const firstName = coachName.trim().split(/\s+/)[0];
  return (
    <p className="mb-3 flex items-start gap-2 font-saira text-[11px] leading-relaxed text-zinc-400">
      <span aria-hidden="true" className="mt-px flex-shrink-0">👁</span>
      <span>{t("journal.coachCanSeeEntries").replace("{coach}", firstName)}</span>
    </p>
  );
}

// ── Today's sets (pilot) ───────────────────────────────────────────────────────
// Optional, collapsible, shown only when the athlete's set_logging_pilot flag
// is on. Only ever wired up for today's entry — a back-dated set is rarely
// accurate and the pilot is about capturing the habit as it happens.

function TodaysSets({ entryId }: { entryId: string }) {
  const { t } = useT();
  const [open, setOpen]             = React.useState(false);
  const [loggedSets, setLoggedSets] = React.useState<TrainingSet[]>([]);
  const [exercise, setExercise]     = React.useState("");
  const [load, setLoad]             = React.useState("");
  const [reps, setReps]             = React.useState("");
  const [rpe, setRpe]               = React.useState("");
  const [adding, setAdding]         = React.useState(false);
  const [error, setError]           = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch(`/api/training/sets?entry_id=${entryId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => { if (!cancelled) setLoggedSets(Array.isArray(data) ? data : []); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [entryId]);

  const canAdd = exercise.trim().length > 0 && Number(reps) >= 1 && !adding;

  const postSet = async (payload: Record<string, unknown>): Promise<TrainingSet | null> => {
    setAdding(true);
    setError(null);
    try {
      const res = await fetch("/api/training/sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ training_entry_id: entryId, ...payload }),
      });
      if (!res.ok) throw new Error("Save failed");
      const { id } = await res.json() as { id: string };
      return {
        id,
        training_entry_id: entryId,
        user_id: "",
        exercise: String(payload.exercise),
        load_kg: (payload.load_kg as number | null) ?? null,
        sets: 1,
        reps: payload.reps as number,
        rpe: (payload.rpe as number | null) ?? null,
        bar_speed_mps: null,
        note: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    } catch {
      setError(t("journal.setSaveFailed"));
      return null;
    } finally {
      setAdding(false);
    }
  };

  const handleAdd = async () => {
    if (!canAdd) return;
    const saved = await postSet({
      exercise: exercise.trim(),
      load_kg: load.trim() ? Number(load) : null,
      reps: Number(reps),
      rpe: rpe.trim() ? Number(rpe) : null,
    });
    if (saved) {
      setLoggedSets((prev) => [...prev, saved]);
      setLoad(""); // keep exercise/reps/rpe — most back-off sets repeat them
    }
  };

  const handleRepeatLast = async () => {
    const last = loggedSets[loggedSets.length - 1];
    if (!last || adding) return;
    const saved = await postSet({
      exercise: last.exercise,
      load_kg: last.load_kg,
      reps: last.reps,
      rpe: last.rpe,
    });
    if (saved) setLoggedSets((prev) => [...prev, saved]);
  };

  const handleDelete = async (id: string) => {
    setLoggedSets((prev) => prev.filter((s) => s.id !== id));
    fetch(`/api/training/sets?id=${id}`, { method: "DELETE" }).catch(() => {});
  };

  return (
    <div className="mt-4 pt-4 border-t border-white/10">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 font-saira text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-300"
      >
        <span>{t("journal.setsHeading")}</span>
        <span className={`transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          {loggedSets.length > 0 && (
            <div className="space-y-1.5">
              {loggedSets.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                  <p className="font-saira text-xs text-zinc-200">
                    <span className="font-semibold">{s.exercise}</span>{" "}{s.reps} {t("journal.setsReps")}
                    {s.load_kg != null && <> @ {s.load_kg}kg</>}
                    {s.rpe != null && <span className="text-zinc-400"> · RPE {s.rpe}</span>}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleDelete(s.id)}
                    className="font-saira text-xs text-zinc-500 hover:text-red-400 transition flex-shrink-0"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            {MAIN_LIFTS.map((lift) => (
              <button
                key={lift}
                type="button"
                onClick={() => setExercise(lift)}
                className={`rounded-full px-3 py-1 font-saira text-[11px] capitalize border transition ${
                  exercise === lift
                    ? "border-purple-400/60 bg-purple-500/20 text-purple-200"
                    : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-purple-400/30"
                }`}
              >
                {lift}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
            placeholder={t("journal.setsExercisePlaceholder")}
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-saira text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-purple-400/50 focus:ring-1 focus:ring-purple-500/30"
          />

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number" inputMode="decimal" min="0" step="0.5"
              value={load} onChange={(e) => setLoad(e.target.value)}
              placeholder={t("journal.setsLoadPlaceholder")}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-saira text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-purple-400/50 focus:ring-1 focus:ring-purple-500/30"
            />
            <input
              type="number" inputMode="numeric" min="1" step="1"
              value={reps} onChange={(e) => setReps(e.target.value)}
              placeholder={t("journal.setsRepsPlaceholder")}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-saira text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-purple-400/50 focus:ring-1 focus:ring-purple-500/30"
            />
            <input
              type="number" inputMode="decimal" min="5" max="10" step="0.5"
              value={rpe} onChange={(e) => setRpe(e.target.value)}
              placeholder={t("journal.setsRpePlaceholder")}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-saira text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-purple-400/50 focus:ring-1 focus:ring-purple-500/30"
            />
          </div>

          {error && <p className="font-saira text-[11px] text-red-400">{error}</p>}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleAdd}
              disabled={!canAdd}
              className={`flex-1 rounded-full px-4 py-2 font-saira text-[11px] font-semibold uppercase tracking-[0.18em] transition ${
                canAdd ? "bg-purple-500 text-white hover:bg-purple-400" : "bg-purple-500/20 text-purple-500/50 cursor-not-allowed"
              }`}
            >
              {t("journal.setsAddBtn")}
            </button>
            {loggedSets.length > 0 && (
              <button
                type="button"
                onClick={handleRepeatLast}
                disabled={adding}
                className="flex-1 rounded-full px-4 py-2 font-saira text-[11px] font-semibold uppercase tracking-[0.18em] border border-purple-500/30 text-purple-200 hover:bg-purple-500/10 transition disabled:opacity-50"
              >
                {t("journal.setsRepeatBtn")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Training journal form (shown when today is a training day) ────────────────

function TrainingJournalForm({
  entry,
  onSave,
  promptLabels,
  coachName,
  showSets = false,
}: {
  entry: TrainingEntry;
  onSave: (updated: TrainingEntry) => void;
  promptLabels: string[];
  coachName?: string | null;
  showSets?: boolean;
}) {
  const { t } = useT();
  const [answers, setAnswers] = React.useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const q of TRAINING_QUESTIONS) {
      init[q.key] = (entry[q.key] as string | null) ?? "";
    }
    return init;
  });
  const [saving, setSaving]       = React.useState(false);
  const [saved, setSaved]         = React.useState(false);
  const [error, setError]         = React.useState<string | null>(null);
  const [aiFilled, setAiFilled]   = React.useState(false);
  const [aiProcessing, setAiProcessing] = React.useState(false);

  function handleAiParsed(result: ParsedResult) {
    if (result.type !== "training") return;
    setAnswers((prev) => {
      const updated = { ...prev };
      for (const q of TRAINING_QUESTIONS) {
        const val = (result as Record<string, string | undefined>)[q.key];
        if (val) updated[q.key] = val;
      }
      return updated;
    });
    setAiFilled(true);
    setTimeout(() => setAiFilled(false), 3000);
  }

  const hasAny = promptLabels.some((_, i) => answers[TRAINING_KEYS[i]]?.trim().length > 0);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {
        entry_date: entry.entry_date,
        is_training_day: true,
        mood_rating: entry.mood_rating ?? null,
      };
      for (const q of TRAINING_QUESTIONS) {
        body[q.key] = answers[q.key].trim() || null;
      }
      const res = await fetch("/api/training/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Save failed");
      onSave({ ...entry, ...body } as TrainingEntry);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError(t("journal.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border border-purple-500/20 bg-gradient-to-br from-purple-600/10 via-fuchsia-500/5 to-transparent p-5 sm:p-6 shadow-[0_16px_40px_rgba(126,34,206,0.15)]">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-base">🏋️</span>
          <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.26em] text-purple-300">
            {t("journal.trainingDay")}
          </p>
        </div>
        <VoicePhotoCapture
          mode="training"
          onParsed={handleAiParsed}
          onProcessingChange={setAiProcessing}
        />
      </div>

      <CoachVisibilityNotice coachName={coachName} />

      {aiFilled && (
        <div className="mb-3 rounded-xl border border-emerald-500/20 bg-emerald-500/8 px-3 py-2 font-saira text-[10px] text-emerald-300">
          ✓ AI filled in your fields — review and save when ready
        </div>
      )}

      <div className="space-y-4">
        {promptLabels.map((label, i) => {
          const key = TRAINING_KEYS[i];
          return (
            <div key={key}>
              <label className="block font-saira text-xs text-zinc-400 mb-1.5">
                {label}
              </label>
              <textarea
                rows={2}
                value={answers[key]}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [key]: e.target.value }))}
                className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 font-saira text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-purple-400/50 focus:ring-1 focus:ring-purple-500/30"
                placeholder="…"
              />
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-3">
        {!hasAny && !saving && !saved && (
          <p className="font-saira text-[10px] text-zinc-500 flex-1">
            {t("journal.fillOneToSave")}
          </p>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={!hasAny || saving || aiProcessing}
          className={`ml-auto rounded-full px-5 py-2.5 sm:py-1.5 font-saira text-[11px] font-semibold uppercase tracking-[0.2em] transition ${
            saved ? "bg-emerald-500 text-white"
            : hasAny && !saving && !aiProcessing ? "bg-purple-500 text-white hover:bg-purple-400"
            : "bg-purple-500/20 text-purple-500/50 cursor-not-allowed"
          }`}
        >
          {saved ? t("common.saved") : saving ? t("common.saving") : t("common.save")}
        </button>
      </div>
      {error && <p className="mt-2 font-saira text-[11px] text-red-400">{error}</p>}

      {showSets && <TodaysSets entryId={entry.id} />}
    </div>
  );
}

// ── Prompt customizer (PR-tier athletes, no coach override) ───────────────────

function PromptCustomizer({
  currentLabels,
  defaultLabels,
  onSaved,
}: {
  currentLabels: string[];
  defaultLabels: string[];
  onSaved: (labels: string[] | null) => void;
}) {
  const { t } = useT();
  const [open, setOpen]       = React.useState(false);
  const [fields, setFields]   = React.useState<string[]>(() => {
    const base = Array.from({ length: MAX_JOURNAL_PROMPTS }, (_, i) => currentLabels[i] ?? "");
    return base;
  });
  const [saving, setSaving]   = React.useState(false);
  const [saved, setSaved]     = React.useState(false);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const cleaned = fields.map((f) => f.trim());
      await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journal_prompt_labels: cleaned }),
      });
      const nonEmpty = cleaned.filter(Boolean);
      onSaved(nonEmpty.length ? nonEmpty : null);
      setSaved(true);
      setTimeout(() => { setSaved(false); setOpen(false); }, 1500);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journal_prompt_labels: null }),
      });
      onSaved(null);
      setFields(Array.from({ length: MAX_JOURNAL_PROMPTS }, (_, i) => defaultLabels[i] ?? ""));
      setSaved(true);
      setTimeout(() => { setSaved(false); setOpen(false); }, 1500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="font-saira text-[11px] text-zinc-500 hover:text-purple-300 transition underline underline-offset-2"
      >
        {t("journal.customizePromptsBtn")}
      </button>

      {open && (
        <div className="mt-3 rounded-2xl border border-white/8 bg-white/[0.03] p-5 space-y-4">
          <div>
            <p className="font-saira text-xs font-semibold text-purple-200">
              {t("journal.customizePromptsTitle")}
            </p>
            <p className="mt-1 font-saira text-[11px] text-zinc-400">
              {t("journal.customizePromptsBody")}
            </p>
          </div>

          <div className="space-y-2">
            {fields.map((val, i) => (
              <input
                key={i}
                type="text"
                value={val}
                onChange={(e) => setFields((prev) => {
                  const next = [...prev];
                  next[i] = e.target.value;
                  return next;
                })}
                placeholder={t("journal.customizePromptsPlaceholder").replace("{n}", String(i + 1))}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 font-saira text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-purple-400/50 focus:ring-1 focus:ring-purple-500/30"
              />
            ))}
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="font-saira text-[11px] text-zinc-500 hover:text-zinc-300 transition underline underline-offset-2 disabled:opacity-40"
            >
              {t("journal.customizePromptsReset")}
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className={`ml-auto rounded-full px-5 py-2 font-saira text-[11px] font-semibold uppercase tracking-[0.2em] transition ${
                saved ? "bg-emerald-500 text-white" : "bg-purple-500 text-white hover:bg-purple-400 disabled:opacity-40"
              }`}
            >
              {saved ? t("journal.customizePromptsSaved") : saving ? t("common.saving") : t("journal.customizePromptsSave")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Quick entry form ───────────────────────────────────────────────────────────

function QuickEntry({ onAdd, coachName }: { onAdd: (e: JournalEntry) => void; coachName?: string | null }) {
  const { t } = useT();
  const [text, setText]               = React.useState("");
  const [submitting, setSubmitting]   = React.useState(false);
  const [submitted, setSubmitted]     = React.useState(false);
  const [error, setError]             = React.useState<string | null>(null);
  const [aiProcessing, setAiProcessing] = React.useState(false);
  const [showMention, setShowMention]   = React.useState(false);
  const [mentionStart, setMentionStart] = React.useState(-1);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  // First word of coach's display name — used as the @tag
  const coachFirstName = coachName ? coachName.split(" ")[0] : null;

  function handleAiParsed(result: ParsedResult) {
    if (result.type === "journal" && result.content) {
      setText(result.content);
      setShowMention(false);
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const cursor = e.target.selectionStart ?? val.length;
    setText(val);

    if (coachFirstName) {
      const beforeCursor = val.slice(0, cursor);
      const atMatch = beforeCursor.match(/@(\w*)$/);
      if (atMatch) {
        const partial = atMatch[1].toLowerCase();
        if (coachFirstName.toLowerCase().startsWith(partial)) {
          setShowMention(true);
          setMentionStart(cursor - atMatch[0].length);
          return;
        }
      }
    }
    setShowMention(false);
  };

  const insertMention = () => {
    if (!coachFirstName || mentionStart === -1) return;
    const cursor = textareaRef.current?.selectionStart ?? text.length;
    const before = text.slice(0, mentionStart);
    const after  = text.slice(cursor);
    const newText = `${before}@${coachFirstName} ${after}`;
    setText(newText);
    setShowMention(false);
    setTimeout(() => {
      if (textareaRef.current) {
        const pos = mentionStart + coachFirstName.length + 2; // "@" + name + " "
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(pos, pos);
      }
    }, 0);
  };

  const canSubmit = text.trim().length >= 3 && !submitting && !aiProcessing;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    const trimmed = text.trim();
    const sentiment = detectSentiment(trimmed);
    const themes = detectThemesForEntry(trimmed, sentiment);
    try {
      const res = await fetch("/api/journal/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed, sentiment, context: "general", themes }),
      });
      if (!res.ok) throw new Error("Save failed");
      const saved = await res.json() as { id: string };
      onAdd({ id: saved.id, content: trimmed, sentiment, context: "general", themes, created_at: new Date().toISOString() });
      setText("");
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 1800);
    } catch {
      setError(t("journal.saveFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showMention && e.key === "Escape") { setShowMention(false); return; }
    if (showMention && (e.key === "Enter" || e.key === "Tab")) {
      e.preventDefault();
      insertMention();
      return;
    }
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit();
  };

  return (
    <div className="relative rounded-3xl border border-purple-500/20 bg-gradient-to-br from-purple-600/10 via-fuchsia-500/5 to-transparent p-5 sm:p-6 shadow-[0_16px_40px_rgba(126,34,206,0.15)]">
      <CoachVisibilityNotice coachName={coachName} />

      <textarea
        ref={textareaRef}
        value={text}
        onChange={handleChange}
        onKeyDown={handleKey}
        placeholder={t("journal.writePlaceholder")}
        rows={3}
        className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 font-saira text-base sm:text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-purple-400/50 focus:ring-1 focus:ring-purple-500/30"
      />

      {/* @mention picker */}
      {showMention && coachFirstName && (
        <div className="absolute left-5 right-5 bottom-[calc(100%-4.5rem)] z-20 rounded-xl border border-purple-500/30 bg-zinc-900/95 shadow-xl backdrop-blur-sm overflow-hidden">
          <button
            type="button"
            onMouseDown={(e) => { e.preventDefault(); insertMention(); }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left hover:bg-purple-500/20 transition"
          >
            <span className="w-7 h-7 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center font-saira text-xs font-bold text-purple-300 flex-shrink-0">
              {coachFirstName[0].toUpperCase()}
            </span>
            <div>
              <p className="font-saira text-sm text-zinc-100">@{coachFirstName}</p>
              <p className="font-saira text-[10px] text-zinc-400">Notify your coach</p>
            </div>
          </button>
        </div>
      )}

      <div className="mt-4 flex items-center gap-3">
        <VoicePhotoCapture
          mode="journal"
          onParsed={handleAiParsed}
          onProcessingChange={setAiProcessing}
        />
        <button type="button" onClick={handleSubmit} disabled={!canSubmit}
          className={`ml-auto rounded-full px-5 py-2.5 sm:py-1.5 font-saira text-[11px] font-semibold uppercase tracking-[0.2em] transition ${
            submitted ? "bg-emerald-500 text-white"
            : canSubmit ? "bg-purple-500 text-white hover:bg-purple-400"
            : "bg-purple-500/20 text-purple-500/50 cursor-not-allowed"
          }`}>
          {submitted ? t("journal.logged") : submitting ? t("common.saving") : t("journal.logThought")}
        </button>
      </div>

      {error && <p className="mt-2 font-saira text-[11px] text-red-400">{error}</p>}
      <p className="mt-2 font-saira text-[10px] text-zinc-500 hidden sm:block">{t("journal.quickSubmit")}</p>
    </div>
  );
}

// ── Training day card (feed) ───────────────────────────────────────────────────

function TrainingDayCard({ entry }: { entry: TrainingEntry }) {
  const { t } = useT();
  const fields = [
    { label: t("journal.fieldThoughtsBefore"), value: entry.thoughts_before },
    { label: t("journal.fieldThoughtsAfter"),  value: entry.thoughts_after },
    { label: t("journal.fieldWentWell"),       value: entry.what_went_well },
    { label: t("journal.fieldFrustrations"),   value: entry.frustrations },
    { label: t("journal.fieldNextSession"),    value: entry.next_session },
  ].filter((f) => f.value);

  if (!fields.length) return null;

  return (
    <div className="rounded-2xl border border-sky-500/20 bg-sky-500/[0.06] p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-sm">🏋️</span>
        <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.24em] text-sky-300">
          {t("journal.trainingDayLog")}
        </p>
        {entry.mood_rating != null && (
          <span className="ml-auto font-saira text-[10px] text-zinc-300">
            {t("journal.moodOf", { value: entry.mood_rating })}
          </span>
        )}
      </div>
      <div className="space-y-3">
        {fields.map((f) => (
          <div key={f.label}>
            <p className="font-saira text-[10px] uppercase tracking-wider text-zinc-400 mb-0.5">{f.label}</p>
            <p className="font-saira text-sm text-zinc-300 leading-relaxed">{f.value}</p>
          </div>
        ))}
      </div>
      {entry.coach_note && (
        <div className="mt-3 pl-3 border-l-2 border-purple-500/20">
          <p className="font-saira text-xs text-zinc-400 italic leading-relaxed">
            &ldquo;{entry.coach_note}&rdquo;
          </p>
          <p className="font-saira text-[10px] text-zinc-400 mt-0.5">{t("journal.coachNote")}</p>
        </div>
      )}
    </div>
  );
}

// ── Weekly digest sidebar ──────────────────────────────────────────────────────

function WeeklyDigest({ entries }: { entries: JournalEntry[] }) {
  const { t, locale } = useT();
  const week    = weekEntries(entries);
  const pos     = week.filter((e) => e.sentiment === "positive").length;
  const neg     = week.filter((e) => e.sentiment === "negative").length;
  const neu     = week.filter((e) => e.sentiment === "neutral").length;
  const str     = streak(entries);
  const themes  = detectThemesWithCount(week);
  const posRate = week.length ? Math.round((pos / week.length) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-white/8 bg-surface-alt p-5 space-y-5">
        <div>
          <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.28em] text-purple-300">{t("journal.digestThisWeek")}</p>
          <p className="font-saira text-[11px] text-zinc-400 mt-0.5">
            {new Date(Date.now() - 6 * 86400000).toLocaleDateString(localeForDate(locale), { day: "numeric", month: "short" })}
            {" — "}
            {new Date().toLocaleDateString(localeForDate(locale), { day: "numeric", month: "short" })}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <SentimentDonut pos={pos} neg={neg} neu={neu} />
          <div className="space-y-2 flex-1">
            <StatRow dot="bg-emerald-400" label={t("journal.digestPositive")} value={pos} />
            <StatRow dot="bg-rose-400"    label={t("journal.digestNegative")} value={neg} />
            <StatRow dot="bg-sky-400"     label={t("journal.digestNeutral")}  value={neu} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1 border-t border-white/5">
          <StatPill label={t("journal.digestEntries")} value={String(week.length)} />
          <StatPill label={t("journal.digestPositive")} value={`${posRate}%`} highlight={posRate >= 50} />
          <StatPill label={t("journal.digestStreak")} value={`${str}d`} highlight={str >= 3} />
        </div>

        <div>
          <p className="font-saira text-[10px] text-zinc-400 mb-2 uppercase tracking-[0.18em]">{t("journal.digestDailyVolume")}</p>
          <WeekBar entries={entries} />
        </div>
      </div>

      {themes.length > 0 && (
        <div className="rounded-3xl border border-white/8 bg-surface-alt p-5">
          <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.28em] text-purple-300 mb-3">
            {t("journal.digestThemes")}
          </p>
          <div className="flex flex-wrap gap-2">
            {themes.map(({ def, count }) => (
              <TagChip key={def.label} label={def.label} color={def.color} count={count} />
            ))}
          </div>
          <p className="mt-3 font-saira text-[10px] text-zinc-400 leading-relaxed">
            {t("journal.digestThemesNote")}
          </p>
        </div>
      )}

    </div>
  );
}

function StatRow({ dot, label, value }: { dot: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${dot}`} />
      <span className="font-saira text-[11px] text-zinc-300 flex-1">{label}</span>
      <span className="font-saira text-[11px] font-semibold text-zinc-200">{value}</span>
    </div>
  );
}

function StatPill({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2.5 text-center">
      <p className={`font-saira text-sm font-bold ${highlight ? "text-purple-300" : "text-zinc-100"}`}>{value}</p>
      <p className="font-saira text-[9px] uppercase tracking-[0.18em] text-zinc-400 mt-0.5">{label}</p>
    </div>
  );
}

// ── Coach prompt banner ────────────────────────────────────────────────────────

function CoachPromptBanner({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useT();
  return (
    <div className="mb-6 rounded-2xl border border-purple-500/20 bg-purple-500/[0.07] px-5 py-4 flex flex-wrap items-center gap-4">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-sm">🧠</div>
        <div className="min-w-0">
          <p className="font-saira text-xs font-semibold text-purple-200">{t("journal.coachBannerTitle")}</p>
          <p className="font-saira text-[11px] text-zinc-300 mt-0.5">
            {t("journal.coachBannerBody")}
          </p>
        </div>
      </div>
      <button onClick={onDismiss} className="font-saira text-[11px] text-zinc-500 hover:text-zinc-400 transition flex-shrink-0">✕</button>
    </div>
  );
}

// ── Past-date form ────────────────────────────────────────────────────────────

/**
 * Shown in the form area when the athlete selects a past date on the journal
 * page. Handles three states:
 *   null     → day not logged yet → show mini day-type buttons
 *   rest     → rest day badge + QuickEntry (athletes always have thoughts to log)
 *   training → TrainingJournalForm
 */
function PastDateForm({
  dateLabel,
  entry,
  onMark,
  marking,
  onSave,
  promptLabels,
  onAdd,
  coachName,
}: {
  dateLabel: string;
  entry: TrainingEntry | null;
  onMark: (mode: "training" | "rest") => void;
  marking: boolean;
  onSave: (updated: TrainingEntry) => void;
  promptLabels: string[];
  onAdd: (e: JournalEntry) => void;
  coachName?: string | null;
}) {
  const { t } = useT();

  if (entry === null) {
    return (
      <div className="rounded-3xl border border-white/8 bg-surface-alt p-5 sm:p-6">
        <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.28em] text-zinc-300 mb-1">
          {dateLabel}
        </p>
        <p className="font-saira text-sm text-zinc-400 mb-5">
          {t("journal.pastNoEntry")}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            disabled={marking}
            onClick={() => onMark("training")}
            className="flex-1 rounded-xl border border-purple-500/30 bg-purple-500/10 py-3 font-saira text-sm font-semibold text-purple-200 hover:bg-purple-500/20 transition disabled:opacity-50"
          >
            {t("journal.markAsTraining")}
          </button>
          <button
            type="button"
            disabled={marking}
            onClick={() => onMark("rest")}
            className="flex-1 rounded-xl border border-white/10 bg-white/5 py-3 font-saira text-sm font-semibold text-zinc-300 hover:bg-white/10 transition disabled:opacity-50"
          >
            {t("journal.markAsRest")}
          </button>
        </div>
      </div>
    );
  }

  if (!entry.is_training_day) {
    // Rest day — still show quick entry; thoughts don't stop on rest days
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-zinc-600/40 bg-zinc-600/10 px-2.5 py-0.5 font-saira text-[10px] uppercase tracking-[0.14em] text-zinc-400">
            {t("today.rest")} · {dateLabel}
          </span>
        </div>
        <QuickEntry onAdd={onAdd} coachName={coachName} />
      </div>
    );
  }

  // Training day → show the journal form
  return (
    <div>
      <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.28em] text-zinc-300 mb-3">
        {t("journal.logForDate").replace("{date}", dateLabel.toLowerCase())}
      </p>
      <TrainingJournalForm entry={entry} onSave={onSave} promptLabels={promptLabels} coachName={coachName} />
    </div>
  );
}

// ── User header ────────────────────────────────────────────────────────────────

function UserHeader({ profile }: { profile: UserProfile }) {
  const { t } = useT();
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        {profile.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.avatar_url} alt={profile.display_name} className="w-8 h-8 rounded-full border border-white/10" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center font-saira text-xs font-bold text-purple-300">
            {profile.display_name.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div>
          <p className="font-saira text-xs font-semibold text-zinc-200">{profile.display_name}</p>
          <p className="font-saira text-[10px] text-zinc-400 capitalize">{profile.role}</p>
        </div>
      </div>
      <Link href="/you" className="font-saira text-[10px] text-zinc-500 hover:text-zinc-400 transition underline underline-offset-2">
        {t("you.pageLabel")} →
      </Link>
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function JournalPage() {
  const { t, locale } = useT();
  const { pendingCheckin, isMonthly: checkinIsMonthly, reopenCheckin } = useWeeklyCheckin();
  const [entries, setEntries]             = React.useState<JournalEntry[]>([]);
  const [allTraining, setAllTraining]     = React.useState<TrainingEntry[]>([]);
  const [profile, setProfile]             = React.useState<UserProfile | null>(null);
  const [todayTraining, setTodayTraining] = React.useState<TrainingEntry | null | undefined>(undefined);
  const [ready, setReady]                 = React.useState(false);
  const [loadError, setLoadError]         = React.useState(false);
  const [reloadKey, setReloadKey]         = React.useState(0);
  const [coachPromptDismissed, setCoachPromptDismissed] = React.useState(false);
  const [coachFeedback, setCoachFeedback] = React.useState<Record<string, CoachFeedbackItem>>({});
  // Coach notes left on check-ins, keyed by check-in id.
  const [checkinFeedback, setCheckinFeedback] = React.useState<Record<string, CheckinFeedbackItem>>({});
  const [monthlyCheckins, setMonthlyCheckins] = React.useState<MonthlyCheckin[]>([]);
  // Custom journal prompt labels — updated locally after PromptCustomizer saves
  const [customPromptLabels, setCustomPromptLabels] = React.useState<string[] | null>(null);

  // ── Weekly check-ins ────────────────────────────────────────────────────────
  // The modal itself is NOT owned here — AppShell already renders the correct
  // one (Weekly or Monthly) globally via WeeklyCheckinContext. This page only
  // needs its own list of past check-ins + whether the window is open, and a
  // CTA that re-opens AppShell's modal (see B2 note below).
  const [weeklyCheckins,    setWeeklyCheckins]    = React.useState<WeeklyCheckin[]>([]);
  const [checkinWindowOpen, setCheckinWindowOpen] = React.useState(false);
  const [expandedWeeks,     setExpandedWeeks]     = React.useState<Set<string>>(new Set());
  const [pastDayError,      setPastDayError]      = React.useState<string | null>(null);
  const [deleteError,       setDeleteError]       = React.useState<string | null>(null);

  // ── Date navigation ─────────────────────────────────────────────────────────
  const todayStr = React.useMemo(() => ymdLocal(), []);
  const [selectedDate, setSelectedDate] = React.useState<string>(() => ymdLocal());
  const [pastDayMarking, setPastDayMarking] = React.useState(false);

  // Derived: training entry for the currently-selected date
  const selectedEntry = React.useMemo(
    () => allTraining.find((e) => e.entry_date === selectedDate) ?? null,
    [allTraining, selectedDate],
  );

  // Label for the selected date tab
  const dateLabel = selectedDate === todayStr
    ? t("today.tabToday")
    : selectedDate === offsetDate(1)
    ? t("today.tabYesterday")
    : t("today.tabDayBefore");

  const tabLabels = {
    today: t("today.tabToday"),
    yesterday: t("today.tabYesterday"),
    dayBefore: t("today.tabDayBefore"),
  };

  /** Mark a past date as training or rest (updates allTraining optimistically). */
  const markPastDay = async (date: string, mode: "training" | "rest") => {
    if (pastDayMarking) return;
    setPastDayMarking(true);
    setPastDayError(null);
    try {
      const res = await fetch("/api/training/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entry_date: date, is_training_day: mode === "training" }),
      });
      if (!res.ok) throw new Error("Save failed");
      const newEntry: TrainingEntry = {
        id: `past-${date}`,
        user_id: "",
        entry_date: date,
        is_training_day: mode === "training",
        mood_rating: null,
        thoughts_before: null,
        thoughts_after: null,
        what_went_well: null,
        frustrations: null,
        next_session: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setAllTraining((prev) => [
        ...prev.filter((e) => e.entry_date !== date),
        newEntry,
      ]);
    } catch {
      setPastDayError(t("journal.saveFailed"));
    } finally {
      setPastDayMarking(false);
    }
  };

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadError(false);
      try {
        const [profileRes, entriesRes, trainingRes, feedbackRes, checkinRes, ciFeedbackRes, monthlyRes] = await Promise.all([
          fetch("/api/me"),
          fetch("/api/journal/entries"),
          fetch("/api/training/entries?all=true"),
          fetch("/api/journal/entry-feedback"),
          fetch("/api/weekly-checkin"),
          fetch("/api/me/checkin-feedback"),
          fetch("/api/monthly-checkin"),
        ]);
        if (cancelled) return;
        if (profileRes.ok) {
          const p = await profileRes.json();
          setProfile(p);
          setCustomPromptLabels(p.journal_prompt_labels ?? null);
        }
        if (entriesRes.ok) setEntries(await entriesRes.json());
        if (trainingRes.ok) {
          const all = (await trainingRes.json()) as TrainingEntry[];
          setAllTraining(Array.isArray(all) ? all : []);
          const today = ymdLocal();
          const todayT = Array.isArray(all) ? all.find((e) => e.entry_date === today) : undefined;
          setTodayTraining(todayT ?? null);
        } else {
          setTodayTraining(null);
        }
        if (feedbackRes.ok) {
          setCoachFeedback(await feedbackRes.json());
        }
        if (checkinRes.ok) {
          const data = await checkinRes.json();
          setWeeklyCheckins(data.checkins ?? []);
          setCheckinWindowOpen(data.windowOpen ?? false);
        }
        if (ciFeedbackRes.ok) {
          setCheckinFeedback(await ciFeedbackRes.json());
        }
        if (monthlyRes.ok) {
          const data = await monthlyRes.json();
          setMonthlyCheckins(data.checkins ?? []);
        }
      } catch (err) {
        console.error("[journal] failed to load page data", err);
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, [reloadKey]);

  const handleAdd = (entry: JournalEntry) => setEntries((prev) => [entry, ...prev]);
  const handleDelete = async (id: string) => {
    setDeleteError(null);
    try {
      const res = await fetch(`/api/journal/entries?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setDeleteError(t("journal.saveFailed"));
    }
  };

  // Merge journal entries + training logs into one unified feed
  const feedItems = React.useMemo((): FeedItem[] => {
    const items: FeedItem[] = [
      ...entries.map((e) => ({ kind: "journal" as const, entry: e })),
      // Only include training entries that have at least one field filled in
      ...allTraining
        .filter((e) =>
          e.thoughts_before || e.thoughts_after || e.what_went_well || e.frustrations || e.next_session,
        )
        .map((e) => ({ kind: "training" as const, entry: e })),
    ];
    return items.sort((a, b) => feedItemDate(b).getTime() - feedItemDate(a).getTime());
  }, [entries, allTraining]);

  const grouped = React.useMemo(() => groupByDay(feedItems), [feedItems]);
  const showCoachPrompt = !coachPromptDismissed && shouldPromptCoach(entries, profile);

  // Resolve the effective prompt labels for the training form.
  // Translate via TRAINING_QKEY rather than using TRAINING_QUESTIONS[].label,
  // which is hardcoded English in lib/training.ts. The de/hu translations for
  // these five questions already existed but nothing referenced them, so
  // German and Hungarian athletes were shown English training prompts.
  const defaultPromptLabels = React.useMemo(
    () => TRAINING_QUESTIONS.map((q) => t(TRAINING_QKEY[q.key] ?? "") || q.label),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );
  const effectivePromptLabels = React.useMemo(
    () => resolvePromptLabels(
      profile?.coach_journal_prompt_labels,
      customPromptLabels,
      defaultPromptLabels,
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profile?.coach_journal_prompt_labels, customPromptLabels],
  );
  const hasCoachPromptOverride = !!profile?.coach_journal_prompt_labels?.filter(Boolean).length;
  const isPrTier = canAccessPR(effectiveTier(profile ?? {}));

  if (ready && loadError) {
    return (
      <div className="min-h-screen bg-surface-base px-4 pt-10 pb-8 sm:px-6 flex items-center justify-center">
        <div className="max-w-sm w-full rounded-3xl border border-white/8 bg-surface-alt p-6 text-center">
          <p className="font-saira text-sm font-semibold text-white mb-2">Could not load your journal</p>
          <p className="font-saira text-xs text-zinc-400 mb-5">Check your connection and try again.</p>
          <button
            type="button"
            onClick={() => { setReady(false); setReloadKey((k) => k + 1); }}
            className="rounded-full bg-purple-500 hover:bg-purple-400 px-5 py-2 font-saira text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition"
          >
            {t("common.retry")}
          </button>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-surface-base px-4 pt-10 pb-8 sm:px-6">
        <div className="relative z-10 mx-auto max-w-5xl animate-pulse">
          <div className="mb-8 space-y-2">
            <div className="h-3 w-32 rounded bg-white/8" />
            <div className="h-10 w-48 rounded-xl bg-white/10" />
            <div className="h-4 w-72 rounded bg-white/6" />
          </div>
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            <div className="flex-1 space-y-4">
              {/* Entry form skeleton */}
              <div className="rounded-3xl border border-white/8 bg-surface-alt p-5 sm:p-6 space-y-3">
                <div className="h-4 w-28 rounded bg-white/8" />
                <div className="h-20 w-full rounded-xl bg-white/6" />
                <div className="h-8 w-24 rounded-full bg-white/8 ml-auto" />
              </div>
              {/* Feed skeleton */}
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl border border-white/5 bg-surface-card p-4 space-y-2">
                  <div className="h-3 w-20 rounded bg-white/8" />
                  <div className="h-4 w-full rounded bg-white/6" />
                  <div className="h-4 w-3/4 rounded bg-white/6" />
                </div>
              ))}
            </div>
            <div className="w-full lg:w-60 flex-shrink-0">
              <div className="rounded-3xl border border-white/8 bg-surface-alt p-5 space-y-4">
                <div className="h-3 w-24 rounded bg-white/8" />
                <div className="flex items-center gap-4">
                  <div className="w-[72px] h-[72px] rounded-full bg-white/8 flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    {[1, 2, 3].map((i) => <div key={i} className="h-3 w-full rounded bg-white/6" />)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-surface-base pt-8 text-white">
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(168,85,247,0.13),transparent_55%)]" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="font-saira text-xs font-semibold uppercase tracking-[0.28em] text-purple-300">{t("brand.name")} · {t("journal.pageLabel")}</p>
          <h1 className="mt-2 font-saira text-3xl font-extrabold uppercase tracking-[0.12em] sm:text-4xl">{t("journal.title")}</h1>
          <p className="mt-3 font-saira text-sm text-zinc-400 max-w-xl">
            {t("journal.subtitle")}
          </p>
        </div>

        {profile && <UserHeader profile={profile} />}

        {/* Voice work banner — shown when user is in beta_voice_work mode */}
        {profile?.ai_access && profile.self_talk_mode === "beta_voice_work" && (
          <Link
            href="/voices"
            className="flex items-center justify-between gap-3 mb-4 rounded-xl border border-purple-500/20 bg-purple-500/5 px-4 py-2.5 font-saira text-xs text-purple-300 hover:border-purple-500/40 hover:text-purple-200 transition"
          >
            <span>{t("journal.voiceModeBanner")}</span>
            <span>→</span>
          </Link>
        )}

        {showCoachPrompt && <CoachPromptBanner onDismiss={() => setCoachPromptDismissed(true)} />}

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <div className="flex-1 min-w-0 space-y-6">

            {/* ── Date tabs ──────────────────────────────────────── */}
            <DateTabs selected={selectedDate} onChange={setSelectedDate} labels={tabLabels} />

            {/* ── Form area: switches based on selected date ──────── */}
            {selectedDate === todayStr ? (
              // Today — existing behaviour
              todayTraining?.is_training_day ? (
                <>
                  {hasCoachPromptOverride && (
                    <p className="mb-2 font-saira text-[11px] text-purple-300/80">
                      {t("journal.customizePromptsCoachNote")}
                    </p>
                  )}
                  <TrainingJournalForm
                    entry={todayTraining}
                    promptLabels={effectivePromptLabels}
                    coachName={profile?.coach_display_name}
                    showSets={!!profile?.set_logging_pilot}
                    onSave={(updated) => {
                      setTodayTraining(updated);
                      setAllTraining((prev) =>
                        prev.map((e) => e.entry_date === updated.entry_date ? updated : e),
                      );
                    }}
                  />
                  {isPrTier && !hasCoachPromptOverride && (
                    <PromptCustomizer
                      currentLabels={customPromptLabels ?? defaultPromptLabels}
                      defaultLabels={defaultPromptLabels}
                      onSaved={(labels) => setCustomPromptLabels(labels)}
                    />
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  {todayTraining !== undefined && todayTraining !== null && (
                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-zinc-600/40 bg-zinc-600/10 px-2.5 py-0.5 font-saira text-[10px] uppercase tracking-[0.14em] text-zinc-400">
                        {t("today.rest")} · {t("today.tabToday")}
                      </span>
                    </div>
                  )}
                  <QuickEntry onAdd={handleAdd} coachName={profile?.coach_display_name} />
                </div>
              )
            ) : (
              // Past date
              <PastDateForm
                dateLabel={dateLabel}
                entry={selectedEntry}
                onMark={(mode) => markPastDay(selectedDate, mode)}
                marking={pastDayMarking}
                promptLabels={effectivePromptLabels}
                onAdd={handleAdd}
                coachName={profile?.coach_display_name}
                onSave={(updated) => {
                  setAllTraining((prev) =>
                    prev.map((e) => e.entry_date === updated.entry_date ? updated : e),
                  );
                }}
              />
            )}

            {pastDayError && (
              <p className="font-saira text-[11px] text-red-400">{pastDayError}</p>
            )}

            {/* ── Weekly Check-ins section (athletes only) ────────── */}
            {profile?.role !== "coach" && (weeklyCheckins.length > 0 || checkinWindowOpen) && (
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-saira text-[11px] font-semibold uppercase tracking-[0.24em] text-purple-400">
                    Weekly Check-Ins
                  </span>
                  <div className="flex-1 h-px bg-white/5" />
                </div>

                {/*
                  CTA — only rendered once the athlete has pressed "Later" on
                  AppShell's own check-in popup (pendingCheckin from
                  WeeklyCheckinContext). AppShell already renders the correct
                  modal (Weekly vs Monthly, see MonthlyCheckinModal for the
                  4th/8th/... week) automatically on every app page as soon as
                  the window opens — this page must NOT own a second modal
                  instance, since a plain WeeklyCheckinModal on a monthly week
                  would write to the wrong table (weekly_checkins instead of
                  monthly_checkins) and the "currentSubmitted" check would
                  never flip true, re-prompting forever. Re-opening through
                  reopenCheckin() guarantees the same (correct) modal AppShell
                  would have shown.
                */}
                {pendingCheckin && (
                  <button
                    type="button"
                    onClick={reopenCheckin}
                    className={`w-full mb-3 flex items-center justify-between rounded-2xl border px-4 py-3.5 transition group ${
                      checkinIsMonthly
                        ? "border-amber-500/30 bg-amber-500/8 hover:border-amber-400/50 hover:bg-amber-500/12"
                        : "border-purple-500/30 bg-purple-500/8 hover:border-purple-400/50 hover:bg-purple-500/12"
                    }`}
                  >
                    <div className="text-left">
                      <p className={`font-saira text-[10px] font-bold uppercase tracking-[0.22em] mb-0.5 ${checkinIsMonthly ? "text-amber-400" : "text-purple-400"}`}>
                        {weekLabel(pendingCheckin.week, pendingCheckin.weekStart)} · Due {
                          new Date(new Date(pendingCheckin.weekStart + "T12:00:00").getTime() + 7 * 86400000)
                            .toLocaleDateString(localeForDate(locale), { weekday: "short", day: "numeric", month: "short" })
                        }
                      </p>
                      <p className="font-saira text-xs text-zinc-400">
                        {checkinIsMonthly ? "Take a few minutes for your monthly review" : "Take 2 minutes to reflect on your week"}
                      </p>
                    </div>
                    <span className={`font-saira text-xs transition ${checkinIsMonthly ? "text-amber-400 group-hover:text-amber-300" : "text-purple-400 group-hover:text-purple-300"}`}>
                      Start →
                    </span>
                  </button>
                )}

                {/* Past check-ins list */}
                <div className="space-y-2">
                  {[
                    ...weeklyCheckins.map((d) => ({ monthly: false, ci: d as WeeklyCheckin & Partial<MonthlyCheckin> })),
                    ...monthlyCheckins.map((d) => ({ monthly: true, ci: d as WeeklyCheckin & Partial<MonthlyCheckin> })),
                  ].sort((a, b) =>
                    b.ci.year !== a.ci.year ? b.ci.year - a.ci.year : b.ci.week_number - a.ci.week_number,
                  ).map(({ monthly: isMonthly, ci }) => {
                    const key = `${isMonthly ? "m" : "w"}-${ci.year}-${ci.week_number}`;
                    const isExpanded = expandedWeeks.has(key);
                    const label = weekLabel(ci.week_number, ci.week_start);
                    const avg = Math.round(
                      ((ci.mood_rating + ci.training_quality + ci.readiness_rating + ci.energy_rating + ci.sleep_rating) / 5) * 10,
                    ) / 10;
                    const avgColor = avg >= 7.5 ? "text-emerald-400" : avg >= 5 ? "text-purple-300" : "text-rose-400";
                    return (
                      <div key={key} className={`rounded-2xl border overflow-hidden ${isMonthly ? "border-amber-500/25 bg-amber-500/[0.04]" : "border-white/6 bg-surface-alt"}`}>
                        <button
                          type="button"
                          onClick={() => setExpandedWeeks((prev) => {
                            const next = new Set(prev);
                            isExpanded ? next.delete(key) : next.add(key);
                            return next;
                          })}
                          className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/3 transition"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {isMonthly && (
                              <span className="flex-shrink-0 rounded-full border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-saira text-[9px] font-bold uppercase tracking-[0.14em] text-amber-400">
                                Monthly
                              </span>
                            )}
                            <span className="font-saira text-[11px] font-semibold text-zinc-300 truncate">{label}</span>
                          </span>
                          <div className="flex items-center gap-3">
                            {/* Without this the only way to find a coach's reply
                                is to open every week one at a time. */}
                            {checkinFeedback[ci.id] && (
                              <span className="rounded-full border border-purple-400/30 bg-purple-500/15 px-2 py-0.5 font-saira text-[9px] font-bold uppercase tracking-[0.14em] text-purple-300">
                                {checkinFeedback[ci.id].audio_url ? "Coach ♪" : "Coach"}
                              </span>
                            )}
                            <span className={`font-saira text-sm font-bold tabular-nums ${avgColor}`}>{avg.toFixed(1)}</span>
                            <svg viewBox="0 0 16 16" className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${isExpanded ? "rotate-180" : ""}`} fill="none">
                              <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </div>
                        </button>
                        {isExpanded && (
                          <div className="px-4 pb-4 border-t border-white/5 pt-3 space-y-3">
                            {/* Ratings grid */}
                            <div className="grid grid-cols-5 gap-2">
                              {[
                                { label: "Mood",     v: ci.mood_rating },
                                { label: "Training", v: ci.training_quality },
                                { label: "Energy",   v: ci.energy_rating },
                                { label: "Sleep",    v: ci.sleep_rating },
                                { label: "Readiness",v: ci.readiness_rating },
                              ].map(({ label: rl, v }) => (
                                <div key={rl} className="text-center">
                                  <p className={`font-saira text-lg font-extrabold tabular-nums ${v >= 8 ? "text-emerald-400" : v >= 5 ? "text-purple-300" : "text-rose-400"}`}>{v}</p>
                                  <p className="font-saira text-[9px] uppercase tracking-[0.14em] text-zinc-400 leading-tight">{rl}</p>
                                </div>
                              ))}
                            </div>
                            {/* Text responses */}
                            {ci.biggest_win && (
                              <div>
                                <p className="font-saira text-[9px] uppercase tracking-[0.18em] text-zinc-400 mb-1">Biggest win</p>
                                <p className="font-saira text-xs text-zinc-300 leading-relaxed">{ci.biggest_win}</p>
                              </div>
                            )}
                            {ci.biggest_challenge && (
                              <div>
                                <p className="font-saira text-[9px] uppercase tracking-[0.18em] text-zinc-400 mb-1">Main challenge</p>
                                <p className="font-saira text-xs text-zinc-300 leading-relaxed">{ci.biggest_challenge}</p>
                              </div>
                            )}
                            {ci.focus_next_week && (
                              <div>
                                <p className="font-saira text-[9px] uppercase tracking-[0.18em] text-zinc-400 mb-1">Focus next week</p>
                                <p className="font-saira text-xs text-zinc-300 leading-relaxed">{ci.focus_next_week}</p>
                              </div>
                            )}

                            {/* Monthly-only answers */}
                            {isMonthly && (
                              <>
                                {typeof ci.overall_progress === "number" && (
                                  <div>
                                    <p className="font-saira text-[9px] uppercase tracking-[0.18em] text-amber-400/70 mb-1">Overall progress</p>
                                    <p className="font-saira text-lg font-extrabold tabular-nums text-amber-300">{ci.overall_progress}</p>
                                  </div>
                                )}
                                {ci.biggest_breakthrough && (
                                  <div>
                                    <p className="font-saira text-[9px] uppercase tracking-[0.18em] text-amber-400/70 mb-1">Biggest breakthrough</p>
                                    <p className="font-saira text-xs text-zinc-300 leading-relaxed">{ci.biggest_breakthrough}</p>
                                  </div>
                                )}
                                {ci.key_lesson && (
                                  <div>
                                    <p className="font-saira text-[9px] uppercase tracking-[0.18em] text-amber-400/70 mb-1">Key lesson</p>
                                    <p className="font-saira text-xs text-zinc-300 leading-relaxed">{ci.key_lesson}</p>
                                  </div>
                                )}
                                {ci.next_month_intention && (
                                  <div>
                                    <p className="font-saira text-[9px] uppercase tracking-[0.18em] text-amber-400/70 mb-1">Next month&rsquo;s intention</p>
                                    <p className="font-saira text-xs text-zinc-300 leading-relaxed">{ci.next_month_intention}</p>
                                  </div>
                                )}
                              </>
                            )}

                            {/* What the coach wrote back about this check-in */}
                            {checkinFeedback[ci.id] && (
                              <div className="rounded-xl border border-purple-500/20 bg-purple-500/[0.06] p-3 space-y-2">
                                <p className="font-saira text-[9px] uppercase tracking-[0.18em] text-purple-300">
                                  {checkinFeedback[ci.id].coach_name}
                                </p>
                                {checkinFeedback[ci.id].content && (
                                  <p className="font-saira text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap break-words">
                                    {checkinFeedback[ci.id].content}
                                  </p>
                                )}
                                {checkinFeedback[ci.id].audio_url && (
                                  <audio
                                    src={checkinFeedback[ci.id].audio_url!}
                                    controls
                                    preload="none"
                                    className="h-8 w-full"
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {deleteError && (
              <p className="font-saira text-[11px] text-red-400">{deleteError}</p>
            )}

            {grouped.length === 0 ? (
              <div className="rounded-3xl border border-white/5 bg-surface-alt p-10 text-center">
                <p className="font-saira text-sm text-zinc-400">{t("journal.empty")}</p>
              </div>
            ) : (
              <div className="space-y-8">
                {grouped.map(([dateKey, dayItems]) => (
                  <div key={dateKey}>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="font-saira text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-300">
                        {dayLabel(feedItemDate(dayItems[0]), t, locale)}
                      </span>
                      <div className="flex-1 h-px bg-white/5" />
                      <span className="font-saira text-[10px] text-zinc-500">
                        {t(dayItems.length === 1 ? "journal.entryCountSingular" : "journal.entryCountPlural", { n: dayItems.length })}
                      </span>
                    </div>
                    <div className="space-y-3">
                      {dayItems.map((item) =>
                        item.kind === "training" ? (
                          <TrainingDayCard key={item.entry.id} entry={item.entry} />
                        ) : (
                          <div key={item.entry.id}>
                            <EntryCard entry={item.entry} onDelete={handleDelete} />
                            {coachFeedback[item.entry.id] && (
                              <div className="mt-1.5 ml-2 pl-3 border-l-2 border-purple-500/20">
                                <p className="font-saira text-xs text-zinc-400 italic leading-relaxed">
                                  &ldquo;{coachFeedback[item.entry.id].content}&rdquo;
                                </p>
                                <p className="font-saira text-[10px] text-zinc-400 mt-0.5">
                                  — {coachFeedback[item.entry.id].coach_name} (coach) · {timeSinceJournal(coachFeedback[item.entry.id].created_at, t)}
                                </p>
                              </div>
                            )}
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="w-full lg:w-60 flex-shrink-0 lg:sticky lg:top-6">
            <WeeklyDigest entries={entries} />
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-center gap-6">
          <Link href="/tests" className="font-saira text-[11px] text-zinc-500 underline decoration-zinc-700 hover:text-zinc-400 transition">
            {t("journal.backToTests")}
          </Link>
          <span className="text-zinc-800">·</span>
          {profile?.role === "coach" && (
            <Link href="/coach" className="font-saira text-[11px] text-purple-500/70 underline decoration-purple-500/30 hover:text-purple-300 transition">
              {t("journal.coachDashboard")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
