/* ─── TenLab SVG ikon (Erlenmeyer balonlu, ten tonu katmanlı) ─── */
export function LogoMark({ size = 40, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Pembe arka plan */}
      <rect width="100" height="100" rx="22" fill="#FAD8DC" />

      {/* Ten tonu katmanları — balon şekliyle kırpılıyor */}
      <clipPath id="flask-clip">
        <path d="M43 24 L43 46 L21 73 C18 78 21 83 27 83 L73 83 C79 83 82 78 79 73 L57 46 L57 24 Z" />
      </clipPath>
      {/* Açık ten */}
      <rect x="10" y="24" width="80" height="20" fill="#F2C9A4" clipPath="url(#flask-clip)" />
      {/* Orta ten */}
      <rect x="10" y="52" width="80" height="15" fill="#C88B60" clipPath="url(#flask-clip)" />
      {/* Koyu ten */}
      <rect x="10" y="66" width="80" height="22" fill="#844830" clipPath="url(#flask-clip)" />

      {/* Balon dış çizgisi */}
      <path
        d="M43 24 L43 46 L21 73 C18 78 21 83 27 83 L73 83 C79 83 82 78 79 73 L57 46 L57 24 Z"
        stroke="#C9405F"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Boyun */}
      <rect x="39" y="16" width="22" height="10" rx="4" fill="#C9405F" />
      {/* Boyun üst kapağı */}
      <rect x="41" y="13" width="18" height="5" rx="2.5" fill="#C9405F" />
    </svg>
  );
}

/* Hero'da kullanılan büyük ikon — temiz, animasyonsuz */
export function LogoHero({ size = 72 }) {
  return (
    <div className="relative inline-flex items-center justify-center">
      <div
        className="absolute rounded-full bg-blush-300/25 blur-3xl"
        style={{ width: size * 1.8, height: size * 1.8 }}
      />
      <LogoMark size={size} className="relative drop-shadow-sm" />
    </div>
  );
}

/* Navbar logosu — ikon + "TenLab" wordmark */
export default function Logo({ size = 36, withText = true, tagline = false, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} className="drop-shadow-sm flex-shrink-0" />
      {withText && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[1.35rem] font-bold tracking-tight">
            <span style={{ color: "#3D1B55" }}>Ten</span>
            <span style={{ color: "#C9405F" }}>Lab</span>
          </span>
          {tagline && (
            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-blush-500/80">
              Tenini Tanı · Rengini Keşfet
            </span>
          )}
        </span>
      )}
    </span>
  );
}
