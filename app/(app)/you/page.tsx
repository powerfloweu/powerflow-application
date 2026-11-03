"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { computePhase } from "@/lib/phase";
import { WEIGHT_CATEGORIES } from "@/lib/athlete";
import type { AthleteProfile } from "@/lib/athlete";
import { DevLogViewer } from "@/app/components/NotificationModal";
import LanguageSwitcher from "@/app/components/LanguageSwitcher";
import { useT } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

function localeForDate(loc: string): string {
  if (loc === "de") return "de-DE";
  if (loc === "hu") return "hu-HU";
  return "en-GB";
}

interface CoachOption {
  id: string;
  display_name: string;
  avatar_url: string | null;
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function kgField(val: number | null | undefined): string {
  if (val === null || val === undefined) return "";
  return String(val);
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function YouPage() {
  const router = useRouter();
  const { t, locale } = useT();
  const [profile, setProfile] = React.useState<AthleteProfile | null>(null);
  const [loading, setLoading] = React.useState(true);

  // ── Section save state ─────────────────────────────────────
  const [savingSection, setSavingSection] = React.useState<string | null>(null);
  const [savedSection, setSavedSection]   = React.useState<string | null>(null);
  const [saveError, setSaveError]         = React.useState<string | null>(null);
  const [confirmClearDate, setConfirmClearDate] = React.useState(false);

  // ── Local form state ───────────────────────────────────────
  const [displayName, setDisplayName]     = React.useState("");
  const [meetDate, setMeetDate]           = React.useState("");
  const [gender, setGender]               = React.useState<"male" | "female" | "">("");
  const [bodyweight, setBodyweight]       = React.useState("");
  const [weightCat, setWeightCat]         = React.useState("");
  const [squatCurrent, setSquatCurrent]   = React.useState("");
  const [squatGoal, setSquatGoal]         = React.useState("");
  const [benchCurrent, setBenchCurrent]   = React.useState("");
  const [benchGoal, setBenchGoal]         = React.useState("");
  const [dlCurrent, setDlCurrent]         = React.useState("");
  const [dlGoal, setDlGoal]               = React.useState("");
  const [mentalGoals, setMentalGoals]     = React.useState(["", "", ""]);
  const [trainingDays, setTrainingDays]   = React.useState<number | null>(null);
  const [coachId, setCoachId]             = React.useState<string | null>(null);

  // ── Ego states count ────────────────────────────────────────
  const [egoStateCount, setEgoStateCount]   = React.useState<number | null>(null);

  // ── Coach picker state ─────────────────────────────────────
  const [coaches, setCoaches]               = React.useState<CoachOption[]>([]);
  const [loadingCoaches, setLoadingCoaches] = React.useState(false);
  const [coachesLoaded, setCoachesLoaded]   = React.useState(false);
  const [showCoachPicker, setShowCoachPicker] = React.useState(false);

  // ── Load profile ───────────────────────────────────────────
  React.useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((p: AthleteProfile) => {
        if (!p?.id) return;
        setProfile(p);
        setDisplayName(p.display_name ?? "");
        setMeetDate(p.meet_date ?? "");
        setGender((p.gender ?? "") as "male" | "female" | "");
        setBodyweight(p.bodyweight_kg ? String(p.bodyweight_kg) : "");
        setWeightCat(p.weight_category ?? "");
        setSquatCurrent(kgField(p.squat_current_kg));
        setSquatGoal(kgField(p.squat_goal_kg));
        setBenchCurrent(kgField(p.bench_current_kg));
        setBenchGoal(kgField(p.bench_goal_kg));
        setDlCurrent(kgField(p.deadlift_current_kg));
        setDlGoal(kgField(p.deadlift_goal_kg));
        const mg = Array.isArray(p.mental_goals) ? p.mental_goals : [];
        setMentalGoals([mg[0] ?? "", mg[1] ?? "", mg[2] ?? ""]);
        setTrainingDays(p.training_days_per_week ?? null);
        setCoachId(p.coach_id ?? null);
        // If user already has a coach, fetch the coach list now so we can
        // display the coach's name in the static view (without making them
        // open the picker).
        if (p.coach_id) {
          setLoadingCoaches(true);
          fetch("/api/coaches")
            .then((r) => r.json())
            .then((data: CoachOption[]) => setCoaches(Array.isArray(data) ? data : []))
            .catch((err) => console.error("[page] async operation failed", err))
            .finally(() => {
              setCoachesLoaded(true);
              setLoadingCoaches(false);
            });
        }
      })
      .catch((err) => console.error("[page] async operation failed", err))
      .finally(() => setLoading(false));

    // Fetch ego states count (best effort)
    fetch("/api/ego-states")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setEgoStateCount(data.length);
      })
      .catch((err) => console.error("[page] async operation failed", err));
  }, []);

  // ── Save helper ────────────────────────────────────────────
  const save = async (section: string, body: Record<string, unknown>) => {
    setSavingSection(section);
    setSavedSection(null);
    setSaveError(null);
    const res = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSavingSection(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setSaveError(data.error ?? t("you.saveFailed"));
      setTimeout(() => setSaveError(null), 5000);
      return;
    }
    setProfile((p) => p ? { ...p, ...body } as AthleteProfile : p);
    setSavedSection(section);
    setTimeout(() => setSavedSection(null), 2000);
  };

  const btnLabel = (section: string) =>
    savingSection === section ? "…" : savedSection === section ? t("common.saved") : t("common.save");

  const phase = profile ? computePhase(profile.meet_date) : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-5 h-5 rounded-full border-2 border-purple-400/40 border-t-purple-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-base px-4 pt-10 pb-6 sm:px-6 max-w-lg mx-auto">

      {/* ── Back ────────────────────────────────────────────── */}
      <Link
        href="/today"
        className="inline-block mb-5 font-saira text-[11px] text-zinc-300 hover:text-purple-300 uppercase tracking-[0.18em] transition"
      >
        ← {t("nav.home")}
      </Link>

      {/* ── Header ──────────────────────────────────────────── */}
      <div className="mb-8">
        <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.26em] text-purple-400 mb-1">
          {t("brand.name").toUpperCase()} · {t("you.pageLabel")}
        </p>
        <h1 className="font-saira text-3xl font-extrabold uppercase tracking-tight text-white">
          {t("you.profileSection")}
        </h1>
      </div>

      {/* ── Save error banner ───────────────────────────────── */}
      {saveError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 mb-4 flex items-start gap-2">
          <span className="text-red-400 flex-shrink-0 mt-0.5">!</span>
          <p className="font-saira text-xs text-red-300">{saveError}</p>
        </div>
      )}

      {/* ── Lifestyle guide (beta) shortcut ─────────────────── */}
      {profile?.lifestyle_beta && (
        <Link
          href="/life"
          className="block rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-4 mb-6 hover:border-sky-400/40 transition"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.24em] text-sky-300 mb-0.5">
                Life · Beta
              </p>
              <p className="font-saira text-sm font-semibold text-zinc-100">
                Lifestyle Guide — values, training, body, check-in
              </p>
            </div>
            <span className="text-sky-300 text-lg">→</span>
          </div>
        </Link>
      )}

      {/* ── Identity card ───────────────────────────────────── */}
      {profile && (
        <div className="rounded-2xl border border-white/5 bg-surface-card p-5 mb-6">
          <div className="flex items-center gap-4 mb-4">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.display_name}
                className="w-12 h-12 rounded-full object-cover" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center">
                <span className="font-saira text-lg font-bold text-purple-300">
                  {(displayName?.[0] ?? profile.display_name?.[0] ?? "?").toUpperCase()}
                </span>
              </div>
            )}
            <span className="inline-block rounded-full border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 font-saira text-[10px] uppercase tracking-[0.16em] text-purple-300">
              {profile.role}
            </span>
          </div>
          <label className="block font-saira text-[10px] uppercase tracking-[0.14em] text-zinc-300 mb-1.5">
            {t("you.name")}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={80}
              placeholder={t("you.namePlaceholder")}
              className="flex-1 rounded-xl border border-white/10 bg-surface-panel px-3 py-2 font-saira text-base sm:text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/50"
            />
            <SaveButton
              label={btnLabel("name")}
              disabled={!!savingSection || !displayName.trim()}
              onClick={() => save("name", { display_name: displayName.trim() })}
            />
          </div>
        </div>
      )}

      {/* ── Meet date ───────────────────────────────────────── */}
      <Section
        label={t("you.sectionNextCompetition")}
        summary={meetDate ? new Date(meetDate + "T12:00:00").toLocaleDateString(localeForDate(locale), { day: "numeric", month: "short", year: "numeric" }) : t("you.notSet")}
      >
        {phase && <p className="font-saira text-xs text-purple-300 mb-3">{phase.label}</p>}
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={meetDate}
            onChange={(e) => setMeetDate(e.target.value)}
            className="flex-1 rounded-xl border border-white/10 bg-surface-panel px-3 py-2 font-saira text-base sm:text-sm text-white focus:outline-none focus:border-purple-500/50 [color-scheme:dark]"
          />
          <SaveButton
            label={btnLabel("meet")}
            disabled={!!savingSection}
            onClick={() => save("meet", { meet_date: meetDate || null })}
          />
        </div>
        {meetDate && !confirmClearDate && (
          <button type="button"
            onClick={() => setConfirmClearDate(true)}
            className="mt-2 font-saira text-[10px] text-zinc-400 hover:text-rose-400 underline transition">
            {t("you.clearDate")}
          </button>
        )}
        {confirmClearDate && (
          <div className="mt-2 flex items-center gap-3 border-t border-white/5 pt-2">
            <p className="font-saira text-[11px] text-zinc-400 flex-1">
              {t("you.clearDateConfirm")}
            </p>
            <button
              type="button"
              onClick={() => { setConfirmClearDate(false); setMeetDate(""); save("meet", { meet_date: null }); }}
              className="font-saira text-[11px] font-semibold text-rose-400 hover:text-rose-300 transition flex-shrink-0"
            >
              {t("you.clearDateYes")}
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearDate(false)}
              className="font-saira text-[11px] text-zinc-500 hover:text-zinc-300 transition flex-shrink-0"
            >
              {t("common.cancel")}
            </button>
          </div>
        )}
      </Section>

      {/* ── Meet day config ─────────────────────────────────── */}
      {meetDate && (
        <MeetConfigSection />
      )}

      {/* ── Body ────────────────────────────────────────────── */}
      <Section
        label={t("you.sectionBody")}
        summary={[gender, bodyweight ? `${bodyweight} kg` : null, weightCat].filter(Boolean).join(" · ") || t("you.notSet")}
      >
        <div className="grid grid-cols-2 gap-3 mb-3">
          {/* Gender */}
          <div>
            <label className="block font-saira text-[10px] uppercase tracking-[0.14em] text-zinc-300 mb-1.5">
              {t("you.gender")}
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as "male" | "female" | "")}
              className="w-full rounded-xl border border-white/10 bg-surface-panel px-3 py-2 font-saira text-sm text-white focus:outline-none focus:border-purple-500/50 [color-scheme:dark]"
            >
              <option value="">—</option>
              <option value="male">{t("you.male")}</option>
              <option value="female">{t("you.female")}</option>
            </select>
          </div>
          {/* Bodyweight */}
          <div>
            <label className="block font-saira text-[10px] uppercase tracking-[0.14em] text-zinc-300 mb-1.5">
              {t("you.bodyweight")}
            </label>
            <input
              type="number" step="0.1" min="30" max="300"
              value={bodyweight}
              onChange={(e) => setBodyweight(e.target.value)}
              placeholder="e.g. 93.4"
              className="w-full rounded-xl border border-white/10 bg-surface-panel px-3 py-2 font-saira text-base sm:text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/50 [color-scheme:dark]"
            />
          </div>
        </div>
        {/* Weight category */}
        <div className="mb-3">
          <label className="block font-saira text-[10px] uppercase tracking-[0.14em] text-zinc-300 mb-1.5">
            {t("you.weightCategory")}
          </label>
          <select
            value={weightCat}
            onChange={(e) => setWeightCat(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-surface-panel px-3 py-2 font-saira text-sm text-white focus:outline-none focus:border-purple-500/50 [color-scheme:dark]"
          >
            <option value="">— select —</option>
            {gender ? (
              WEIGHT_CATEGORIES[gender].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))
            ) : (
              <>
                <optgroup label={t("you.male")}>
                  {WEIGHT_CATEGORIES.male.map((c) => (
                    <option key={`m-${c}`} value={c}>{c}</option>
                  ))}
                </optgroup>
                <optgroup label={t("you.female")}>
                  {WEIGHT_CATEGORIES.female.map((c) => (
                    <option key={`f-${c}`} value={c}>{c}</option>
                  ))}
                </optgroup>
              </>
            )}
          </select>
        </div>
        <SaveButton
          label={btnLabel("body")}
          disabled={!!savingSection}
          onClick={() => save("body", {
            gender: gender || null,
            bodyweight_kg: bodyweight ? parseFloat(bodyweight) : null,
            weight_category: weightCat || null,
          })}
        />
      </Section>

      {/* ── Strength goals ──────────────────────────────────── */}
      <Section
        label={t("you.sectionStrengthGoals")}
        summary={[squatCurrent, benchCurrent, dlCurrent].some(Boolean)
          ? [squatCurrent, benchCurrent, dlCurrent].map((v) => v ? `${v} kg` : "—").join(" / ")
          : t("you.notSet")}
      >
        <div className="space-y-3 mb-3">
          {([
            [t("you.squat"),    squatCurrent,  setSquatCurrent,  squatGoal,  setSquatGoal  ],
            [t("you.bench"),    benchCurrent,  setBenchCurrent,  benchGoal,  setBenchGoal  ],
            [t("you.deadlift"), dlCurrent,     setDlCurrent,     dlGoal,     setDlGoal     ],
          ] as [string, string, React.Dispatch<React.SetStateAction<string>>, string, React.Dispatch<React.SetStateAction<string>>][]).map(
            ([label, cur, setCur, goal, setGoal]) => (
              <div key={label}>
                <p className="font-saira text-[10px] uppercase tracking-[0.14em] text-zinc-300 mb-1.5">
                  {label}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number" step="0.5" min="0" max="1000"
                    value={cur}
                    onChange={(e) => setCur(e.target.value)}
                    placeholder={t("you.currentKg")}
                    className="rounded-xl border border-white/10 bg-surface-panel px-3 py-2 font-saira text-base sm:text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/50 [color-scheme:dark]"
                  />
                  <input
                    type="number" step="0.5" min="0" max="1000"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder={t("you.goalKg")}
                    className="rounded-xl border border-white/10 bg-surface-panel px-3 py-2 font-saira text-base sm:text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/50 [color-scheme:dark]"
                  />
                </div>
              </div>
            )
          )}
        </div>
        <SaveButton
          label={btnLabel("strength")}
          disabled={!!savingSection}
          onClick={() => save("strength", {
            squat_current_kg:    squatCurrent  ? parseFloat(squatCurrent)  : null,
            squat_goal_kg:       squatGoal     ? parseFloat(squatGoal)     : null,
            bench_current_kg:    benchCurrent  ? parseFloat(benchCurrent)  : null,
            bench_goal_kg:       benchGoal     ? parseFloat(benchGoal)     : null,
            deadlift_current_kg: dlCurrent     ? parseFloat(dlCurrent)     : null,
            deadlift_goal_kg:    dlGoal        ? parseFloat(dlGoal)        : null,
          })}
        />
      </Section>

      {/* ── Mental goals ────────────────────────────────────── */}
      <Section
        label={t("you.sectionMentalGoals")}
        summary={(() => {
          const n = mentalGoals.filter(Boolean).length;
          if (!n) return t("you.notSet");
          return t(n === 1 ? "you.goalsCount" : "you.goalsCountPlural", { n });
        })()}
      >
        <div className="space-y-2 mb-3">
          {mentalGoals.map((g, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="font-saira text-[10px] text-purple-400 font-bold mt-3 flex-shrink-0 w-4">
                {String(i + 1).padStart(2, "0")}
              </span>
              <input
                type="text"
                value={g}
                onChange={(e) => {
                  const next = [...mentalGoals];
                  next[i] = e.target.value;
                  setMentalGoals(next);
                }}
                placeholder={i === 0
                  ? t("onboarding.goalRequired", { n: i + 1 })
                  : t("onboarding.goalOptional", { n: i + 1 })}
                maxLength={200}
                className="flex-1 rounded-xl border border-white/10 bg-surface-panel px-3 py-2 font-saira text-base sm:text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/50 [color-scheme:dark]"
              />
            </div>
          ))}
        </div>
        <SaveButton
          label={btnLabel("mental")}
          disabled={!!savingSection}
          onClick={() => save("mental", {
            mental_goals: mentalGoals.filter(Boolean),
          })}
        />
      </Section>

      {/* ── Training schedule ───────────────────────────────── */}
      <Section
        label={t("you.sectionTrainingSchedule")}
        summary={trainingDays ? `${trainingDays}${t("you.timesPerWeek")}` : t("you.notSet")}
      >
        <label className="block font-saira text-[10px] uppercase tracking-[0.14em] text-zinc-300 mb-2">
          {t("you.trainingDaysWeek")}
        </label>
        <div className="flex gap-2 mb-3">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setTrainingDays(n)}
              className={`flex-1 rounded-xl border py-2 font-saira text-xs font-semibold transition ${
                trainingDays === n
                  ? "border-purple-500 bg-purple-600 text-white"
                  : "border-white/10 bg-surface-panel text-zinc-400 hover:border-purple-500/40 hover:text-white"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <SaveButton
          label={btnLabel("training")}
          disabled={!!savingSection}
          onClick={() => save("training", { training_days_per_week: trainingDays })}
        />
      </Section>

      {/* ── Coach picker ─────────────────────────────────────── */}
      <Section
        label={t("you.sectionCoach")}
        summary={coachId ? (coaches.find((c) => c.id === coachId)?.display_name ?? t("you.connected")) : t("you.notConnected")}
      >
        {(() => {
          const currentCoach = coaches.find((c) => c.id === coachId);
          const showStatic = !showCoachPicker;

          const openPicker = () => {
            setShowCoachPicker(true);
            if (coachesLoaded) return;
            setLoadingCoaches(true);
            fetch("/api/coaches")
              .then((r) => r.json())
              .then((data: CoachOption[]) => setCoaches(Array.isArray(data) ? data : []))
              .catch((err) => console.error("[page] async operation failed", err))
              .finally(() => {
                setCoachesLoaded(true);
                setLoadingCoaches(false);
              });
          };

          const pickCoach = (id: string | null) => {
            setCoachId(id);
            save("coach", { coach_id: id });
            setShowCoachPicker(false);
          };

          if (showStatic) {
            return (
              <>
                {coachId ? (
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
                    <p className="font-saira text-sm text-emerald-300">
                      {currentCoach
                        ? t("you.coachConnectedTo", { name: currentCoach.display_name })
                        : t("you.coachConnected")}
                    </p>
                  </div>
                ) : (
                  <p className="font-saira text-sm text-zinc-300 mb-3">{t("you.coachNotConnected")}</p>
                )}
                <button
                  type="button"
                  onClick={openPicker}
                  className="rounded-xl border border-white/10 bg-surface-panel hover:border-purple-500/40 hover:text-white px-4 py-2 font-saira text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400 transition"
                >
                  {coachId ? t("you.changeCoach") : t("you.chooseCoach")}
                </button>
              </>
            );
          }

          return (
            <>
              {loadingCoaches ? (
                <div className="flex justify-center py-6">
                  <div className="w-5 h-5 rounded-full border-2 border-purple-400/40 border-t-purple-400 animate-spin" />
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => pickCoach(null)}
                    className={`w-full flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                      coachId === null
                        ? "border-purple-500 bg-purple-500/10"
                        : "border-white/10 bg-surface-panel hover:border-white/20"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-zinc-700 flex items-center justify-center flex-shrink-0">
                      <span className="font-saira text-xs text-zinc-400">–</span>
                    </div>
                    <p className="font-saira text-sm font-semibold text-white">{t("onboarding.noCoachLabel")}</p>
                    {coachId === null && (
                      <span className="ml-auto text-purple-400 text-sm">✓</span>
                    )}
                  </button>
                  {coaches.map((coach) => (
                    <button
                      key={coach.id}
                      type="button"
                      onClick={() => pickCoach(coach.id)}
                      className={`w-full flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                        coachId === coach.id
                          ? "border-purple-500 bg-purple-500/10"
                          : "border-white/10 bg-surface-panel hover:border-white/20"
                      }`}
                    >
                      {coach.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={coach.avatar_url}
                          alt={coach.display_name}
                          className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-purple-900 flex items-center justify-center flex-shrink-0">
                          <span className="font-saira text-[10px] font-bold text-purple-300">
                            {initials(coach.display_name)}
                          </span>
                        </div>
                      )}
                      <p className="font-saira text-sm font-semibold text-white">
                        {coach.display_name}
                      </p>
                      {coachId === coach.id && (
                        <span className="ml-auto text-purple-400 text-sm">✓</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowCoachPicker(false)}
                className="mt-3 font-saira text-[10px] text-zinc-400 hover:text-zinc-400 underline transition"
              >
                {t("common.cancel")}
              </button>
            </>
          );
        })()}
      </Section>

      {/* ── Ego States — only shown once at least one state is saved ── */}
      {egoStateCount !== null && egoStateCount > 0 && (
        <Link
          href="/ego-states"
          className="flex items-center justify-between w-full mb-4 rounded-2xl border border-white/5 bg-surface-card px-5 py-4 font-saira hover:border-purple-500/20 transition group"
        >
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 bg-purple-400" />
            <div>
              <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-400 group-hover:text-purple-300 transition">
                {t("egoStates.youSection")}
              </p>
              <p className="font-saira text-xs text-zinc-500 mt-0.5">
                {egoStateCount === 1
                  ? t("egoStates.stateCount").replace("{n}", "1")
                  : t("egoStates.stateCountPlural").replace("{n}", String(egoStateCount))}
              </p>
            </div>
          </div>
          <span className="text-zinc-400 group-hover:text-purple-400 transition">→</span>
        </Link>
      )}

      {/* ── Guide link ───────────────────────────────────────── */}
      <Link
        href="/guide"
        className="flex items-center justify-between w-full mt-2 rounded-2xl border border-white/5 bg-surface-card px-5 py-4 font-saira text-sm text-zinc-400 hover:text-purple-300 hover:border-purple-500/20 transition group"
      >
        <div className="flex items-center gap-3">
          <span className="text-lg">📖</span>
          <div>
            <p className="font-saira text-sm font-semibold text-zinc-300 group-hover:text-purple-300 transition">
              {t("you.guideTitle")}
            </p>
            <p className="font-saira text-[10px] text-zinc-400">
              {t("you.guideDesc")}
            </p>
          </div>
        </div>
        <span className="text-zinc-400 group-hover:text-purple-400 transition">→</span>
      </Link>

      {/* ── Notifications ─────────────────────────────────────── */}
      <NotificationsRow />

      {/* ── AI Coach Voice (PR tier only) ────────────────────── */}
      {profile?.ai_access && (
        <AiVoiceRow
          currentVoiceId={profile.preferred_voice_id ?? null}
          onSave={(id) => {
            setProfile((p) => p ? { ...p, preferred_voice_id: id } : p);
            save("voice", { preferred_voice_id: id });
          }}
        />
      )}

      {/* ── Language ─────────────────────────────────────────── */}
      <LanguageSwitcher />

      {/* ── Appearance ───────────────────────────────────────── */}
      <AppearanceRow />

      {/* ── What's new ───────────────────────────────────────── */}
      <Section label={t("you.sectionWhatsNew")}>
        <DevLogViewer />
      </Section>

      {/* ── Legal ────────────────────────────────────────────── */}
      <div className="flex items-center justify-center gap-4 mt-6 mb-2">
        <Link href="/privacy" className="font-saira text-[11px] text-zinc-500 hover:text-zinc-300 transition">
          Privacy Policy
        </Link>
        <span className="text-zinc-700">·</span>
        <Link href="/terms" className="font-saira text-[11px] text-zinc-500 hover:text-zinc-300 transition">
          Terms of Service
        </Link>
      </div>

      {/* ── Sign out ─────────────────────────────────────────── */}
      <SignOutButton />

      {/* ── Delete account ──────────────────────────────────── */}
      <DeleteAccountButton />
    </div>
  );
}

