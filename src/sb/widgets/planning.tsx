import { Fragment, useEffect, useRef, useState } from "react";
import { BookOpen, PenLine, Laptop, Users, VolumeX, Coffee, Presentation, ClipboardCheck, Video, Music, Dumbbell, Trash2, HelpCircle, Lightbulb, Calculator, Globe, Palette, Scissors, Headphones, Clock, Plus, Eraser, Play, Pause, SkipForward, RotateCcw, Pencil, Check, Minus, GripVertical, Flag, type LucideIcon } from "lucide-react";
import type { WidgetProps } from "../registry";
import { useInstellen } from "../instellen";
import { uid } from "../store";
import { uiZoom } from "../uiscale";
import { useNow } from "../hooks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { timeLabel, timeMinutes, lessonEnds, validLesson, lessonPhase, extendLesson, migrateLessonRows, activityMinutes, lessonTotal, shiftLesson, rowsFromMinutes, shortenLesson, skipPhase, extendFinished, insertActivity, removeActivity, moveActivity, stepDown5, stepUp5, type LessonRow } from "../lesson";

export const PICTOS: Record<string, { icon: LucideIcon; label: string }> = {
  boek: { icon: BookOpen, label: "Lezen" }, pen: { icon: PenLine, label: "Schrijven" },
  laptop: { icon: Laptop, label: "Laptop" }, groep: { icon: Users, label: "Samenwerken" },
  stilte: { icon: VolumeX, label: "Zelfstandig werken" }, pauze: { icon: Coffee, label: "Pauze" },
  presentatie: { icon: Presentation, label: "Instructie" }, toets: { icon: ClipboardCheck, label: "Toets" },
  video: { icon: Video, label: "Video" }, muziek: { icon: Music, label: "Muziek" },
  sport: { icon: Dumbbell, label: "Sport" }, opruimen: { icon: Flag, label: "Afsluiting" },
  vraag: { icon: HelpCircle, label: "Vragen" }, lamp: { icon: Lightbulb, label: "Idee" },
  rekenen: { icon: Calculator, label: "Rekenen" }, globe: { icon: Globe, label: "Aardrijkskunde" },
  palet: { icon: Palette, label: "Tekenen" }, schaar: { icon: Scissors, label: "Knutselen" },
  koptelefoon: { icon: Headphones, label: "Luisteren" }, klok: { icon: Clock, label: "Tijd" },
};
/** One-tap choices when adding an activity, with sensible minutes. */
const QUICK: { icon: string; minutes: number }[] = [
  { icon: "presentatie", minutes: 10 }, { icon: "stilte", minutes: 15 }, { icon: "groep", minutes: 15 },
  { icon: "laptop", minutes: 15 }, { icon: "boek", minutes: 10 }, { icon: "toets", minutes: 20 },
  { icon: "video", minutes: 10 }, { icon: "pauze", minutes: 5 }, { icon: "opruimen", minutes: 5 },
];
export type Row = LessonRow;

