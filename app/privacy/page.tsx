"use client";

/**
 * /privacy — public, unauthenticated. DRAFT legal text — David writes the
 * final wording; this describes what the app actually collects per the code
 * (see docs/APP-PRIVACY.md), so it is accurate even before legal polish.
 */

import React from "react";
import Image from "next/image";
import Link from "next/link";

import { tc, Eyebrow } from "@/lib/publicUi";

function P({ children, dark: d }: { children: React.ReactNode; dark: boolean }) {
  return <p className={`text-sm leading-relaxed mb-3 ${tc(d, "text-zinc-300", "text-gray-600")}`}>{children}</p>;
}

function Li({ children, dark: d }: { children: React.ReactNode; dark: boolean }) {
  return <li className={`text-sm leading-relaxed mb-1.5 ${tc(d, "text-zinc-300", "text-gray-600")}`}>{children}</li>;
}

export default function PrivacyPage() {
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
            This page describes what the app actually collects, for App Store review and for David to turn into the
            final policy. It is not reviewed legal copy yet.
          </p>
        </div>

        <h1 className={`text-2xl font-extrabold mb-2 ${tc(d, "text-white", "text-gray-900")}`}>Privacy Policy</h1>
        <p className={`text-xs mb-8 ${tc(d, "text-zinc-500", "text-gray-400")}`}>Last updated: draft</p>

        <div className="w-full">
          <Eyebrow dark={d}>What we collect</Eyebrow>
          <P dark={d}>
            When you sign in with Google, we receive your name, email address and profile photo. If a Sign in with
            Apple option is shown, the same applies for that provider.
          </P>
          <ul className="list-disc pl-5 mb-6">
            <Li dark={d}>Profile details you enter — bodyweight, lift numbers, meet date, mental-performance goals,
              training days, and (for coaches) athlete links.</Li>
            <Li dark={d}>Training logs — journal entries, pre/post-session reflections, weekly and monthly check-ins,
              competition reflections, mood and readiness ratings.</Li>
            <Li dark={d}>Psychological test results (e.g. ACSI, CSAI, SAT) you complete in the app.</Li>
            <Li dark={d}>Video you upload of your lifts, hosted by our video provider (Mux), for your own review and
              your coach&apos;s feedback.</Li>
            <Li dark={d}>Push notification tokens, so we can send you check-in reminders — only if you enable
              notifications.</Li>
            <Li dark={d}>Payment information for paid plans — card details are handled entirely by Stripe; we store
              only your subscription status.</Li>
            <Li dark={d}>Basic product usage — which library tools you open, so we can see what&apos;s useful.</Li>
          </ul>

          <Eyebrow dark={d}>What we don&apos;t do</Eyebrow>
          <P dark={d}>
            We don&apos;t sell your data. We don&apos;t use it for third-party advertising, and we don&apos;t track
            you across other apps or websites.
          </P>

          <Eyebrow dark={d}>Who can see it</Eyebrow>
          <P dark={d}>
            Your journal, check-ins and test results are private to you and, if you have one, your coach. Coaches
            see only the athletes linked to them.
          </P>

          <Eyebrow dark={d}>Your choices</Eyebrow>
          <P dark={d}>
            You can delete your account at any time from Settings → Delete account. This permanently removes your
            profile, journal, check-ins, test results and videos, and cancels any active subscription.
          </P>

          <Eyebrow dark={d}>Contact</Eyebrow>
          <P dark={d}>
            Questions about this policy: <a href="mailto:david@power-flow.eu" className={tc(d, "text-violet-400 hover:text-violet-300", "text-violet-600 hover:text-violet-700")}>david@power-flow.eu</a>
          </P>
        </div>

        <div className="mt-10">
          <Link href="/terms" className={`text-xs ${tc(d, "text-violet-400 hover:text-violet-300", "text-violet-600 hover:text-violet-700")}`}>
            Terms of Service →
          </Link>
        </div>
      </div>
    </div>
  );
}
