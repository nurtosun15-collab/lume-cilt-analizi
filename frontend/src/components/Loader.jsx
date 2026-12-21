import { LogoMark } from "./Logo.jsx";

export default function Loader({ text = "Cilt tonun analiz ediliyor…" }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-6 rounded-3xl glass px-8 py-16 shadow-glow animate-scale-in">
      <div className="relative flex h-28 w-28 items-center justify-center">
        {/* dönen degrade halka (mask ile orta boşaltılır) */}
        <span
          className="absolute inset-0 rounded-full animate-spin-slow"
          style={{
            background: "conic-gradient(from 0deg,#e07a8a,#a96fb2,#c79a4b,#e07a8a)",
            WebkitMask: "radial-gradient(farthest-side, transparent 62%, #000 64%)",
            mask: "radial-gradient(farthest-side, transparent 62%, #000 64%)",
          }}
        />
        {/* nabız atan dış hâle */}
        <span className="absolute inset-2 rounded-full bg-blush-300/40 blur-md animate-glow-pulse" />
        {/* merkez logo */}
        <span className="relative animate-floaty">
          <LogoMark size={56} />
        </span>
      </div>

      <div className="text-center">
        <p className="font-display text-xl font-semibold text-slate-800">{text}</p>
        <p className="mt-1 text-sm text-slate-500">
          Yapay zekâ fotoğrafını inceliyor, birkaç saniye sürebilir.
        </p>
      </div>

      {/* ilerleme noktaları */}
      <div className="flex items-center gap-1.5">
        {[0, 150, 300].map((d) => (
          <span
            key={d}
            className="h-2 w-2 rounded-full bg-blush-400 animate-glow-pulse"
            style={{ animationDelay: `${d}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
