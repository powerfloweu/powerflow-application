// app/powerflow-application/page.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import { TIER_DESCRIPTIONS } from "@/lib/plan";
import { PERIOD_PRICES } from "@/lib/stripePricing";

type Lang = "en" | "de" | "hu";

// Amounts come from Stripe pricing ("€9 / month" → "€9") so the home page
// never drifts from what checkout charges; only the words around them are
// translated.
const price = (key: keyof typeof PERIOD_PRICES) => PERIOD_PRICES[key].split(" ")[0];
const P = {
  secondMonthly: price("second_monthly"),
  secondYearly: price("second_yearly"),
  prMonthly: price("pr_monthly"),
  pr6mo: price("pr_6mo"),
  prYearly: price("pr_yearly"),
};

type TierKey = "opener" | "second" | "pr";

type AppCopy = {
  navLink: string;
  eyebrow: string;
  title: string;
  lead: string;
  note: string;
  tiers: Record<
    TierKey,
    { name: string; price: string; description: string; features: string[]; alts: [string, string] }
  >;
  alsoTitle: string;
  also: { title: string; text: string }[];
  coachTitle: string;
  coachText: string;
  coachAlt: string;
  coachDemo: string;
  athleteDemo: string;
  startFree: string;
  compareTiers: string;
};

type CopyEntry = {
  app: AppCopy;
  heroTagline: string;
  heroTitle: string;
  heroSubtitle: string;
  intro: string;
  cta: string;
  progressLabel: (current: number, total: number) => string;
  steps: string[];
  labels: {
    languagePrompt: string;
    languageHelper: string;
    fullName: string;
    email: string;
    instagram: string;
    yearsPowerlifting: string;
    bestLifts: string;
    weightClass: string;
    upcomingComps: string;
    mainBarrier: string;
    confidenceBreak: string;
    overthinking: string;
    previousWork: string;
    selfScaleHint: string;
    confidenceReg: string;
    focusFatigue: string;
    handlingPressure: string;
    competitionAnxiety: string;
    emotionalRecovery: string;
    mentalGoals: string;
    expectations: string;
    previousTools: string;
    anythingElse: string;
    consentCase: string;
    yes: string;
    no: string;
    submit: string;
    next: string;
    back: string;
  };
  disclaimer: string;
  submitFailed: string;
};

