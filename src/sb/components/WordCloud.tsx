import { useEffect, useRef, useState } from "react";
import type { CloudWord } from "../wordcloud";
import type { Word } from "d3-cloud";

interface Placed extends Word { text: string; count: number }
/** d3-cloud performs collision-aware placement; resize restarts it without changing votes. */
export function WordCloud({ words }: { words: CloudWord[] }) {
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
        const engine = cloud<Placed>().size([w, h]).words(words.map((v) => ({ ...v, size: Math.max(12, (20 + Math.sqrt(v.count / max) * Math.min(64, h / 6)) * Math.pow(.8, attempt)) })))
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
  return <div ref={box} className="relative h-full min-h-0 w-full" aria-label="Woordwolk">
    {layout.fallback ? <div className="flex h-full flex-wrap content-center justify-center gap-x-5 gap-y-3 overflow-auto p-4">{words.map((v, i) => <span key={v.text} className={`sb-word-tone-${i % 4} font-bold`} style={{ fontSize: `${18 + Math.sqrt(v.count) * 8}px` }}>{v.text}</span>)}</div>
      : <svg className="h-full w-full" viewBox={`0 0 ${layout.w} ${layout.h}`} role="img" aria-label={words.map((v) => `${v.text}: ${v.count}`).join(", ")}>
        <g transform={`translate(${layout.w / 2},${layout.h / 2})`}>{layout.words.map((v, i) => <text key={v.text} x={v.x ?? 0} y={v.y ?? 0} textAnchor="middle" fontFamily="Lexend, sans-serif" fontWeight="700" fontSize={v.size} className={`sb-word-label sb-word-tone-${i % 4}`}><title>{v.count} keer gekozen</title>{v.text}</text>)}</g>
      </svg>}
  </div>;
}