"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-4 bg-surface-base">
      <div className="w-16 h-16 rounded-full border border-purple-500/20 bg-purple-500/10 flex items-center justify-center mb-5">
        <svg viewBox="0 0 24 24" className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
          <path d="M10.3 3.9L2.5 17a1.5 1.5 0 0 0 1.3 2.2h16.4a1.5 1.5 0 0 0 1.3-2.2L13.7 3.9a1.5 1.5 0 0 0-2.6 0Z" />
        </svg>
      </div>
      <h1 className="font-saira text-xl font-bold text-white mb-2">Something went wrong</h1>
      <p className="font-saira text-base text-zinc-400 leading-relaxed max-w-xs mb-6">
        Give it another try. If it keeps happening, let us know.
      </p>
      <button
        onClick={() => reset()}
        className="rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-3 font-saira text-sm font-bold uppercase tracking-[0.2em] text-white transition"
      >
        Try again
      </button>
    </div>
  );
}
