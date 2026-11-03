import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-4 bg-surface-base">
      <div className="w-16 h-16 rounded-full border border-purple-500/20 bg-purple-500/10 flex items-center justify-center mb-5">
        <svg viewBox="0 0 24 24" className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3" />
        </svg>
      </div>
      <h1 className="font-saira text-xl font-bold text-white mb-2">Page not found</h1>
      <p className="font-saira text-base text-zinc-400 leading-relaxed max-w-xs mb-6">
        This page doesn&apos;t exist or has moved.
      </p>
      <Link
        href="/"
        className="rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-3 font-saira text-sm font-bold uppercase tracking-[0.2em] text-white transition"
      >
        Back home
      </Link>
    </div>
  );
}