const copy: Record<Lang, CopyEntry> = {
  en: {
    app: {
      navLink: "See the app",
      eyebrow: "The PowerFlow app",
      title: "Three attempts. One app.",
      lead: "Mental performance training for powerlifters — journal, course, and coaching tools.",
      note: "The tiers are named after your attempts. Start with your opener, free, and go heavier when you want more. The screens show the app’s demo athlete.",
      tiers: {
        opener: {
          name: "Opener",
          price: "Free",
          description: TIER_DESCRIPTIONS.opener,
          features: [
            "Daily journal & training log",
            "Athlete profile with your lifts and meet date",
            "Check-in reminders",
            "Relaxation audio: progressive muscle relaxation and autogenic training",
          ],
          alts: [
            "Journal screen with the demo athlete’s entries before and after top sets",
            "Training log screen answering what went well and what to work on next",
          ],
        },
        second: {
          name: "Second",
          price: `${P.secondMonthly} a month · ${P.secondYearly} a year`,
          description: TIER_DESCRIPTIONS.second,
          features: [
            "Everything in Opener",
            "Squat, bench and deadlift visualizations",
            "Resource activation and affirmations",
            "Mental performance scripts",
            "Voice work sessions",
            "Psychological test reports",
          ],
          alts: [
            "Tools screen listing the audio library grouped by tier",
            "Squat visualization playing, with its script shown on screen",
          ],
        },
        pr: {
          name: "PR",
          price: `${P.prMonthly} a month · ${P.pr6mo} for 6 months · ${P.prYearly} a year`,
          description: TIER_DESCRIPTIONS.pr,
          features: [
            "Everything in Second",
            "Barrier work, error correction and competition-day visualization",
            "16-week mental performance course",
            "AI coaching chat",
            "Personalised course plan",
          ],
          alts: [
            "Course screen showing week 3 of the 16-week programme",
            "AI coach chat answering a question about opener weights",
          ],
        },
      },
      alsoTitle: "Also inside",
      also: [
        { title: "Meet day mode", text: "A competition-day view for your attempts and warm-ups." },
        { title: "Post-competition reflection", text: "Five questions after your meet, shared with your coach." },
        { title: "Push reminders", text: "Notifications for check-ins and coach messages." },
        { title: "EN · DE · HU", text: "The app in English, German and Hungarian." },
      ],
      coachTitle: "Coaching a team?",
      coachText:
        "The coach dashboard shows who needs attention first. Read journal entries and check-ins, suggest a library tool, and run monthly check-ins.",
      coachAlt: "Desktop coach dashboard with athlete counts, an invite code and the athletes who need attention",
      coachDemo: "See the coach demo",
      athleteDemo: "See the athlete demo",
      startFree: "Start free",
      compareTiers: "Compare tiers",
    },
    heroTagline: "PowerFlow • Mental preparation for powerlifters",
    heroTitle: "Application",
    heroSubtitle:
      "Unlock your optimal performance with a structured, science-based mental coaching program designed specifically for powerlifters.",
    intro:
      "For powerlifters who want to take their mental preparation, competition mindset, and long-term development to the next level with the PowerFlow method.",
    cta: "I want to upgrade my mindset",
    progressLabel: (current: number, total: number) =>
      `Step ${current} of ${total}`,
    steps: [
      "1. Language & basics",
      "2. Powerlifting profile",
      "3. Mindset & self-assessment",
      "4. Goals & commitment",
    ],
    labels: {
      languagePrompt: "Preferred language for the form",
      languageHelper: "Choose one language to continue.",
      fullName: "Full name",
      email: "Email address",
      instagram: "Instagram handle",
      yearsPowerlifting: "How long have you been powerlifting?",
      bestLifts: "Best lifts (S/B/D – competition or gym)",
      weightClass: "Weight class",
      upcomingComps: "Upcoming competition (date)",
      mainBarrier: "Right now, what holds your performance back the most?",
      confidenceBreak: "In which situations does your confidence break?",
      overthinking: "When do you start to overthink or lose focus?",
      previousWork:
        "Have you worked with a mental coach or sports psychologist before? What helped, what didn’t?",
      selfScaleHint: "1 = very low, 10 = very high",
      confidenceReg: "Confidence regulation",
      focusFatigue: "Focus under fatigue",
      handlingPressure: "Handling pressure",
      competitionAnxiety: "Competition anxiety",
      emotionalRecovery: "Emotional recovery after bad sessions or meets",
      mentalGoals:
        "What three mental goals would you like to achieve in the next 3 months?",
      expectations:
        "What do you expect from the coaching process and from us as a team?",
      previousTools:
        "What mental strategies or tools have you used so far? How did they work?",
      anythingElse: "Anything else you’d like us to know?",
      consentCase:
        "Do you agree to the anonymous use of your case for educational purposes (e.g., supervision)?",
      yes: "Yes",
      no: "No",
      submit: "Submit application",
      next: "Next",
      back: "Back",
    },
    disclaimer:
      "By submitting, you apply for 1:1 mental coaching with David Sipos (PowerFlow). Submitting does not guarantee acceptance.",
    submitFailed:
      "Something went wrong sending your application — nothing was submitted. Please check your connection and press the button again.",
  },
  de: {
    app: {
      navLink: "Zur App",
      eyebrow: "Die PowerFlow App",
      title: "Drei Versuche. Eine App.",
      lead: "Mentales Leistungstraining für Powerlifter — Journal, Kurs und Coaching-Tools.",
      note: "Die Stufen heißen wie deine Versuche. Starte kostenlos mit deinem Opener und steigere dich, wenn du mehr willst. Die Screens zeigen den Demo-Athleten der App.",
      tiers: {
        opener: {
          name: "Opener",
          price: "Kostenlos",
          description: "Halte deine Einheiten im Journal fest und verfolge dein Training.",
          features: [
            "Tägliches Journal & Trainingslog",
            "Athletenprofil mit Bestleistungen und Wettkampfdatum",
            "Check-in-Erinnerungen",
            "Entspannungs-Audios: progressive Muskelentspannung und autogenes Training",
          ],
          alts: [
            "Journal mit Einträgen des Demo-Athleten vor und nach den Topsätzen",
            "Trainingslog mit dem, was gut lief, und dem Fokus für die nächste Einheit",
          ],
        },
        second: {
          name: "Second",
          price: `${P.secondMonthly} pro Monat · ${P.secondYearly} pro Jahr`,
          description: "Das komplette Toolkit für mentale Leistung.",
          features: [
            "Alles aus Opener",
            "Visualisierungen für Kniebeuge, Bankdrücken und Kreuzheben",
            "Ressourcenaktivierung und Affirmationen",
            "Mentale Leistungsskripte",
            "Voice-Work-Sessions",
            "Auswertungen psychologischer Tests",
          ],
          alts: [
            "Tools-Ansicht mit der Audio-Bibliothek, nach Stufen gruppiert",
            "Kniebeugen-Visualisierung läuft, das Skript steht auf dem Bildschirm",
          ],
        },
        pr: {
          name: "PR",
          price: `${P.prMonthly} pro Monat · ${P.pr6mo} für 6 Monate · ${P.prYearly} pro Jahr`,
          description: "Alle Tools, der komplette Kurs und dein KI-Coach.",
          features: [
            "Alles aus Second",
            "Barrierearbeit, Fehlerkorrektur und Wettkampftag-Visualisierung",
            "16-wöchiger Kurs für mentale Leistung",
            "KI-Coaching-Chat",
            "Persönlicher Kursplan",
          ],
          alts: [
            "Kursansicht mit Woche 3 des 16-Wochen-Programms",
            "KI-Coach beantwortet eine Frage zu Opener-Gewichten",
          ],
        },
      },
      alsoTitle: "Auch dabei",
      also: [
        { title: "Meet-Day-Modus", text: "Eine Wettkampftag-Ansicht für deine Versuche und dein Aufwärmen." },
        { title: "Reflexion nach dem Wettkampf", text: "Fünf Fragen nach deinem Wettkampf, geteilt mit deinem Coach." },
        { title: "Push-Erinnerungen", text: "Benachrichtigungen für Check-ins und Nachrichten vom Coach." },
        { title: "EN · DE · HU", text: "Die App auf Englisch, Deutsch und Ungarisch." },
      ],
      coachTitle: "Du coachst ein Team?",
      coachText:
        "Das Coach-Dashboard zeigt zuerst, wer Aufmerksamkeit braucht. Lies Journaleinträge und Check-ins, schlage ein Tool aus der Bibliothek vor und führe monatliche Check-ins durch.",
      coachAlt: "Coach-Dashboard am Desktop mit Athletenzahlen, Einladungscode und den Athleten, die Aufmerksamkeit brauchen",
      coachDemo: "Coach-Demo ansehen",
      athleteDemo: "Athleten-Demo ansehen",
      startFree: "Kostenlos starten",
      compareTiers: "Stufen vergleichen",
    },
    heroTagline: "PowerFlow • Mentale Vorbereitung für Powerlifter",
    heroTitle: "PowerFlow Bewerbung",
    heroSubtitle:
      "Erreiche dein Leistungsoptimum mit einem strukturierten, wissenschaftsbasierten Mentalcoaching – speziell für Powerlifter.",
    intro:
      "Für Wettkampfs-Powerlifter:innen und ambitionierte Athlet:innen, die 1:1 an mentaler Vorbereitung, Wettkampf-Mindset und langfristiger Entwicklung mit der PowerFlow-Methode arbeiten wollen.",
    cta: "Bewerbung starten",
    progressLabel: (current: number, total: number) =>
      `Schritt ${current} von ${total}`,
    steps: [
      "1. Sprache & Basisdaten",
      "2. Powerlifting-Profil",
      "3. Mindset & Selbsteinschätzung",
      "4. Ziele & Commitment",
    ],
    labels: {
      languagePrompt: "Bevorzugte Sprache für das Formular",
      languageHelper: "Wähle eine Sprache, um fortzufahren.",
      fullName: "Vollständiger Name",
      email: "E-Mail-Adresse",
      instagram: "Instagram-Handle",
      yearsPowerlifting: "Seit wann betreibst du Powerlifting?",
      bestLifts: "Bestleistungen (K/D/B – Wettkampf oder Gym)",
      weightClass: "Gewichtsklasse",
      upcomingComps: "Bevorstehender Wettkampf (Datum)",
      mainBarrier: "Was bremst deine Leistung aktuell am meisten aus?",
      confidenceBreak: "In welchen Situationen bricht dein Selbstvertrauen?",
      overthinking: "Wann beginnst du zu überanalysieren oder Fokus zu verlieren?",
      previousWork:
        "Hast du bereits mit Mentalcoach oder Sportpsycholog:in gearbeitet? Was half, was nicht?",
      selfScaleHint: "1 = sehr niedrig, 10 = sehr hoch",
      confidenceReg: "Selbstvertrauen steuern",
      focusFatigue: "Fokus bei Ermüdung",
      handlingPressure: "Umgang mit Druck",
      competitionAnxiety: "Wettkampfangst",
      emotionalRecovery: "Emotionale Erholung nach schlechten Einheiten/Meets",
      mentalGoals:
        "Welche drei mentalen Ziele möchtest du in den nächsten 3 Monaten erreichen?",
      expectations:
        "Was erwartest du vom Coaching-Prozess und von uns als Team?",
      previousTools:
        "Welche mentalen Strategien oder Tools hast du bisher genutzt? Wie wirkten sie?",
      anythingElse: "Gibt es sonst noch etwas Wichtiges?",
      consentCase:
        "Stimmst du der anonymisierten Nutzung deines Falls zu Ausbildungszwecken zu (z. B. Supervision)?",
      yes: "Ja",
      no: "Nein",
      submit: "Bewerbung absenden",
      next: "Weiter",
      back: "Zurück",
    },
    disclaimer:
      "Mit dem Absenden bewirbst du dich für 1:1 Mentalcoaching mit David Sipos (PowerFlow). Eine Annahme ist nicht garantiert.",
    submitFailed:
      "Beim Senden deiner Bewerbung ist etwas schiefgelaufen — es wurde nichts übermittelt. Prüfe deine Verbindung und klicke erneut.",
  },
  hu: {
    app: {
      navLink: "Az app",
      eyebrow: "A PowerFlow app",
      title: "Három kísérlet. Egy app.",
      lead: "Mentális teljesítménytréning erőemelőknek — napló, kurzus és coaching eszközök.",
      note: "A szintek a versenykísérleteidről kapták a nevüket. Kezdd ingyen az openerrel, és lépj feljebb, amikor többet szeretnél. A képernyőképeken az app demó sportolója látható.",
      tiers: {
        opener: {
          name: "Opener",
          price: "Ingyenes",
          description: "Naplózd az edzéseidet, és kövesd a fejlődésedet.",
          features: [
            "Napi napló és edzésnapló",
            "Sportolói profil a legjobb eredményeiddel és a versenyed dátumával",
            "Check-in emlékeztetők",
            "Relaxációs hanganyagok: progresszív izomrelaxáció és autogén tréning",
          ],
          alts: [
            "Napló képernyő a demó sportoló bejegyzéseivel a csúcssorozatok előtt és után",
            "Edzésnapló: mi ment jól, és min dolgozik a következő edzésen",
          ],
        },
        second: {
          name: "Second",
          price: `${P.secondMonthly} / hó · ${P.secondYearly} / év`,
          description: "A teljes mentális teljesítmény eszköztár.",
          features: [
            "Minden, ami az Openerben",
            "Guggolás, fekvenyomás és felhúzás vizualizáció",
            "Erőforrás-aktiválás és megerősítő mondatok",
            "Mentális teljesítmény szkriptek",
            "Hangalapú gyakorlatok",
            "Pszichológiai tesztek kiértékelése",
          ],
          alts: [
            "Eszközök képernyő a hanganyag-könyvtárral, szintek szerint csoportosítva",
            "Guggolás vizualizáció lejátszás közben, a szkripttel a képernyőn",
          ],
        },
        pr: {
          name: "PR",
          price: `${P.prMonthly} / hó · ${P.pr6mo} / 6 hónap · ${P.prYearly} / év`,
          description: "Minden eszköz, a teljes kurzus és az AI coachod.",
          features: [
            "Minden, ami a Secondban",
            "Gátmunka, hibajavítás és versenynapi vizualizáció",
            "16 hetes mentális teljesítmény kurzus",
            "AI coaching chat",
            "Személyre szabott kurzusterv",
          ],
          alts: [
            "Kurzus képernyő a 16 hetes program 3. hetével",
            "Az AI coach válaszol egy kérdésre az opener súlyokról",
          ],
        },
      },
      alsoTitle: "Ezek is benne vannak",
      also: [
        { title: "Versenynap mód", text: "Versenynapi nézet a kísérleteidhez és a bemelegítéshez." },
        { title: "Verseny utáni reflexió", text: "Öt kérdés a versenyed után, megosztva az edződdel." },
        { title: "Push emlékeztetők", text: "Értesítések a check-inekről és az edződ üzeneteiről." },
        { title: "EN · DE · HU", text: "Az app angolul, németül és magyarul." },
      ],
      coachTitle: "Csapatot edzel?",
      coachText:
        "Az edzői felület elsőként mutatja, kinek van szüksége figyelemre. Olvasd a naplóbejegyzéseket és a check-ineket, javasolj eszközt a könyvtárból, és tarts havi check-ineket.",
      coachAlt: "Asztali edzői felület a sportolók számával, meghívókóddal és a figyelmet igénylő sportolókkal",
      coachDemo: "Edzői demó megnyitása",
      athleteDemo: "Sportolói demó megnyitása",
      startFree: "Kezdd ingyen",
      compareTiers: "Szintek összehasonlítása",
    },
    heroTagline: "PowerFlow • Mentális felkészítés erőemelőknek",
    heroTitle: "PowerFlow Jelentkezés",
    heroSubtitle:
      "Hozd ki a maximumot egy struktúrált, tudományos alapú mentáltréninggel, kifejezetten erőemelőknek.",
    intro:
      "Versenyző és elkötelezett erőemelőknek, akik 1:1-ben dolgoznának mentális felkészülésen, verseny-mindseten és hosszú távú fejlődésen a PowerFlow módszerrel.",
    cta: "Jelentkezés indítása",
    progressLabel: (current: number, total: number) =>
      `${current}. lépés / ${total}`,
    steps: [
      "1. Nyelv és alapadatok",
      "2. Erőemelő profil",
      "3. Mentális helyzet & önértékelés",
      "4. Célok & elköteleződés",
    ],
    labels: {
      languagePrompt: "Űrlap nyelve",
      languageHelper: "Válassz egy nyelvet a folytatáshoz.",
      fullName: "Teljes név",
      email: "E-mail cím",
      instagram: "Instagram",
      yearsPowerlifting: "Mióta erőemelsz?",
      bestLifts: "Legjobb eredmények (Gugg/Fekv/Húz – verseny vagy edzőterem)",
      weightClass: "Súlycsoport",
      upcomingComps: "Következő verseny (dátum)",
      mainBarrier: "Mi fogja vissza most leginkább a teljesítményedet?",
      confidenceBreak: "Milyen helyzetekben törik meg az önbizalmad?",
      overthinking: "Mikor kezdesz túlgondolni vagy fókuszt veszíteni?",
      previousWork:
        "Dolgoztál már mentáltrénerrel vagy sportpszichológussal? Mi segített, mi nem?",
      selfScaleHint: "1 = nagyon alacsony, 10 = nagyon magas",
      confidenceReg: "Önbizalom-szabályozás",
      focusFatigue: "Fókusz fáradtan",
      handlingPressure: "Nyomáskezelés",
      competitionAnxiety: "Versenyszorongás",
      emotionalRecovery: "Érzelmi regeneráció rossz edzés vagy verseny után",
      mentalGoals:
        "Mely három mentális célt szeretnéd elérni a következő 3 hónapban?",
      expectations:
        "Mit vársz a coaching folyamattól és tőlünk csapatként?",
      previousTools:
        "Milyen mentális eszközöket használtál eddig? Hogyan működtek?",
      anythingElse: "Van még valami fontos?",
      consentCase:
        "Hozzájárulsz az eseted név nélküli felhasználásához oktatási célra (pl. szupervízió)?",
      yes: "Igen",
      no: "Nem",
      submit: "Jelentkezés elküldése",
      next: "Tovább",
      back: "Vissza",
    },
    disclaimer:
      "Az űrlap beküldésével 1:1 mentáltréningre jelentkezel David Siposhoz (PowerFlow). A felvétel nem garantált.",
    submitFailed:
      "Valami hiba történt a jelentkezés elküldésekor — semmi nem került elküldésre. Ellenőrizd a kapcsolatot, és nyomd meg újra a gombot.",
  },
};