// ── AI Coach Voice selector ───────────────────────────────────────────────────

const AI_VOICES = [
  { id: "VWknec4A1Xstw9k9JeMP", name: "Clarice", description: "Warm & motivating" },
  { id: "e2NxMia8kZbV4DC84FLu", name: "David",   description: "Clear & direct" },
  { id: "kynNV0Agr0aEsL81PMd4", name: "Jacqueline", description: "Calm & focused" },
] as const;

const VOICE_PREVIEW_TEXT = "Trust the process. You're ready for this.";

function AiVoiceRow({
  currentVoiceId,
  onSave,
}: {
  currentVoiceId: string | null;
  onSave: (id: string) => void;
}) {
  const [previewing, setPreviewing] = React.useState<string | null>(null);

  // Ref-held element + blob URL so a stacked click or an unmount mid-preview
  // can always find and tear down the currently playing audio, instead of
  // relying solely on the "ended" event (which never fires on unmount).
  const audioElRef = React.useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = React.useRef<string | null>(null);

  const stopPreview = React.useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.src = "";
      audioElRef.current = null;
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  // Stop + revoke on unmount so navigating away mid-preview doesn't leave
  // the blob alive / audio audibly playing for the document's lifetime.
  React.useEffect(() => {
    return () => { stopPreview(); };
  }, [stopPreview]);

  const playPreview = async (voiceId: string) => {
    if (previewing) return;
    setPreviewing(voiceId);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: VOICE_PREVIEW_TEXT, voiceId }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const blob = await res.blob();
      stopPreview(); // tear down any previous preview before starting a new one
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;
      const audio = new Audio(url);
      audioElRef.current = audio;
      // previewing is cleared here (not in `finally`) so the re-entrancy
      // guard above stays in effect for the full duration of playback,
      // not just until play() starts.
      audio.onended = () => { stopPreview(); setPreviewing(null); };
      audio.onerror = () => { stopPreview(); setPreviewing(null); };
      await audio.play();
    } catch {
      // silently ignore preview errors
      stopPreview();
      setPreviewing(null);
    }
  };

  return (
    <div className="rounded-2xl border border-white/5 bg-surface-card mb-4 px-5 py-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 bg-purple-500/15 text-purple-400">
          <svg viewBox="0 0 20 20" className="w-4 h-4" fill="none" aria-hidden>
            <path d="M10 2a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M5 10a5 5 0 0 0 10 0M10 15v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-400">
            AI Coach Voice
          </p>
          <p className="font-saira text-[11px] text-zinc-400 mt-0.5">
            Choose the voice for your AI Coach
          </p>
        </div>
      </div>

      {/* Voice cards */}
      <div className="flex flex-col gap-2">
        {AI_VOICES.map((voice) => {
          const isSelected = (currentVoiceId ?? AI_VOICES[0].id) === voice.id;
          const isLoading = previewing === voice.id;
          return (
            <button
              key={voice.id}
              type="button"
              onClick={() => onSave(voice.id)}
              className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-all border ${
                isSelected
                  ? "border-purple-500/60 bg-purple-500/10"
                  : "border-white/5 bg-white/3 hover:bg-white/5"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* Selection indicator */}
                <span className={`w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center border-2 transition ${
                  isSelected ? "border-purple-400 bg-purple-400" : "border-zinc-600"
                }`}>
                  {isSelected && (
                    <svg viewBox="0 0 8 8" className="w-2 h-2 text-white" fill="currentColor" aria-hidden>
                      <circle cx="4" cy="4" r="2" />
                    </svg>
                  )}
                </span>
                <div className="min-w-0">
                  <p className={`font-saira text-sm font-semibold ${isSelected ? "text-white" : "text-zinc-300"}`}>
                    {voice.name}
                  </p>
                  <p className="font-saira text-[11px] text-zinc-500">{voice.description}</p>
                </div>
              </div>

              {/* Preview button */}
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); playPreview(voice.id); }}
                disabled={!!previewing}
                className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition ${
                  isLoading
                    ? "bg-purple-500/30 text-purple-300 animate-pulse"
                    : "bg-white/6 text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-40"
                }`}
                aria-label={`Preview ${voice.name} voice`}
              >
                {isLoading ? (
                  <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="currentColor" aria-hidden>
                    <rect x="4" y="4" width="4" height="12" rx="1" />
                    <rect x="12" y="4" width="4" height="12" rx="1" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="currentColor" aria-hidden>
                    <path d="M6.3 4.2a1 1 0 0 0-1.3.96v9.68a1 1 0 0 0 1.3.96l9-4.84a1 1 0 0 0 0-1.92L6.3 4.2z" />
                  </svg>
                )}
              </button>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const NOTIF_DISMISSED_KEY = "pf-notif-dismissed";

function NotificationsRow() {
  const [permState, setPermState] = React.useState<"loading" | "granted" | "default" | "denied" | "unavailable">("loading");
  const [requesting, setRequesting] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") { setPermState("unavailable"); return; }
    if (!("Notification" in window)) { setPermState("unavailable"); return; }
    setPermState(Notification.permission as "granted" | "default" | "denied");
  }, []);

  const enable = async () => {
    setRequesting(true);
    const perm = await Notification.requestPermission();
    setPermState(perm);
    if (perm === "granted") {
      // Clear the snooze so the banner also re-shows properly next session
      localStorage.removeItem(NOTIF_DISMISSED_KEY);
      // Subscribe to push
      const { subscribeToPush } = await import("@/lib/pushClient");
      await subscribeToPush().catch((err) => console.error("[page] async operation failed", err));
      // Schedule the reminder
      const { scheduleCheckinNotification } = await import("@/lib/checkinReminder");
      scheduleCheckinNotification(19);
    }
    setRequesting(false);
  };

  const reEnable = () => {
    // Clear the snooze dismissal so the banner shows again on next page load
    localStorage.removeItem(NOTIF_DISMISSED_KEY);
    enable();
  };

  // Not supported or already granted without anything actionable to show — still show status
  if (permState === "loading" || permState === "unavailable") return null;

  return (
    <div className="rounded-2xl border border-white/5 bg-surface-card mb-4 px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Bell icon */}
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
            permState === "granted" ? "bg-emerald-500/15 text-emerald-400" : "bg-zinc-700/50 text-zinc-500"
          }`}>
            <svg viewBox="0 0 20 20" className="w-4 h-4" fill="none" aria-hidden>
              <path
                d="M10 2a6 6 0 0 0-6 6v2.586l-1.707 1.707A1 1 0 0 0 3 14h14a1 1 0 0 0 .707-1.707L16 10.586V8a6 6 0 0 0-6-6z"
                stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"
              />
              <path d="M8 14a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-400">
              Notifications
            </p>
            <p className="font-saira text-[11px] text-zinc-400 mt-0.5">
              {permState === "granted"
                ? "Enabled — you'll get daily reminders"
                : permState === "denied"
                ? "Blocked in browser settings"
                : "Off — enable for daily check-in reminders"}
            </p>
          </div>
        </div>
        {permState === "granted" ? (
          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center">
            <svg viewBox="0 0 12 12" className="w-3 h-3 text-emerald-400" fill="none" aria-hidden>
              <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        ) : permState === "denied" ? (
          <span className="flex-shrink-0 font-saira text-[9px] uppercase tracking-wider text-zinc-500 text-right leading-tight max-w-[80px]">
            Allow in<br />browser
          </span>
        ) : (
          <button
            type="button"
            disabled={requesting}
            onClick={reEnable}
            className="flex-shrink-0 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 px-3 py-1.5 font-saira text-xs font-semibold text-white transition"
          >
            {requesting ? "…" : "Enable"}
          </button>
        )}
      </div>
    </div>
  );
}

