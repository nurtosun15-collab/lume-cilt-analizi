import { useEffect, useState } from "react";
import { LogoMark } from "./Logo.jsx";

const STEPS = [
  { label: "Yüz ve cilt tonu okunuyor…", duration: 3000 },
  { label: "Mevsimsel renk tipin belirleniyor…", duration: 4000 },
  { label: "Kişisel renk paleti oluşturuluyor…", duration: 4000 },
  { label: "Makyaj ve bakım önerileri hazırlanıyor…", duration: 4000 },
  { label: "Son dokunuşlar yapılıyor…", duration: 99999 },
];

export default function Loader() {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (stepIndex >= STEPS.length - 1) return;
    const t = setTimeout(() => setStepIndex((i) => i + 1), STEPS[stepIndex].duration);
    return () => clearTimeout(t);
  }, [stepIndex]);

  const progress = Math.min(((stepIndex + 1) / STEPS.length) * 100, 92);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-6 rounded-3xl glass px-8 py-16 shadow-glow animate-scale-in">
      <div className="relative flex h-28 w-28 items-center justify-center">
        <span
          className="absolute inset-0 rounded-full animate-spin-slow"
          style={{
            background: "conic-gradient(from 0deg,#e07a8a,#a96fb2,#c79a4b,#e07a8a)",
            WebkitMask: "radial-gradient(farthest-side, transparent 62%, #000 64%)",
            mask: "radial-gradient(farthest-side, transparent 62%, #000 64%)",
          }}
        />
        <span className="absolute inset-2 rounded-full bg-blush-300/40 blur-md animate-glow-pulse" />
        <span className="relative animate-floaty">
          <LogoMark size={56} />
        </span>
      </div>

      <div className="w-full text-center">
        <p className="font-display text-xl font-semibold text-slate-800 transition-all duration-500">
          {STEPS[stepIndex].label}
        </p>
        <p className="mt-1 text-sm text-slate-400">
          Adım {stepIndex + 1} / {STEPS.length}
        </p>
      </div>

      {/* İlerleme çubuğu */}
      <div className="w-full overflow-hidden rounded-full bg-blush-100 h-2">
        <div
          className="h-2 rounded-full bg-gradient-brand transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
