import { useEffect, useRef, useState } from "react";
import type { CloudWord } from "../wordcloud";
import type { Word } from "d3-cloud";
import { Button } from "@/components/ui/button";
import { normalizeWord } from "../wordcloud";

interface Placed extends Word { text: string; count: number }
/** d3-cloud performs collision-aware placement; resize restarts it without changing votes. */
export function WordCloud({ words, onSelect, onMerge, spotlight }: { words: CloudWord[]; onSelect?: (word: string) => void; onMerge?: (word: string, target: string) => void; spotlight?: string | null }) {
  const dragged = useRef<{ word: string; x: number; y: number } | null>(null);
  const interaction = (word: string) => ({
    "data-cloud-word": word,
    onPointerDown: (e: React.PointerEvent) => { dragged.current = { word, x: e.clientX, y: e.clientY }; },
    onPointerUp: (e: React.PointerEvent) => { const start = dragged.current; dragged.current = null; if (!start) return; const target = (document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest("[data-cloud-word]")?.getAttribute("data-cloud-word"); if (target && start.word !== target && Math.hypot(e.clientX-start.x, e.clientY-start.y) > 10) onMerge?.(start.word, target); else onSelect?.(word); },
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect?.(word); } },
  });
  const box = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ words: Placed[]; w: number; h: number; fallback: boolean }>({ words: [], w: 600, h: 400, fallback: false });
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    let cancelled = false, stop: (() => void) | undefined, raf = 0;
    const draw = async () => {
      stop?.();
      const w = Math.max(200, element.clientWidth - 16), h = Math.max(120, element.clientHeight - 16);
      const { default: cloud } = await import("d3-cloud");
      if (cancelled) return;
      const max = Math.max(1, ...words.map((v) => v.count));
      let attempt = 0;
      const run = () => {
        let seed = 42;
        const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        const engine = cloud<Placed>().size([w, h]).words(words.map((v) => {
          const base = 20 + Math.sqrt(v.count / max) * Math.min(64, h / 6);
          const maxByWidth = Math.max(14, (w * 0.85) / Math.max(3.5, v.text.length * 0.72));
          return { ...v, size: Math.max(12, Math.min(base, maxByWidth) * Math.pow(.8, attempt)) };
        }))
          .padding(5).rotate(() => 0).font("Lexend").fontWeight("700").fontSize((v) => v.size ?? 20).random(random)
          .on("end", (placed) => {
            if (cancelled) return;
            if (placed.length < words.length && attempt++ < 5) { run(); return; }
            setLayout({ words: placed, w, h, fallback: placed.length < words.length });
          });
        stop = () => engine.stop(); engine.start();
      };
      run();
    };
    const resize = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { void draw(); }); });
    resize.observe(element);
    void document.fonts.ready.then(draw);
    return () => { cancelled = true; resize.disconnect(); cancelAnimationFrame(raf); stop?.(); };
  }, [words]);
  const highlighted = words.find(w => normalizeWord(w.text) === spotlight);
  return <div ref={box} className="relative h-full min-h-0 w-full" aria-label="Woordwolk">
    {highlighted && <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6"><span className="break-words rounded-lg bg-card/95 p-4 text-center text-5xl font-bold text-primary shadow-lg">{highlighted.text}</span></div>}
    {layout.fallback ? <div className="flex h-full flex-wrap content-center justify-center gap-x-5 gap-y-3 overflow-auto p-4">{words.map((v, i) => <Button key={v.text} variant="ghost" {...interaction(v.text)} className={`sb-word-tone-${i % 4} h-auto whitespace-normal font-bold ${spotlight && normalizeWord(v.text) !== spotlight ? "opacity-20" : ""}`} style={{ fontSize: `${18 + Math.sqrt(v.count) * 8}px` }}>{v.text}</Button>)}</div>
      : <svg className="h-full w-full" viewBox={`0 0 ${layout.w} ${layout.h}`} role="group" aria-label={words.map((v) => `${v.text}: ${v.count}`).join(", ")}>
        <g transform={`translate(${layout.w / 2},${layout.h / 2})`}>{layout.words.map((v, i) => <text key={v.text} {...interaction(v.text)} role={onSelect ? "button" : undefined} tabIndex={onSelect ? 0 : undefined} aria-label={`${v.text}, ${v.count} keer gekozen`} x={v.x ?? 0} y={v.y ?? 0} textAnchor="middle" fontFamily="Lexend, sans-serif" fontWeight="700" fontSize={v.size} className={`sb-word-label sb-word-tone-${i % 4} ${onSelect ? "cursor-pointer" : ""} ${spotlight && normalizeWord(v.text) !== spotlight ? "opacity-20" : ""}`}><title>{v.count} keer gekozen</title>{v.text}</text>)}</g>
      </svg>}
  </div>;
}