export function Dagplanning({ data, update }: WidgetProps) {
  const now = useNow(1000);
  const [edit, setEdit] = useInstellen();
  const [adding, setAdding] = useState(false);
  const [iconFor, setIconFor] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const [focusRow, setFocusRow] = useState<number | null>(null);
  const editRoot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!edit || focusRow == null) return;
    const el = editRoot.current?.querySelector<HTMLInputElement>(`[data-row-name="${focusRow}"]`);
    el?.focus(); el?.select(); el?.scrollIntoView({ block: "nearest" });
    setFocusRow(null);
  }, [edit, focusRow]);
  const raw: Row[] = Array.isArray(data.rows) ? data.rows : [];
  const rows = data.timingVersion === 2 ? raw : migrateLessonRows(raw, 45);
  const startTime: string = data.startTime ?? (data.timingVersion !== 2 ? raw[0]?.time : undefined) ?? "08:30";
  const elapsed = data.startedAt ? ((data.pausedAt ?? now) - data.startedAt - (data.pausedMs ?? 0)) / 60000 : 0;
  const phase = lessonPhase(rows, startTime, elapsed);
  const valid = validLesson(rows, startTime);
  const active = rows[phase.index];
  const running = !!data.startedAt;
  const [confirmReset, setConfirmReset] = useState(false);
  /** Eerste activiteit die nog verplaatst mag worden: tijdens de les alleen wat nog moet komen. */
  const firstMovable = running ? (phase.index < 0 ? rows.length : phase.index + 1) : 0;
  const rowAt = (x: number, y: number) => {
    const el = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>("[data-row-index]");
    return el ? Number(el.dataset["rowIndex"]) : null;
  };
  const Icon = PICTOS[active?.icon ?? ""]?.icon ?? Check;
  const mins = activityMinutes(rows, startTime);
  const total = lessonTotal(rows, startTime);
  const endTime = timeLabel(timeMinutes(startTime) + total);
  const save = (next: Row[], start = startTime) => update({ rows: next, startTime: start, timingVersion: 2 });
  const rebuild = (items: { id?: string; icon: string; text: string; minutes: number }[]) => save(rowsFromMinutes(startTime, items));
  const items = rows.map((r, i) => ({ id: r.id, icon: r.icon, text: r.text, minutes: mins[i] ?? 5 }));
  const setMins = (idx: number, m: number) => rebuild(items.map((it, i) => i === idx ? { ...it, minutes: Math.max(5, Math.min(120, m)) } : it));
  const setStart = (next: string) => save(shiftLesson(rows, startTime, next), next);
  const startH = Math.floor(timeMinutes(startTime) / 60);
  const start = () => {
    const at = new Date();
    const actual = timeLabel(at.getHours() * 60 + at.getMinutes());
    update({ rows: shiftLesson(rows, startTime, actual), startTime: actual, timingVersion: 2, startedAt: at.getTime(), pausedAt: null, pausedMs: 0 });
    setEdit(false);
  };
  const startScheduled = () => {
    const at = new Date(); const [h, m] = startTime.split(":").map(Number);
    at.setHours(h ?? 0, m ?? 0, 0, 0);
    if (at.getTime() > Date.now() + 12 * 3600000) at.setDate(at.getDate() - 1);
    if (at.getTime() < Date.now() - 12 * 3600000) at.setDate(at.getDate() + 1);
    update({ rows, startTime, timingVersion: 2, startedAt: at.getTime(), pausedAt: null, pausedMs: 0 }); setEdit(false);
  };
  const pause = () => {
    if (data.pausedAt) {
      const delay = now - data.pausedAt;
      save(rows.map((row, i) => i >= phase.index ? { ...row, time: timeLabel(timeMinutes(row.time) + delay / 60000) } : row));
      update({ pausedAt: null });
    } else update({ pausedAt: now });
  };
  return <div className="sb-lesson flex h-full flex-col overflow-hidden">
    <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2">
      <BookOpen className="h-5 w-5 shrink-0 text-primary" />
      <input aria-label="Lesdoel" value={data.doel ?? ""} onChange={(e) => update({ doel: e.target.value })} placeholder="Wat leren we vandaag?" className="sb-selectable min-w-0 flex-1 bg-transparent text-base font-semibold outline-none" />
      {edit ? <Button className="h-11" onClick={() => { setEdit(false); setAdding(false); }}><Check />Klaar</Button>
        : <Button variant="secondary" className="h-11" onClick={() => setEdit(true)}><Pencil />{running ? "Aanpassen" : "Plannen"}</Button>}
    </div>
    {edit ? <div ref={editRoot} className="min-h-0 flex-1 space-y-4 overflow-auto p-4 pb-8">
      {!running && <section className="space-y-2">
        <p className="text-sm font-semibold">Les begint om</p>
        <div className="flex items-center justify-center gap-3">
          <Button variant="secondary" size="icon" aria-label="1 minuut eerder" onClick={() => setStart(timeLabel(timeMinutes(startTime) - 1))}><Minus /></Button>
          <span className="text-4xl font-bold tabular-nums" aria-label="Begintijd">{startTime}</span>
          <Button variant="secondary" size="icon" aria-label="1 minuut later" onClick={() => setStart(timeLabel(timeMinutes(startTime) + 1))}><Plus /></Button>
        </div>
        <div className="flex items-center justify-center gap-1">
          <Button variant="ghost" size="sm" aria-label="Uur eerder" onClick={() => setStart(timeLabel(timeMinutes(startTime) - 60))}>−1 uur</Button>
          {[0, 15, 30, 45].map((q) => { const t = timeLabel(startH * 60 + q); return <Button key={q} size="sm" variant={t === startTime ? "default" : "outline"} onClick={() => setStart(t)}>{t}</Button>; })}
          <Button variant="ghost" size="sm" aria-label="Uur later" onClick={() => setStart(timeLabel(timeMinutes(startTime) + 60))}>+1 uur</Button>
        </div>
      </section>}
      <section className="space-y-2">
        <p className="text-sm font-semibold">{running ? "Huidige en komende activiteiten" : "Activiteiten"}</p>
        {rows.map((row, i) => { const Picto = PICTOS[row.icon]?.icon ?? Clock; const past = running && (phase.index < 0 ? i < rows.length - 1 : i < phase.index); const current = running && i === (phase.index < 0 ? rows.length - 1 : phase.index); const movable = i >= firstMovable && rows.length - firstMovable > 1; return <Fragment key={row.id}><div data-row-index={i} className={cn("flex flex-wrap items-center gap-2 rounded-lg border bg-background p-2 transition", past && "opacity-50", current && "border-primary", drag?.from === i && "opacity-40", drag && drag.over === i && drag.from !== i && (drag.from < i ? "shadow-[0_3px_0_0_var(--primary)]" : "shadow-[0_-3px_0_0_var(--primary)]"))}>
          {movable ? <button type="button" aria-label={`Activiteit ${i + 1} verslepen`} title="Slepen om te verplaatsen" className="-ml-1 flex h-11 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground hover:bg-muted active:cursor-grabbing"
            onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setIconFor(null); setDrag({ from: i, over: i }); }}
            onPointerMove={(e) => { if (!drag) return; const box = editRoot.current?.getBoundingClientRect(); if (box && editRoot.current) { const edge = 40 * uiZoom(); if (e.clientY < box.top + edge) editRoot.current.scrollTop -= 12; else if (e.clientY > box.bottom - edge) editRoot.current.scrollTop += 12; } const o = rowAt(e.clientX, e.clientY); if (o != null && o >= firstMovable && o !== drag.over) setDrag({ ...drag, over: o }); }}
            onPointerUp={() => { if (drag && drag.over !== drag.from) save(moveActivity(rows, startTime, drag.from, drag.over)); setDrag(null); }}
            onPointerCancel={() => setDrag(null)}
            onKeyDown={(e) => { const t = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : null; if (t != null && t >= firstMovable && t < rows.length) { e.preventDefault(); save(moveActivity(rows, startTime, i, t)); } }}><GripVertical className="h-5 w-5" /></button>
            : <span className="-ml-1 w-7 shrink-0" />}
          {past ? <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted text-primary"><Check className="h-5 w-5" /></span>
            : <button type="button" aria-label={`Icoon kiezen voor activiteit ${i + 1}`} aria-expanded={iconFor === row.id} onClick={() => setIconFor(iconFor === row.id ? null : row.id)} className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-primary ring-offset-2 transition", iconFor === row.id ? "bg-primary text-primary-foreground" : "bg-muted hover:ring-2 hover:ring-primary")}><Picto className="h-5 w-5" /></button>}
          <input data-row-name={i} aria-label={`Naam activiteit ${i + 1}`} readOnly={past} value={row.text} onChange={(e) => save(rows.map((r) => r.id === row.id ? { ...r, text: e.target.value } : r))} className="min-w-0 flex-1 basis-[9rem] rounded-md bg-transparent px-1 py-2 text-base font-semibold outline-none focus:bg-muted/60" />
          {past ? <span className="ml-auto shrink-0 text-sm tabular-nums text-muted-foreground">{mins[i]} min · klaar</span> : <span className="ml-auto flex shrink-0 items-center gap-2">
          <Button variant="secondary" size="icon" className="h-11 w-11 shrink-0" aria-label={`Activiteit ${i + 1} 5 minuten korter`} disabled={(mins[i] ?? 5) <= 5} onClick={() => { const m = mins[i] ?? 5; if (current) save(shortenLesson(rows, startTime, i, elapsed, m - stepDown5(m))); else setMins(i, stepDown5(m)); }}>−5</Button>
          <label className="flex w-14 shrink-0 flex-col items-center text-base font-bold tabular-nums"><input type="number" inputMode="numeric" min={1} max={120} aria-label={`Minuten activiteit ${i + 1}`} key={`${row.id}-${mins[i]}`} defaultValue={mins[i]} onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} onBlur={(e) => { const m = Math.round(Number(e.target.value)); const cur = mins[i] ?? 5; if (!Number.isFinite(m) || m < 1 || m === cur) { e.target.value = String(cur); return; } const v = Math.min(120, m); if (current) save(v > cur ? extendLesson(rows, i, v - cur) : shortenLesson(rows, startTime, i, elapsed, cur - v)); else rebuild(items.map((it, j) => j === i ? { ...it, minutes: v } : it)); }} className="w-full rounded-md bg-background/70 text-center outline-none focus:ring-2 focus:ring-primary [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" /><span className="text-xs font-normal">min</span></label>
          <Button variant="secondary" size="icon" className="h-11 w-11 shrink-0" aria-label={`Activiteit ${i + 1} 5 minuten langer`} onClick={() => { const m = mins[i] ?? 5; if (current) save(extendLesson(rows, i, stepUp5(m) - m)); else setMins(i, stepUp5(m)); }}>+5</Button>
          {!current && <Button variant="ghost" size="icon" className="ml-3 h-11 w-11 shrink-0 text-destructive" aria-label={`Verwijder activiteit ${i + 1}`} onClick={() => save(removeActivity(rows, startTime, row.id))}><Trash2 /></Button>}
          </span>}
        </div>{iconFor === row.id && !past && <div className="grid grid-cols-5 gap-1.5 rounded-lg border bg-muted/50 p-2 sm:grid-cols-10">{Object.entries(PICTOS).map(([key, p]) => { const P = p.icon; return <button key={key} type="button" title={p.label} aria-label={p.label} aria-pressed={row.icon === key} onClick={() => { save(rows.map((r) => r.id === row.id ? { ...r, icon: key } : r)); setIconFor(null); }} className={cn("flex h-11 items-center justify-center rounded-lg", row.icon === key ? "bg-primary text-primary-foreground" : "bg-background text-primary hover:bg-accent")}><P className="h-5 w-5" /></button>; })}</div>}</Fragment>; })}
        {adding ? <div className="rounded-lg border border-dashed p-2">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">Tik op een activiteit{running ? " — komt direct na de huidige" : ""}</p>
          <div className="grid grid-cols-3 gap-2">{QUICK.map((q) => { const p = PICTOS[q.icon]!; const P = p.icon; return <button key={q.icon} onClick={() => { const at = running ? (phase.index < 0 ? rows.length - 1 : phase.index) : rows.length - 1; save(insertActivity(rows, startTime, at, { id: uid(), icon: q.icon, text: p.label, minutes: q.minutes })); setAdding(false); }} className="flex flex-col items-center gap-1 rounded-lg bg-muted p-2 text-xs font-semibold hover:bg-accent"><P className="h-6 w-6 text-primary" />{p.label}</button>; })}</div>
        </div> : <Button variant="outline" className="w-full" onClick={() => setAdding(true)}><Plus />Activiteit toevoegen</Button>}
      </section>
      <p className="rounded-lg bg-muted p-3 text-center text-sm font-semibold">Lesduur {total} min · klaar om {endTime}</p>
    </div> : <div className="lp-lezen min-h-0 flex-1 overflow-auto pb-6">
      <div className={cn("sb-lesson-now", data.startedAt ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
        <span className="text-xs font-semibold uppercase">{!data.startedAt ? `${startTime} – ${endTime} · ${total} min` : data.pausedAt ? "Gepauzeerd" : phase.index < 0 ? "Les afgerond" : elapsed < 0 ? `Begint om ${startTime}` : "Nu"}</span>
        <div className="flex items-center justify-center gap-3"><Icon className="h-7 w-7 shrink-0" /><h2 className="sb-lesson-title">{!data.startedAt ? rows[0]?.text ?? "Tik op Plannen" : elapsed < 0 ? rows[0]?.text ?? "" : active?.text ?? "Goed gewerkt!"}</h2></div>
        <div className="sb-lesson-count tabular-nums">{data.startedAt && phase.index >= 0 ? Math.ceil(elapsed < 0 ? -elapsed : phase.remaining) : data.startedAt ? "✓" : mins[0] ?? 0}{(phase.index >= 0 || !data.startedAt) && <span className="ml-2 text-base font-medium">{data.startedAt ? (elapsed < 0 ? "min tot start" : "minuten over") : "minuten"}</span>}</div>
        {data.startedAt && phase.index >= 0 && elapsed >= 0 && <div className="mt-3 h-2 overflow-hidden rounded-full bg-primary-foreground/20"><div className="h-full bg-primary-foreground transition-all" style={{ width: `${phase.progress * 100}%` }} /></div>}
      </div>
      <ol className="px-4">{rows.map((row, i) => { const Picto = PICTOS[row.icon]?.icon ?? Clock; const past = !!data.startedAt && (phase.index < 0 || i < phase.index); return <li key={row.id} role="button" tabIndex={0} title="Tik om aan te passen" onClick={() => { setEdit(true); setFocusRow(i); }} onKeyDown={(e) => { if (e.key === "Enter") { setEdit(true); setFocusRow(i); } }} className={cn("sb-lesson-row flex cursor-pointer items-center gap-3 rounded-lg border-b hover:bg-muted/60", past && "opacity-45", !!data.startedAt && i === phase.index && "text-primary")}>
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", !!data.startedAt && i === phase.index ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{past ? <Check className="h-5 w-5" /> : <Picto className="h-5 w-5" />}</span>
        <span className="sb-lesson-row-text min-w-0 flex-1 font-semibold">{row.text}</span><span className="shrink-0 text-right tabular-nums"><span className="block text-[10px] text-muted-foreground">{mins[i]} min · tot</span><span className="text-base font-semibold">{row.time}</span></span>
      </li>; })}</ol>
      {!rows.length && <Button variant="ghost" className="m-4" onClick={() => { setEdit(true); setAdding(true); }}><Plus />Activiteit toevoegen</Button>}
    </div>}
    <div className="flex shrink-0 flex-wrap justify-center gap-2 border-t p-3">
      {!data.startedAt ? <><Button disabled={!valid} onClick={start}><Play />Start nu</Button><span className="flex items-center gap-1 rounded-md bg-secondary pl-2">
        <Button variant="ghost" className="h-11 px-2 text-base font-semibold tabular-nums" aria-label="Begintijd kiezen" onClick={() => setEdit(true)}>Start om {startTime}</Button>
        <Button variant="secondary" disabled={!valid} onClick={startScheduled} aria-label={`Start om ${startTime}`}><Clock />{(() => { const d = timeMinutes(startTime) - (new Date(now).getHours() * 60 + new Date(now).getMinutes()); return d < 0 && d > -240 ? "Al begonnen, start" : "Klaarzetten"; })()}</Button>
      </span></> : <>
        {phase.index >= 0 ? <><Button variant="secondary" className="h-11" onClick={pause} aria-label={data.pausedAt ? "Les hervatten" : "Les pauzeren"}>{data.pausedAt ? <Play /> : <Pause />}</Button>
          <Button variant="secondary" className="h-11" disabled={elapsed < 0} onClick={() => { const m = mins[phase.index] ?? 5; save(shortenLesson(rows, startTime, phase.index, elapsed, m - stepDown5(m))); }}><Minus />5 min</Button>
          <Button variant="secondary" className="h-11" onClick={() => { const m = mins[phase.index] ?? 5; save(extendLesson(rows, phase.index, stepUp5(m) - m)); }}><Plus />5 min</Button>
          <Button className="h-11" disabled={elapsed < 0} onClick={() => save(skipPhase(rows, startTime, phase.index, elapsed))} aria-label="Volgende fase"><SkipForward />Volgende</Button></>
          : <Button variant="secondary" className="h-11" onClick={() => save(extendFinished(rows, startTime, elapsed))}><Plus />5 min uitlopen</Button>}
        {confirmReset ? <span className="flex items-center gap-1 rounded-md bg-muted px-2 text-sm font-semibold">Les stoppen?
          <Button variant="destructive" className="h-11" onClick={() => { update({ startedAt: null, pausedAt: null, pausedMs: 0 }); setConfirmReset(false); setEdit(false); }}>Ja</Button>
          <Button variant="ghost" className="h-11" onClick={() => setConfirmReset(false)}>Nee</Button></span>
          : <Button variant="ghost" className="h-11" onClick={() => setConfirmReset(true)}><RotateCcw />Opnieuw klaarzetten</Button>}
      </>}
    </div>
  </div>;
}

