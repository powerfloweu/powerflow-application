"use client";

/**
 * /terms — public, unauthenticated. DRAFT legal text — David writes the
 * final wording.
 */

import React from "react";
import Image from "next/image";
import Link from "next/link";

import { tc, Eyebrow } from "@/lib/publicUi";

function P({ children, dark: d }: { children: React.ReactNode; dark: boolean }) {
  return <p className={`text-sm leading-relaxed mb-3 ${tc(d, "text-zinc-300", "text-gray-600")}`}>{children}</p>;
}

export default function TermsPage() {
  const [isDark, setIsDark] = React.useState(true);
  const d = isDark;

  return (
    <div className={`min-h-screen font-saira flex flex-col ${tc(d, "bg-[#0A0A0A] text-white", "bg-gray-50 text-gray-900")}`}>
      {d && (
        <div className="pointer-events-none fixed inset-0 z-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(124,58,237,0.15),transparent_65%)]" />
        </div>
      )}

      <div className="relative z-10 flex flex-col items-center px-5 pt-16 pb-16 sm:pt-20 max-w-2xl mx-auto w-full">
        <div className="w-full flex items-center justify-between mb-10">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/fm_powerflow_logo_verziok_01_negative.png"
              alt="PowerFlow" width={40} height={40} className="h-10 w-10"
              style={d ? {} : { filter: "invert(1)", opacity: 0.75 }}
            />
            <p className={`text-sm font-extrabold uppercase tracking-[0.3em] ${tc(d, "text-violet-200", "text-violet-700")}`}>
              PowerFlow
            </p>
          </Link>
          <button
            onClick={() => setIsDark((x) => !x)}
            aria-label={d ? "Switch to light mode" : "Switch to dark mode"}
            className={`text-base leading-none px-2 py-1 rounded-lg transition ${tc(d, "text-zinc-400 hover:text-zinc-100", "text-gray-400 hover:text-gray-700")}`}
          >
            {d ? "☀️" : "🌙"}
          </button>
        </div>

        <div className={`w-full rounded-2xl border p-4 mb-8 ${tc(d, "border-amber-500/30 bg-amber-500/[0.06]", "border-amber-300 bg-amber-50")}`}>
          <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${tc(d, "text-amber-300", "text-amber-700")}`}>
            Draft — not final legal text
          </p>
          <p className={`text-xs leading-relaxed ${tc(d, "text-amber-200/80", "text-amber-800")}`}>
            For App Store review and for David to turn into the final terms. Not reviewed legal copy yet.
          </p>
        </div>

        <h1 className={`text-2xl font-extrabold mb-2 ${tc(d, "text-white", "text-gray-900")}`}>Terms of Service</h1>
        <p className={`text-xs mb-8 ${tc(d, "text-zinc-500", "text-gray-400")}`}>Last updated: draft</p>

        <div className="w-full">
          <Eyebrow dark={d}>The service</Eyebrow>
          <P dark={d}>
            PowerFlow is a mental-performance app for powerlifters and their coaches: journaling, check-ins,
            psychological tests, visualization tools, and an AI coaching assistant. It is not a medical or mental
            health service, and does not replace professional care.
          </P>

          <Eyebrow dark={d}>Your account</Eyebrow>
          <P dark={d}>
            You&apos;re responsible for what you enter and for keeping your sign-in secure. Coaches are responsible
            for the guidance they give their athletes through the app.
          </P>

          <Eyebrow dark={d}>Subscriptions</Eyebrow>
          <P dark={d}>
            Paid tiers renew automatically until cancelled, billed through Stripe (or, on iOS, through Apple&apos;s
            in-app purchase system where required). You can cancel any time from Settings; cancelling stops future
            renewals but doesn&apos;t retroactively refund the current period unless required by law.
          </P>

          <Eyebrow dark={d}>Content you submit</Eyebrow>
          <P dark={d}>
            You keep ownership of your journal entries, videos and other content. You give us the limited right to
            store and display it back to you (and, where you&apos;ve linked one, your coach) to run the app.
          </P>

          <Eyebrow dark={d}>Ending the agreement</Eyebrow>
          <P dark={d}>
            You can stop using the app and delete your account at any time from Settings → Delete account. We may
            suspend or close accounts that abuse the service or other users.
          </P>

          <Eyebrow dark={d}>Contact</Eyebrow>
          <P dark={d}>
            Questions: <a href="mailto:david@power-flow.eu" className={tc(d, "text-violet-400 hover:text-violet-300", "text-violet-600 hover:text-violet-700")}>david@power-flow.eu</a>
          </P>
        </div>

        <div className="mt-10">
          <Link href="/privacy" className={`text-xs ${tc(d, "text-violet-400 hover:text-violet-300", "text-violet-600 hover:text-violet-700")}`}>
            Privacy Policy →
          </Link>
        </div>
      </div>
    </div>
  );
}
