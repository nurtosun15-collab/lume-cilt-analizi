import { useId } from "react";

/**
 * Lumé marka logosu — degrade "squircle" üzerinde zarif bir sparkle (parıltı) motifi.
 * AI + güzellik/renk analizi temasını temsil eder.
 */
export function LogoMark({ size = 40, className = "", glow = true }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`tile-${id}`} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e07a8a" />
          <stop offset="0.5" stopColor="#a96fb2" />
          <stop offset="1" stopColor="#c79a4b" />
        </linearGradient>
        <radialGradient id={`shine-${id}`} cx="0.32" cy="0.26" r="0.85">
          <stop stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`spark-${id}`} x1="14" y1="10" x2="34" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#fbe8ea" />
        </linearGradient>
      </defs>

      {/* Squircle tile */}
      <rect x="2" y="2" width="44" height="44" rx="14" fill={`url(#tile-${id})`} />
      <rect x="2" y="2" width="44" height="44" rx="14" fill={`url(#shine-${id})`} />
      {glow && (
        <rect x="2.6" y="2.6" width="42.8" height="42.8" rx="13.4" fill="none" stroke="#ffffff" strokeOpacity="0.35" />
      )}

      {/* Büyük sparkle (AI parıltısı) */}
      <path
        d="M24 9c1 7.6 6.4 13 14 14-7.6 1-13 6.4-14 14-1-7.6-6.4-13-14-14 7.6-1 13-6.4 14-14Z"
        fill={`url(#spark-${id})`}
      />
      {/* Küçük sparkle */}
      <path
        d="M34.5 11.5c.4 2.7 2.3 4.6 5 5-2.7.4-4.6 2.3-5 5-.4-2.7-2.3-4.6-5-5 2.7-.4 4.6-2.3 5-5Z"
        fill="#ffffff"
        fillOpacity="0.9"
      />
    </svg>
  );
}

/**
 * Mark + kelime markası (wordmark) + opsiyonel alt başlık.
 */
export default function Logo({ size = 40, withText = true, tagline = true, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <span className="relative">
        <span className="absolute inset-0 rounded-[14px] bg-blush-400/40 blur-lg animate-glow-pulse" aria-hidden="true" />
        <LogoMark size={size} className="relative drop-shadow-sm" />
      </span>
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
