export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 ring-1 ring-orange-500/40">
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M8 20.5C8 25.7467 12.4772 29 18 29C23.5228 29 28 25.7467 28 20.5H8Z"
            fill="#F97316"
          />
          <path
            d="M11 18.5C11 14.9101 14.134 12 18 12C21.866 12 25 14.9101 25 18.5"
            stroke="#FB923C"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M18 5.5L19.15 8.15L21.8 9.3L19.15 10.45L18 13.1L16.85 10.45L14.2 9.3L16.85 8.15L18 5.5Z"
            fill="#FDBA74"
          />
          <rect x="6" y="19.5" width="24" height="2" rx="1" fill="#FDBA74" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-base font-extrabold tracking-tight text-white">
            TWIGGY <span className="text-orange-400">GENIE</span>
          </div>
          <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">
            AI Food · MCP
          </div>
        </div>
      )}
    </div>
  );
}
