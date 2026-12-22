export function LogoMark({ size = 40, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      className={className}
      aria-hidden="true"
    >
      <rect width="512" height="512" rx="116" fill="#F5D3D9" />
      <g transform="translate(250 256) scale(1.42)">
        <path d="M46.9 -88.3A100 100 0 1 0 46.9 88.3" fill="none" stroke="#C9405F" strokeWidth="42" strokeLinecap="round" />
        <circle cx="87.5" cy="-48.5" r="21" fill="#FFF3E8" />
        <circle cx="100" cy="0" r="21" fill="#C98A62" />
        <circle cx="87.5" cy="48.5" r="21" fill="#7D4A33" />
      </g>
    </svg>
  );
}

export function LogoHero({ size = 72 }) {
  return (
    <div className="relative inline-flex items-center justify-center">
      <div className="absolute rounded-full bg-blush-300/30 blur-3xl" style={{ width: size * 1.8, height: size * 1.8 }} />
      <LogoMark size={size} className="relative drop-shadow-sm" />
    </div>
  );
}

export default function Logo({ size = 40, withText = true, tagline = true, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <LogoMark size={size} className="drop-shadow-sm" />
      {withText && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-2xl font-semibold tracking-tight text-gradient">
            Cildimi Bul
          </span>
          {tagline && (
            <span className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.22em] text-blush-500/80">
              Cildini Tanı · Rengini Keşfet
            </span>
          )}
        </span>
      )}
    </span>
  );
}
