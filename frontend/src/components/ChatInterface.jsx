import { useState, useRef, useEffect } from "react";
import { sendChatMessage } from "../api.js";
import { LogoMark } from "./Logo.jsx";

export default function ChatInterface({ skinAnalysis }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Merhaba! Analizin tamamlandı. Hangi rengin sana neden yakıştığını, hangi ürünü nasıl kullanacağını, bakım rutinini nasıl düzenleyeceğini — aklına takılan her şeyi sorabilirsin.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = { role: "user", content: text };
    const newHistory = [...messages.filter((m) => m.role !== "assistant" || messages.indexOf(m) > 0), userMsg];

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    const historyToSend = newHistory.map((m) => ({ role: m.role, content: m.content }));

    try {
      const data = await sendChatMessage({ conversationHistory: historyToSend, skinAnalysis });
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err) {
      const msg = err.message || "";
      const friendly = /429|rate.?limit|too.?many|yoğunluk|groq|openai|api.?key/i.test(msg)
        ? "Şu an yoğunluk var, lütfen 1 dakika sonra tekrar dene."
        : "Üzgünüm, şu an bir sorun yaşıyoruz. Lütfen tekrar dene.";
      setMessages((prev) => [...prev, { role: "assistant", content: friendly }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-3xl glass shadow-glow">
      <div className="flex items-center gap-3 border-b border-white/50 bg-white/40 px-6 py-4">
        <span className="relative">
          <span className="absolute inset-0 rounded-xl bg-blush-400/40 blur animate-glow-pulse" />
          <LogoMark size={34} className="relative" />
        </span>
        <div>
          <h3 className="font-display font-semibold text-slate-800">Cilt Danışmanın</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-glow-pulse" />
            Analizin hakkında aklına takılan her şeyi sor
          </p>
        </div>
      </div>

      {/* Mesaj listesi */}
      <div className="flex max-h-80 flex-col gap-3 overflow-y-auto px-6 py-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex animate-fade-up ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={
                "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm " +
                (msg.role === "user"
                  ? "btn-shine rounded-br-sm"
                  : "rounded-bl-sm bg-white/80 text-slate-700 ring-1 ring-blush-100")
              }
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start animate-fade-up">
            <div className="rounded-2xl rounded-bl-sm bg-white/80 px-4 py-3 ring-1 ring-blush-100">
              <div className="flex items-center gap-1">
                {[0, 150, 300].map((d) => (
                  <span
                    key={d}
                    className="h-2 w-2 rounded-full bg-blush-400 animate-bounce"
                    style={{ animationDelay: `${d}ms` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="flex gap-2 border-t border-white/50 bg-white/40 px-4 py-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Bir şey sor… (örn. Bu fondöteni neden önerdin?)"
          disabled={loading}
          className="flex-1 rounded-xl border border-blush-200/70 bg-white/70 px-3 py-2 text-sm outline-none transition focus:border-blush-400 focus:ring-4 focus:ring-blush-100/70 disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="btn-shine rounded-xl px-5 py-2 text-sm font-semibold shadow-glow transition hover:shadow-glow-lg disabled:cursor-not-allowed disabled:bg-none disabled:bg-slate-300 disabled:shadow-none"
        >
          Gönder
        </button>
      </form>
    </div>
  );
}
