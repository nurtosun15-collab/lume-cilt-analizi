import { useEffect, useState } from "react";
import { LogoMark } from "./Logo.jsx";

const STEPS = [
  { label: "Yüz ve cilt tonu okunuyor…",          duration: 3000 },
  { label: "Mevsimsel renk tipin belirleniyor…",  duration: 4000 },
  { label: "Kişisel renk paleti oluşturuluyor…",  duration: 4000 },
  { label: "Makyaj ve bakım önerileri hazırlanıyor…", duration: 4000 },
  { label: "Son dokunuşlar yapılıyor…",            duration: 99999 },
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
    <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-6 bg-white border border-slate-200 rounded-2xl px-8 py-16 shadow-sm animate-scale-in">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-blush-200" />
        <span
          className="absolute inset-0 rounded-full border-2 border-blush-500 border-t-transparent"
          style={{ animation: "spin 1.4s linear infinite" }}
        />
        <LogoMark size={42} />
      </div>

      <div className="w-full text-center">
        <p className="font-display text-xl font-semibold text-slate-800 transition-all duration-500">
          {STEPS[stepIndex].label}
        </p>
        <p className="mt-1 text-sm text-slate-400">
          Adım {stepIndex + 1} / {STEPS.length}
        </p>
      </div>

      <div className="w-full overflow-hidden rounded-full bg-slate-100 h-1.5">
        <div
          className="h-full rounded-full bg-blush-500 transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