function formatCountdown(dateStr: string): string {
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return "";
  const now = new Date();
  const msDiff = target.getTime() - now.getTime();
  const days = Math.round(msDiff / (1000 * 60 * 60 * 24));

  if (days < 0) return "Competition date has passed.";
  if (days === 0) return "Competition is today.";

  const weeks = Math.floor(days / 7);
  const remDays = days % 7;
  if (weeks === 0) return `${days} day${days === 1 ? "" : "s"} out`;
  if (remDays === 0) return `${weeks} week${weeks === 1 ? "" : "s"} out`;
  return `${weeks} week${weeks === 1 ? "" : "s"} + ${remDays} day${remDays === 1 ? "" : "s"} out`;
}

const HERO_IMAGES = [
  "andris.jpg", "dani.jpeg", "denise.jpg", "erik.jpg",
  "jacqueline.jpg", "jonah.jpg", "kincso.jpg", "kjell.png",
  "kjell2.jpg", "leah.jpg", "maca.jpg", "rumeysa.jpg",
];

export default function PowerFlowApplicationPage() {
  const [bgIndex, setBgIndex] = React.useState(0);
  const [lang, setLang] = React.useState<Lang>("en");
  const [step, setStep] = React.useState(0);
  const [nextCompDate, setNextCompDate] = React.useState<string>("");
  const [submitted, setSubmitted] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const id = setInterval(() => {
      setBgIndex((i) => (i + 1) % HERO_IMAGES.length);
    }, 10000);
    return () => clearInterval(id);
  }, []);
  const formRef = React.useRef<HTMLFormElement>(null);
  const t = copy[lang];

  const totalSteps = t.steps.length;
  const progress = Math.round(((step + 1) / totalSteps) * 100);

  const goNext = () => setStep((s) => Math.min(s + 1, totalSteps - 1));
  const goBack = () => setStep((s) => Math.max(s - 1, 0));

  // Scroll the form section to the top of the viewport whenever the step
  // changes. Without this, mobile users see the new step rendered "wherever
  // their finger was" — typically deep inside the section, making it look
  // like the form jumped to the last question they filled.
  //
  // We do this in an effect (not inside goNext/goBack) so the scroll runs
  // AFTER React has committed the new step's DOM. Skip the very first render
  // (step === 0) so loading the page doesn't auto-scroll to the form.
  const isFirstStepEffect = React.useRef(true);
  React.useEffect(() => {
    if (isFirstStepEffect.current) {
      isFirstStepEffect.current = false;
      return;
    }
    if (typeof window === "undefined") return;
    const el = document.getElementById("application-form");
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  const handleFinalSubmit = async () => {
    if (step !== totalSteps - 1) return;
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    const payload = {
      ...Object.fromEntries(formData.entries()),
      submittedAt: new Date().toISOString(),
    };

    setSubmitError(null);
    setSubmitting(true);
    try {
      // Posts to our own route, not straight to Make. This file is a client
      // component, so a webhook URL written here ships in the JS bundle to
      // every visitor — anyone could read it and post into the scenario.
      // /api/apply keeps the URL server-side and adds rate limiting and
      // field validation.
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      // This used to show the thank-you screen whatever happened — a failed
      // POST looked exactly like a successful one, so an application could be
      // lost with the applicant believing it had been sent.
      if (!res.ok) {
        console.error("[apply] webhook rejected submission", res.status);
        setSubmitError(t.submitFailed);
        return;
      }
    } catch (err) {
      console.error("[apply] failed to reach webhook", err);
      setSubmitError(t.submitFailed);
      return;
    } finally {
      setSubmitting(false);
    }

    setSubmitted(true);
  };

  const steps = [
    {
      title: t.steps[0],
      content: (
        <FormCard title={t.steps[0]}>
          <div className="grid gap-6 md:grid-cols-2">
            <TextField id="fullName" label={t.labels.fullName} required />
            <TextField id="email" label={t.labels.email} type="email" required />
            <TextField id="instagram" label={t.labels.instagram} />
          </div>

          <div className="mt-6">
            <FieldLabel
              label={t.labels.languagePrompt}
              description={t.labels.languageHelper}
              required
            />
            <div className="mt-3 flex flex-wrap gap-4">
              <RadioPill
                name="language"
                value="en"
                label="English"
                icon={<span aria-hidden>🇬🇧</span>}
                checked={lang === "en"}
                onChange={() => setLang("en")}
              />
              <RadioPill
                name="language"
                value="de"
                label="Deutsch"
                icon={<span aria-hidden>🇩🇪</span>}
                checked={lang === "de"}
                onChange={() => setLang("de")}
              />
              <RadioPill
                name="language"
                value="hu"
                label="Magyar"
                icon={<span aria-hidden>🇭🇺</span>}
                checked={lang === "hu"}
                onChange={() => setLang("hu")}
              />
            </div>
          </div>
        </FormCard>
      ),
    },
    {
      title: t.steps[1],
      content: (
        <FormCard title={t.steps[1]}>
          <div className="grid gap-6 md:grid-cols-2">
            <TextField
              id="yearsPowerlifting"
              label={t.labels.yearsPowerlifting}
              required
              hint="Years"
            />
            <TextField
              id="bestLifts"
              label={t.labels.bestLifts}
              required
              hint="In competition — Squat / Bench / Deadlift"
            />
            <TextField
              id="weightClass"
              label={t.labels.weightClass}
              hint="e.g., -83 kg"
            />
            <TextField
              id="federation"
              label="Federation"
              hint="e.g., IPF, USAPL, GPC"
            />
            <div className="space-y-2">
              <TextField
                id="upcomingComps"
                label={t.labels.upcomingComps}
                type="date"
                onChange={(e) => setNextCompDate(e.target.value)}
                value={nextCompDate}
                hint="Date of next competition"
                showPickerButton
              />
              {nextCompDate && (
                <p className="pl-1 text-sm font-saira text-purple-300">
                  {formatCountdown(nextCompDate)}
                </p>
              )}
            </div>
          </div>
        </FormCard>
      ),
    },
    {
      title: t.steps[2],
      content: (
        <>
          <FormCard title={t.steps[2]}>
            <TextareaField
              id="mainBarrier"
              label={t.labels.mainBarrier}
              required
            />
            <TextareaField
              id="confidenceBreak"
              label={t.labels.confidenceBreak}
              required
            />
            <TextareaField
              id="overthinking"
              label={t.labels.overthinking}
              required
            />
            <TextareaField
              id="previousWork"
              label={t.labels.previousWork}
              required
            />
          </FormCard>

          <FormCard title="Self-assessment">
            <p className="font-saira text-xs text-zinc-400">
              {t.labels.selfScaleHint}
            </p>
            <div className="mt-5 space-y-5">
              <ScaleRow name="confidenceReg" label={t.labels.confidenceReg} />
              <ScaleRow name="focusFatigue" label={t.labels.focusFatigue} />
              <ScaleRow
                name="handlingPressure"
                label={t.labels.handlingPressure}
              />
              <ScaleRow
                name="competitionAnxiety"
                label={t.labels.competitionAnxiety}
              />
              <ScaleRow
                name="emotionalRecovery"
                label={t.labels.emotionalRecovery}
              />
            </div>
          </FormCard>
        </>
      ),
    },
    {
      title: t.steps[3],
      content: (
        <FormCard title={t.steps[3]}>
          <TextareaField
            id="mentalGoals"
            label={t.labels.mentalGoals}
            required
          />
          <TextareaField
            id="expectations"
            label={t.labels.expectations}
            required
          />
          <TextareaField
            id="previousTools"
            label={t.labels.previousTools}
            required
          />
          <TextareaField
            id="anythingElse"
            label={t.labels.anythingElse}
          />

          <div className="space-y-6 pt-4">
            <CheckboxGroup
              name="consentCase"
              label={t.labels.consentCase}
              required
              options={[
                { value: "yes", label: t.labels.yes },
                { value: "no", label: t.labels.no },
              ]}
            />
          </div>

          <p className="mt-6 text-center font-saira text-[11px] text-zinc-300">
            {t.disclaimer}
          </p>
        </FormCard>
      ),
    },
  ];

  return (
    <div className="min-h-screen text-white">

      {/* Fixed athlete photo slideshow — full page background */}
      <div className="fixed inset-0 -z-10" aria-hidden>
        {HERO_IMAGES.map((img, i) => (
          <div
            key={img}
            className="absolute inset-0 transition-opacity duration-1000"
            style={{ opacity: i === bgIndex ? 1 : 0 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/${img}`} alt="" className="h-full w-full object-cover object-center" />
          </div>
        ))}
        {/* Dark overlay so all content stays readable */}
        <div className="absolute inset-0 bg-black/70" />
      </div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/5">
        <div className="mx-auto flex max-w-5xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:px-8 relative z-10">
          <div className="flex items-center justify-center">
            <Image
              src="/fm_powerflow_logo_verziok_02_negatív.png"
              alt="PowerFlow logo"
              width={240}
              height={240}
              className="h-24 w-24 drop-shadow-[0_10px_40px_rgba(124,58,237,0.35)] sm:h-40 sm:w-40"
              priority
            />
          </div>
          <div className="mt-8 w-full max-w-3xl overflow-hidden rounded-3xl border border-purple-500/25 bg-gradient-to-br from-purple-600/20 via-fuchsia-500/15 to-transparent px-6 py-8 shadow-[0_30px_120px_rgba(126,34,206,0.25)] sm:px-10 sm:py-10">
            <div className="pointer-events-none absolute left-1/2 top-12 h-40 w-40 -translate-x-1/2 rounded-full bg-purple-500/25 blur-3xl" />
            <div className="pointer-events-none absolute right-10 bottom-8 h-36 w-36 rounded-full bg-fuchsia-400/20 blur-3xl" />
            <p className="font-saira text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] sm:tracking-[0.28em] text-purple-200/90">
              {t.heroTagline}
            </p>
            {/* Tighter tracking + smaller size on mobile so the title never
                overflows the gradient card on narrow phones. break-words
                prevents long compound German words from breaking the layout. */}
            <h1 className="mt-4 font-saira text-3xl font-extrabold uppercase tracking-[0.08em] sm:text-5xl sm:tracking-[0.16em] break-words">
              {t.heroTitle}
            </h1>
            <p className="mt-5 max-w-2xl font-saira text-sm text-zinc-100 sm:text-base">
              {t.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href="#application-form"
                className="inline-flex items-center justify-center rounded-full bg-purple-500 px-8 py-3 font-saira text-xs font-semibold uppercase tracking-[0.22em] text-white transition hover:bg-purple-400"
              >
                {t.cta}
              </a>
              <a
                href="#app"
                className="inline-flex items-center justify-center rounded-full border border-purple-400/60 px-8 py-3 font-saira text-xs font-semibold uppercase tracking-[0.22em] text-purple-100 transition hover:border-purple-300"
              >
                {t.app.navLink} ↓
              </a>
            </div>
          </div>
        </div>
      </section>

      <AppSection t={t.app} lang={lang} setLang={setLang} />

      {/* Intro strip */}
      <section className="border-b border-white/5 bg-surface-base">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="font-saira text-sm text-zinc-300 sm:text-base">{t.intro}</p>
        </div>
      </section>

      {/* Form */}
      <section
        id="application-form"
        // scroll-mt offsets the fixed NavBar (≈56px) when scrollIntoView
        // aligns the section to the viewport top, so the heading isn't hidden.
        className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 scroll-mt-20"
      >
        {submitted ? (
          <div className="space-y-6 rounded-3xl border border-purple-500/25 bg-gradient-to-br from-purple-600/20 via-fuchsia-500/10 to-transparent p-8 text-center shadow-[0_30px_120px_rgba(126,34,206,0.25)]">
            <div className="flex justify-center">
              <Image
                src="/fm_powerflow_logo_verziok_01_negatív.png"
                alt="PowerFlow crest logo"
                width={200}
                height={200}
                className="h-20 w-20 sm:h-24 sm:w-24"
              />
            </div>
            <h2 className="font-saira text-2xl font-bold uppercase tracking-[0.16em] text-white">
              Application received
            </h2>
            <p className="font-saira text-sm text-zinc-200 sm:text-base">
              A member of the PowerFlow team will contact you to schedule a free
              15–20 minute intro call to get to know you better and see if we’re a good fit.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setStep(0);
                setNextCompDate("");
              }}
              className="rounded-full border border-purple-500/60 px-8 py-3 font-saira text-xs font-semibold uppercase tracking-[0.22em] text-purple-100 transition hover:border-purple-400"
            >
              Back to form
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6 space-y-2">
              <p className="font-saira text-xs uppercase tracking-[0.18em] text-purple-200">
                {t.progressLabel(step + 1, totalSteps)}
              </p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-2 bg-gradient-to-r from-purple-500 to-fuchsia-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="font-saira text-sm text-zinc-300">{t.steps[step]}</p>
            </div>

            <form
              ref={formRef}
              className="space-y-8"
              onSubmit={(e) => e.preventDefault()}
              noValidate
            >
              <div className="flex justify-center">
                <Image
                  src="/fm_powerflow_logo_verziok_01_negatív.png"
                  alt="PowerFlow crest logo"
                  width={200}
                  height={200}
                  className="h-20 w-20 sm:h-24 sm:w-24"
                />
              </div>

              {steps.map((item, idx) => (
                <div
                  key={item.title}
                  style={{ display: idx === step ? "block" : "none" }}
                >
                  {item.content}
                </div>
              ))}

              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={goBack}
                  disabled={step === 0}
                  className="rounded-full border border-purple-500/50 px-6 py-2 font-saira text-xs font-semibold uppercase tracking-[0.18em] text-purple-200 transition hover:border-purple-400 disabled:cursor-not-allowed disabled:border-zinc-800 disabled:text-zinc-400"
                >
                  {t.labels.back}
                </button>
                {step < totalSteps - 1 ? (
                  <button
                    type="button"
                    onClick={goNext}
                    className="rounded-full bg-purple-500 px-8 py-3 font-saira text-xs font-semibold uppercase tracking-[0.22em] text-white transition hover:bg-purple-400"
                  >
                    {t.labels.next}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinalSubmit}
                    disabled={submitting}
                    className="rounded-full bg-purple-500 px-8 py-3 font-saira text-xs font-semibold uppercase tracking-[0.22em] text-white transition hover:bg-purple-400 disabled:opacity-60"
                  >
                    {t.labels.submit}
                  </button>
                )}
              </div>

              {/* A failed send used to be indistinguishable from a successful
                  one, so an application could vanish while the applicant was
                  shown the thank-you screen. */}
              {submitError && (
                <p
                  role="alert"
                  className="mt-4 rounded-2xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 font-saira text-sm text-rose-100"
                >
                  {submitError}
                </p>
              )}
            </form>
          </>
        )}
      </section>
    </div>
  );
}

/* --- App section --- */

// Crop boxes in source pixels. The files in public/app-shots/ are full
// captures that still carry the iOS status bar, the demo control bar and the
// Next dev badge; Shot shows only the app screen inside them.
// ponytail: CSS crop of full PNGs; replace the files with pre-cropped ones
// (same names) and set crop to the full image when someone has a browser to
// recapture them.
type ShotSpec = { src: string; w: number; h: number; crop: [number, number, number, number] };
const PHONE_CROP: [number, number, number, number] = [0, 81, 1290, 2289];
const SHOTS: Record<TierKey, [ShotSpec, ShotSpec]> & { coach: ShotSpec } = {
  opener: [
    { src: "/app-shots/journal.png", w: 1290, h: 2775, crop: PHONE_CROP },
    { src: "/app-shots/training-log.png", w: 1290, h: 2775, crop: PHONE_CROP },
  ],
  second: [
    // This capture is clipped on the left; a negative x restores the app's
    // ~50px side margin on the dark container background.
    // ponytail: padded, not recaptured — swap in a fresh capture of
    // /demo/athlete#step-18 and use PHONE_CROP once a browser is available.
    { src: "/app-shots/tools.png", w: 1194, h: 2832, crop: [-52, 88, 1246, 2211] },
    { src: "/app-shots/now-playing.png", w: 1290, h: 2775, crop: PHONE_CROP },
  ],
  pr: [
    { src: "/app-shots/course.png", w: 1290, h: 2775, crop: PHONE_CROP },
    { src: "/app-shots/coach-ai.png", w: 1290, h: 2775, crop: PHONE_CROP },
  ],
  coach: { src: "/app-shots/coach-dashboard.png", w: 4320, h: 2700, crop: [725, 550, 2880, 1760] },
};

function Shot({ spec, alt, sizes, className = "" }: { spec: ShotSpec; alt: string; sizes: string; className?: string }) {
  const [x, y, cw, ch] = spec.crop;
  return (
    <div className={`relative overflow-hidden bg-[#0a0a0a] ${className}`} style={{ aspectRatio: `${cw} / ${ch}` }}>
      <Image
        src={spec.src}
        alt={alt}
        width={spec.w}
        height={spec.h}
        sizes={sizes}
        className="absolute max-w-none"
        style={{
          width: `${(spec.w / cw) * 100}%`,
          height: "auto",
          left: `${(-x / cw) * 100}%`,
          top: `${(-y / ch) * 100}%`,
        }}
      />
    </div>
  );
}

const LANG_LABELS: Record<Lang, string> = { en: "EN", de: "DE", hu: "HU" };

function AppSection({ t, lang, setLang }: { t: AppCopy; lang: Lang; setLang: (l: Lang) => void }) {
  const tierKeys: TierKey[] = ["opener", "second", "pr"];
  return (
    <section id="app" className="scroll-mt-20 border-b border-white/5 bg-surface-base">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex justify-center gap-2" role="group" aria-label="Language">
          {(Object.keys(LANG_LABELS) as Lang[]).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              aria-pressed={lang === l}
              className={`rounded-full border px-3 py-1 font-saira text-[11px] font-semibold tracking-[0.18em] transition ${
                lang === l
                  ? "border-purple-400 bg-purple-500/20 text-white"
                  : "border-zinc-700/80 text-zinc-300 hover:border-purple-400"
              }`}
            >
              {LANG_LABELS[l]}
            </button>
          ))}
        </div>

        <div className="mt-8 text-center">
          <p className="font-saira text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-200/90 sm:text-xs sm:tracking-[0.28em]">
            {t.eyebrow}
          </p>
          <h2 className="mt-4 font-saira text-3xl font-extrabold uppercase tracking-[0.06em] sm:text-5xl sm:tracking-[0.12em] break-words">
            {t.title}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl font-saira text-base text-zinc-100 sm:text-lg">{t.lead}</p>
          <p className="mx-auto mt-3 max-w-2xl font-saira text-sm text-zinc-400">{t.note}</p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {tierKeys.map((key) => {
            const tier = t.tiers[key];
            return (
              <article
                key={key}
                className={`flex flex-col rounded-2xl border bg-surface-section p-5 shadow-[0_18px_50px_rgba(0,0,0,0.55)] sm:p-6 ${
                  key === "pr" ? "border-purple-400/50" : "border-white/5"
                }`}
              >
                <h3 className="font-saira text-xl font-extrabold uppercase tracking-[0.16em] text-white">{tier.name}</h3>
                <p className="mt-1 font-saira text-sm font-semibold text-purple-200">{tier.price}</p>
                <p className="mt-3 font-saira text-sm text-zinc-300">{tier.description}</p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {SHOTS[key].map((spec, i) => (
                    <Shot
                      key={spec.src}
                      spec={spec}
                      alt={tier.alts[i]}
                      sizes="(min-width: 1024px) 180px, (min-width: 640px) 300px, 45vw"
                      className="rounded-2xl border border-white/10"
                    />
                  ))}
                </div>
                <ul className="mt-5 space-y-2">
                  {tier.features.map((f) => (
                    <li key={f} className="flex gap-2 font-saira text-sm text-zinc-200">
                      <span aria-hidden className="text-purple-300">✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <h3 className="mt-14 text-center font-saira text-xs font-semibold uppercase tracking-[0.18em] text-purple-300 sm:tracking-[0.28em]">
          {t.alsoTitle}
        </h3>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.also.map((a) => (
            <div key={a.title} className="rounded-2xl border border-white/5 bg-surface-section p-4">
              <p className="font-saira text-sm font-semibold text-white">{a.title}</p>
              <p className="mt-1 font-saira text-sm text-zinc-400">{a.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 grid items-center gap-8 lg:grid-cols-[1fr_2fr]">
          <div>
            <h3 className="font-saira text-2xl font-extrabold uppercase tracking-[0.08em]">{t.coachTitle}</h3>
            <p className="mt-3 font-saira text-sm text-zinc-300 sm:text-base">{t.coachText}</p>
            <div className="mt-5 flex flex-col gap-2 font-saira text-sm">
              <Link href="/demo/coach" className="text-purple-300 underline-offset-4 hover:underline">
                {t.coachDemo} →
              </Link>
              <Link href="/demo/athlete" className="text-purple-300 underline-offset-4 hover:underline">
                {t.athleteDemo} →
              </Link>
            </div>
          </div>
          <Shot
            spec={SHOTS.coach}
            alt={t.coachAlt}
            sizes="(min-width: 1024px) 1100px, 140vw"
            className="rounded-2xl border border-white/10 shadow-[0_30px_120px_rgba(126,34,206,0.25)]"
          />
        </div>

        <div className="mt-14 flex flex-col items-center gap-4">
          <Link
            href="/auth/sign-in"
            className="inline-flex items-center justify-center rounded-full bg-purple-500 px-10 py-3 font-saira text-xs font-semibold uppercase tracking-[0.22em] text-white transition hover:bg-purple-400"
          >
            {t.startFree}
          </Link>
          <Link href="/tiers" className="font-saira text-sm text-purple-200 underline-offset-4 hover:underline">
            {t.compareTiers}
          </Link>
        </div>
      </div>
    </section>
  );
}

/* --- Presentational subcomponents --- */

type FormCardProps = {
  title: string;
  children: React.ReactNode;
};

function FormCard({ title, children }: FormCardProps) {
  return (
    <section className="rounded-2xl border border-white/5 bg-surface-section p-5 shadow-[0_18px_50px_rgba(0,0,0,0.55)] sm:p-8">
      {/* tracking-[0.28em] was overflowing on narrow phones with longer
          German titles. Tighter tracking on mobile, full tracking from sm: up. */}
      <h2 className="font-saira text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] sm:tracking-[0.28em] text-purple-300">
        {title}
      </h2>
      <div className="mt-5 sm:mt-6 space-y-5">{children}</div>
    </section>
  );
}

type TextFieldProps = {
  id: string;
  label: string;
  description?: string;
  required?: boolean;
  type?: string;
  hint?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  value?: string;
  showPickerButton?: boolean;
};

function TextField({
  id,
  label,
  description,
  required,
  type = "text",
  hint,
  onChange,
  value,
  showPickerButton,
}: TextFieldProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const handleOpenPicker = () => {
    if (inputRef.current) {
      if (typeof inputRef.current.showPicker === "function") {
        inputRef.current.showPicker();
      } else {
        inputRef.current.focus();
      }
    }
  };

  return (
    <div className="space-y-2">
      <FieldLabel
        label={label}
        description={description}
        required={required}
        hint={hint}
      />
      <div className="flex items-center gap-3">
        <input
          ref={inputRef}
          id={id}
          name={id}
          type={type}
          required={required}
          onChange={onChange}
          value={value}
          // text-base on mobile (16px) prevents iOS Safari from auto-zooming
          // the page when the input gains focus. Drops to text-sm at sm: where
          // the keyboard-zoom behaviour does not apply.
          className="w-full rounded-xl border border-zinc-700/70 bg-surface-input px-3 py-2.5 font-saira text-base sm:text-sm text-zinc-50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-500/40 [color-scheme:dark]"
        />
        {type === "date" && showPickerButton && (
          <button
            type="button"
            onClick={handleOpenPicker}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/50 bg-surface-input text-purple-200 transition hover:border-purple-400 hover:text-white"
          >
            📅
          </button>
        )}
      </div>
    </div>
  );
}

type TextareaFieldProps = {
  id: string;
  label: string;
  description?: string;
  required?: boolean;
  hint?: string;
};

function TextareaField({
  id,
  label,
  description,
  required,
  hint,
}: TextareaFieldProps) {
  return (
    <div className="space-y-2">
      <FieldLabel
        label={label}
        description={description}
        required={required}
        hint={hint}
      />
      <textarea
        id={id}
        name={id}
        required={required}
        rows={4}
        // text-base on mobile prevents iOS Safari focus-zoom (see TextField)
        className="w-full rounded-xl border border-zinc-700/70 bg-surface-input px-3 py-2.5 font-saira text-base sm:text-sm text-zinc-50 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-500/40 resize-y"
      />
    </div>
  );
}

type FieldLabelProps = {
  label: string;
  description?: string;
  required?: boolean;
  hint?: string;
};

function FieldLabel({ label, description, required, hint }: FieldLabelProps) {
  return (
    <div className="flex flex-col gap-1">
      {/* flex-wrap ensures long labels (German compounds) wrap cleanly instead
          of pushing the hint icon off-screen */}
      <label className="flex flex-wrap items-center gap-x-2 gap-y-1 font-saira text-xs font-semibold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-zinc-200">
        <span className="break-words">{label}</span>
        {required && <span className="text-purple-300">*</span>}
        {hint && <Hint text={hint} />}
      </label>
      {description && (
        <p className="font-saira text-[11px] leading-snug text-zinc-300">{description}</p>
      )}
    </div>
  );
}

function Hint({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center" tabIndex={0}>
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-purple-400/60 bg-white/5 text-[10px] text-purple-200">
        i
      </span>
      {/*
       * Anchor the tooltip to the LEFT edge of the icon (not centered) so it
       * never overflows the right side of the screen on mobile. Cap width at
       * 80vw on phones so it always fits within the viewport regardless of
       * where the icon sits horizontally.
       */}
      <span className="pointer-events-none absolute left-0 top-full z-10 mt-2 hidden w-max max-w-[80vw] sm:max-w-[260px] rounded-md bg-surface-base px-3 py-2 text-[11px] leading-snug text-zinc-100 shadow-lg ring-1 ring-purple-500/50 group-hover:block group-focus-within:block">
        {text}
      </span>
    </span>
  );
}

type RadioPillProps = {
  name: string;
  value: string;
  label: string;
  checked?: boolean;
  onChange?: () => void;
  icon?: React.ReactNode;
};

function RadioPill({
  name,
  value,
  label,
  checked,
  onChange,
  icon,
}: RadioPillProps) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-700/80 bg-surface-input px-4 py-2 text-xs font-saira text-zinc-100 transition hover:border-purple-400">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="h-3 w-3 rounded-full border border-zinc-500 text-purple-500 focus:ring-purple-500"
      />
      <span className="flex items-center gap-2 tracking-[0.12em] uppercase">
        {icon}
        {label}
      </span>
    </label>
  );
}

type ScaleRowProps = {
  name: string;
  label: string;
  description?: string;
};

function ScaleRow({ name, label, description }: ScaleRowProps) {
  const scale = Array.from({ length: 10 }, (_, i) => i + 1);
  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <p className="font-saira text-xs font-semibold uppercase tracking-[0.18em] text-zinc-200">
            {label}
          </p>
          {description && (
            <p className="font-saira text-[11px] text-zinc-300">
              {description}
            </p>
          )}
        </div>
        <div className="mt-1 flex items-center gap-2 text-[10px] text-zinc-300 sm:mt-0">
          <span>1</span>
          <div className="h-px flex-1 bg-zinc-700/70" />
          <span>10</span>
        </div>
      </div>
      {/* grid-cols-10 keeps all 10 buttons on a single row that scales with
          the container — eliminates the awkward 2-row wrap on small phones. */}
      <div className="grid grid-cols-10 gap-1 sm:gap-2">
        {scale.map((value) => (
          <label
            key={value}
            className="flex cursor-pointer items-center justify-center"
          >
            <input
              type="radio"
              name={name}
              value={value}
              className="peer sr-only"
            />
            <span className="flex aspect-square w-full items-center justify-center rounded-full border border-zinc-700/80 bg-surface-input text-[11px] sm:text-xs font-saira text-zinc-100 transition hover:border-purple-400 peer-checked:scale-110 peer-checked:border-purple-400 peer-checked:bg-purple-500 peer-checked:text-white peer-checked:shadow-[0_0_25px_rgba(168,85,247,0.35)]">
              {value}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

type CheckboxGroupProps = {
  name: string;
  label: string;
  description?: string;
  required?: boolean;
  options: { value: string; label: string }[];
};

function CheckboxGroup({
  name,
  label,
  description,
  required,
  options,
}: CheckboxGroupProps) {
  return (
    <div className="space-y-3">
      <FieldLabel label={label} description={description} required={required} />
      <div className="flex flex-wrap gap-4">
        {options.map((opt) => (
          <label
            key={opt.value}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-700/80 bg-surface-input px-4 py-2 font-saira text-xs text-zinc-100 transition hover:border-purple-400"
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              required={required}
              className="h-3 w-3 border-zinc-500 text-purple-500 focus:ring-purple-500"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
