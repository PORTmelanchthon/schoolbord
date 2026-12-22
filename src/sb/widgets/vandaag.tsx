import { useLayoutEffect, useRef } from "react";
import { useInstellen } from "../instellen";
import { Check, Pencil, Target, ListChecks, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNow } from "../hooks";
import type { WidgetProps } from "../registry";

const lines = (v: unknown) => String(v ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

export function Vandaag({ data, update }: WidgetProps) {
  const now = useNow(60000);
  const [editing, setEditing] = useInstellen(!data.lesdoel && !data.programma && !data.huiswerk);
  const klaar: number[] = Array.isArray(data.klaar) ? data.klaar : [];
  const programma = lines(data.programma);
  const huiswerk = lines(data.huiswerk);
  const datum = new Date(now).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" });
  const toggle = (i: number) => update({ klaar: klaar.includes(i) ? klaar.filter((k) => k !== i) : [...klaar, i] });
  const totaal = programma.length + huiswerk.length;
  const boxRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = boxRef.current, inner = innerRef.current;
    if (!box || !inner) return;
    const fit = () => {
      let f = 2.2;
      for (; f > 0.6; f -= 0.1) {
        inner.style.setProperty("--sb-f", f.toFixed(2));
        if (inner.scrollHeight <= box.clientHeight - 16) break;
      }
      inner.style.setProperty("--sb-f", Math.max(0.6, f).toFixed(2));
    };
    fit();
    let raf = 0;
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); });
    ro.observe(box);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [totaal, editing, data.lesdoel, data.programma, data.huiswerk]);
  const field = "w-full rounded-lg border border-input bg-background px-3 py-2 text-lg outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className={cn("sb-today flex h-full min-h-0 flex-col", !editing && "vd-lezen")}>
      <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2">
        <p className="sb-today-date min-w-0 flex-1 font-bold text-primary first-letter:uppercase">{datum}</p>
        {editing && <Button className="h-11" onClick={() => setEditing(false)}><Check />Klaar</Button>}
      </div>
      <div ref={boxRef} className="sb-selectable min-h-0 flex-1 overflow-auto p-2">
        <div ref={innerRef} className="vd-kaarten flex flex-col gap-2">
        <section className="sb-today-card rounded-2xl bg-primary p-4 text-primary-foreground">
          <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold uppercase opacity-80"><Target className="h-5 w-5" />Lesstof</h2>
          {editing ? <input aria-label="Lesstof" placeholder="Bijv. Hoofdstuk 3 · Paragraaf 2" value={data.lesdoel ?? ""} onChange={(e) => update({ lesdoel: e.target.value.replace(/[\r\n]/g, " ") })} className={cn(field, "text-foreground")} />
            : <p className="sb-today-goal font-bold">{data.lesdoel || "Nog geen lesstof"}</p>}
        </section>
        <section className="sb-today-card rounded-2xl border bg-card p-4">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase text-primary"><ListChecks className="h-5 w-5" />Lesdoelen{!editing && programma.length > 0 && <span className="ml-auto text-xs normal-case text-muted-foreground">{klaar.filter((k) => k < programma.length).length}/{programma.length} behaald</span>}</h2>
          {editing ? <textarea aria-label="Lesdoelen" rows={3} placeholder={"Eén lesdoel per regel\nIk kan…\nIk begrijp…"} value={data.programma ?? ""} onChange={(e) => update({ programma: e.target.value, klaar: [] })} className={cn(field, "field-sizing-content min-h-24 resize-none")} />
            : programma.length ? <ul className="sb-today-list space-y-1">{programma.map((line, i) => { const done = klaar.includes(i); return <li key={i}>
              <button type="button" role="checkbox" aria-checked={done} onClick={() => toggle(i)} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-muted" style={{ fontSize: "inherit" }}>
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2", done ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40")}>{done && <Check className="h-5 w-5" />}</span>
                <span className={cn("min-w-0", done && "text-muted-foreground line-through")}>{line}</span>
              </button></li>; })}</ul>
            : <Button variant="secondary" className="h-11" onClick={() => setEditing(true)}><Pencil />Lesdoelen invullen</Button>}
        </section>
        <section className="sb-today-card rounded-2xl border-2 border-accent/60 bg-accent/10 p-4">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase text-accent"><NotebookPen className="h-5 w-5" />Huiswerk</h2>
          {editing ? <textarea aria-label="Huiswerk" rows={3} placeholder="Bijv. leren blz. 12–14" value={data.huiswerk ?? ""} onChange={(e) => update({ huiswerk: e.target.value })} className={cn(field, "field-sizing-content min-h-24 resize-none")} />
            : huiswerk.length ? <ul className="sb-today-list space-y-1">{huiswerk.map((line, i) => <li key={i} className="flex gap-3"><span className="text-accent">•</span><span className="min-w-0">{line}</span></li>)}</ul>
            : <p className="text-muted-foreground">Geen huiswerk</p>}
        </section>
        </div>
      </div>
    </div>
  );
}