/* ---------------- Krijtbord ---------------- */
const CHALK = ["#f8f8f2", "#ffe066", "#ff8fc7", "#8fd3ff"];
export function Krijtbord({ data, update }: WidgetProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [color, setColor] = useState<string>(CHALK[0]!);
  const [wiper, setWiper] = useState(false);
  const last = useRef<[number, number] | null>(null);
  const imageRef = useRef<string | null>(data.image ?? null);
  imageRef.current = data.image ?? null;

  // Canvas op formaat brengen en de laatst opgeslagen tekening terugzetten
  useEffect(() => {
    const c = canvas.current, el = wrap.current;
    if (!c || !el) return;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      if (c.width === Math.round(w * dpr) && c.height === Math.round(h * dpr)) return;
      // huidige inhoud vasthouden zodat er niets verdwijnt bij vergroten/verkleinen
      let snap: string | null = null;
      try { if (c.dataset["ready"]) snap = c.toDataURL("image/png"); } catch { /* */ }
      c.dataset["ready"] = "1";
      const src = snap ?? imageRef.current;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      const ctx = c.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (src) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, w, h); img.src = src; }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    const sx = canvas.current!.clientWidth / r.width;
    return [(e.clientX - r.left) * sx, (e.clientY - r.top) * sx];
  };
  const drawTo = (p: [number, number]) => {
    const ctx = canvas.current!.getContext("2d")!;
    const a = last.current ?? p;
    if (wiper) {
      ctx.save(); ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = 36; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...p); ctx.stroke(); ctx.restore();
    } else {
      ctx.strokeStyle = color; ctx.lineCap = "round";
      for (let i = 0; i < 4; i++) {
        const j = () => (Math.random() - 0.5) * 3;
        ctx.globalAlpha = 0.35 + Math.random() * 0.4;
        ctx.lineWidth = 1.5 + Math.random() * 2.5;
        ctx.beginPath(); ctx.moveTo(a[0] + j(), a[1] + j()); ctx.lineTo(p[0] + j(), p[1] + j()); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    last.current = p;
  };
  const save = () => { try { update({ image: canvas.current!.toDataURL("image/png") }); } catch { /* */ } };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border p-1.5">
        <button onClick={() => update({ chalk: !data.chalk })} className={cn("rounded-md px-2 py-1 text-xs font-semibold", data.chalk ? "bg-primary text-primary-foreground" : "bg-muted")}>Krijtmodus {data.chalk ? "aan" : "uit"}</button>
        {CHALK.map((c) => (
          <button key={c} aria-label="Krijtkleur" onClick={() => { setColor(c); setWiper(false); }} className={cn("h-6 w-6 rounded-full border-2", !wiper && color === c ? "border-primary" : "border-border")} style={{ background: c }} />
        ))}
        <button onClick={() => setWiper((w) => !w)} className={cn("rounded-md p-1", wiper ? "bg-primary text-primary-foreground" : "bg-muted")} aria-label="Spons"><Eraser className="h-4 w-4" /></button>
        <button onClick={() => update({ bg: data.bg === "zwart" ? "groen" : "zwart" })} className="rounded-md bg-muted px-2 py-1 text-xs">{data.bg === "zwart" ? "Zwart" : "Groen"}</button>
        <button onClick={() => { const c = canvas.current!; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); update({ image: null }); }} className="ml-auto rounded-md bg-muted px-2 py-1 text-xs">Alles wissen</button>
      </div>
      <div ref={wrap} className={cn("relative min-h-0 flex-1 overflow-hidden rounded-b-xl", data.bg === "zwart" ? "sb-chalk-zwart" : "sb-chalk-groen")}>
        <canvas ref={canvas}
          className={cn("absolute inset-0 h-full w-full", data.chalk && "touch-none cursor-crosshair")}
          onPointerDown={(e) => { if (!data.chalk) return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); last.current = null; drawTo(pos(e)); }}
          onPointerMove={(e) => { if (!data.chalk || last.current === null) return; drawTo(pos(e)); }}
          onPointerUp={() => { if (last.current) { last.current = null; save(); } }}
          onPointerCancel={() => { last.current = null; }}
        />
        {!data.chalk && !data.image && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-card/60">Zet krijtmodus aan om te schrijven</p>}
      </div>
    </div>
  );
}