function AppearanceRow() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useT();
  const isDark = theme === "dark";
  return (
    <div className="rounded-2xl border border-white/5 bg-surface-card mb-4 px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-400">
            {t("you.appearanceRow")}
          </p>
          <p className="font-saira text-[11px] text-zinc-400 mt-0.5">
            {isDark ? t("you.appearanceDark") : t("you.appearanceLight")}
          </p>
        </div>
        <button
          onClick={toggleTheme}
          aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
          className={`relative inline-flex h-7 w-13 flex-shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 focus:outline-none ${
            isDark
              ? "border-purple-500/30 bg-purple-500/20"
              : "border-amber-400/40 bg-amber-400/15"
          }`}
          style={{ width: "3.25rem" }}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full shadow transition-transform duration-200 ${
              isDark
                ? "translate-x-0 bg-purple-400"
                : "translate-x-6 bg-amber-400"
            }`}
            style={{ margin: "1px" }}
          />
        </button>
      </div>
    </div>
  );
}

function SignOutButton() {
  const router = useRouter();
  const { t } = useT();
  return (
    <button
      onClick={async () => {
        await fetch("/auth/sign-out", { method: "POST" });
        router.replace("/auth/sign-in");
      }}
      className="w-full mt-2 rounded-2xl border border-white/5 bg-surface-card py-4 font-saira text-sm text-zinc-300 hover:text-rose-400 hover:border-rose-500/20 transition"
    >
      {t("auth.signOut")}
    </button>
  );
}

function DeleteAccountButton() {
  const router = useRouter();
  const { t } = useT();
  const [confirming, setConfirming] = React.useState(false);
  const [typed, setTyped] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const doDelete = async () => {
    setDeleting(true);
    setError(null);
    const res = await fetch("/api/me", { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? t("you.saveFailed"));
      setDeleting(false);
      return;
    }
    await fetch("/auth/sign-out", { method: "POST" });
    router.replace("/auth/sign-in");
  };

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="w-full mt-2 rounded-2xl border border-white/5 bg-surface-card py-4 font-saira text-sm text-zinc-500 hover:text-rose-400 hover:border-rose-500/20 transition"
      >
        {t("you.deleteAccount")}
      </button>
    );
  }

  return (
    <div className="w-full mt-2 rounded-2xl border border-rose-500/20 bg-rose-500/[0.04] p-5 space-y-3">
      <p className="font-saira text-xs text-rose-300">{t("you.deleteAccountWarn")}</p>
      <label className="block font-saira text-[10px] uppercase tracking-[0.14em] text-zinc-400">
        {t("you.deleteConfirm")}
      </label>
      <input
        type="text"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-surface-panel px-3 py-2 font-saira text-base sm:text-sm text-white focus:outline-none focus:border-rose-500/50"
      />
      {error && <p className="font-saira text-xs text-red-400">{error}</p>}
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={typed !== "DELETE" || deleting}
          onClick={doDelete}
          className="rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 px-4 py-2 font-saira text-xs font-semibold uppercase tracking-[0.14em] text-white transition"
        >
          {deleting ? "…" : t("you.deleteAccount")}
        </button>
        <button
          type="button"
          onClick={() => { setConfirming(false); setTyped(""); setError(null); }}
          className="font-saira text-xs text-zinc-500 hover:text-zinc-300 transition"
        >
          {t("common.cancel")}
        </button>
      </div>
    </div>
  );
}

// ── Meet config section ───────────────────────────────────────────────────────

function MeetConfigSection() {
  type Cfg = { squat_opener?: number; bench_opener?: number; deadlift_opener?: number; flight_size?: number; seconds_per_person?: number };
  const [cfg, setCfg] = React.useState<Cfg>({});
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/me/meet-config").then(r => r.ok ? r.json() : {}).then(setCfg).catch((err) => console.error("[page] async operation failed", err));
  }, []);

  function field(key: keyof Cfg) {
    return String(cfg[key] ?? "");
  }
  function set(key: keyof Cfg, val: string) {
    const n = parseFloat(val);
    setCfg(c => ({ ...c, [key]: isNaN(n) ? undefined : n }));
  }

  async function save() {
    setSaving(true);
    await fetch("/api/me/meet-config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-5 space-y-4">
      <p className="font-saira text-[9px] font-bold uppercase tracking-[0.28em] text-rose-400">Meet day setup</p>

      {/* Openers */}
      <div className="space-y-2">
        <p className="font-saira text-[10px] uppercase tracking-[0.18em] text-zinc-400">Openers (kg)</p>
        <div className="grid grid-cols-3 gap-2">
          {(["squat", "bench", "deadlift"] as const).map(lift => (
            <div key={lift}>
              <label className="block font-saira text-[9px] text-zinc-500 mb-1 uppercase tracking-wider">{lift}</label>
              <input type="number" step="0.5" value={field(`${lift}_opener` as keyof Cfg)}
                onChange={e => set(`${lift}_opener` as keyof Cfg, e.target.value)}
                placeholder="kg"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-saira text-sm text-white placeholder-zinc-600 outline-none focus:border-rose-400/40" />
            </div>
          ))}
        </div>
      </div>

      {/* Flight */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-saira text-[9px] text-zinc-500 mb-1 uppercase tracking-wider">Flight size (people)</label>
          <input type="number" min={2} max={20} value={field("flight_size")}
            onChange={e => set("flight_size", e.target.value)}
            placeholder="e.g. 8"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-saira text-sm text-white placeholder-zinc-600 outline-none focus:border-rose-400/40" />
        </div>
        <div>
          <label className="block font-saira text-[9px] text-zinc-500 mb-1 uppercase tracking-wider">Seconds per person</label>
          <input type="number" min={30} max={180} value={field("seconds_per_person")}
            onChange={e => set("seconds_per_person", e.target.value)}
            placeholder="90"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-saira text-sm text-white placeholder-zinc-600 outline-none focus:border-rose-400/40" />
        </div>
      </div>

      <button onClick={save} disabled={saving}
        className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 py-2 font-saira text-[11px] font-bold uppercase tracking-[0.18em] text-white disabled:opacity-50 transition">
        {saving ? "Saving…" : saved ? "✓ Saved" : "Save meet setup"}
      </button>
    </div>
  );
}

// ── Small shared components ───────────────────────────────────────────────────

function Section({
  label,
  summary,
  children,
  defaultOpen = false,
}: {
  label: string;
  summary?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const { t } = useT();
  // "Not set" means the section is empty — show a grey dot; otherwise green
  const isFilled = summary && summary !== t("you.notSet");
  return (
    <div className="rounded-2xl border border-white/5 bg-surface-card mb-4 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          {/* Filled / empty indicator dot */}
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isFilled ? "bg-emerald-400" : "bg-zinc-600"}`} />
          <p className="font-saira text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-400 flex-shrink-0">
            {label}
          </p>
          {!open && summary && (
            <span className="font-saira text-xs text-zinc-400 truncate">{summary}</span>
          )}
        </div>
        <ChevronIcon open={open} />
      </button>
      {open && <div className="px-5 pb-5">{children}</div>}
    </div>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`w-4 h-4 flex-shrink-0 text-zinc-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
      fill="none"
      aria-hidden
    >
      <path
        d="M4 6l4 4 4-4"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SaveButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 px-4 py-2 font-saira text-xs font-semibold uppercase tracking-[0.14em] text-white transition"
    >
      {label}
    </button>
  );
}
