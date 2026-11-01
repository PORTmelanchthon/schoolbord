import { useEffect, useRef, useState } from "react";
import { BookOpen, PenLine, Laptop, Users, VolumeX, Coffee, Presentation, ClipboardCheck, Video, Music, Dumbbell, Trash2, HelpCircle, Lightbulb, Calculator, Globe, Palette, Scissors, Headphones, Clock, Plus, Eraser, Play, Pause, SkipForward, RotateCcw, Pencil, Check, type LucideIcon } from "lucide-react";
import type { WidgetProps } from "../registry";
import { uid } from "../store";
import { useNow } from "../hooks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { LESSON_DURATIONS, lessonDuration, resizeLesson, symbolPatch, timeLabel, timeMinutes, lessonEnds, validLesson, lessonPhase, extendLesson, migrateLessonRows, type LessonRow } from "../lesson";

export const PICTOS: Record<string, { icon: LucideIcon; label: string }> = {
  boek: { icon: BookOpen, label: "Lezen" }, pen: { icon: PenLine, label: "Schrijven" },
  laptop: { icon: Laptop, label: "Laptop" }, groep: { icon: Users, label: "Groepswerk" },
  stilte: { icon: VolumeX, label: "Zelfstandig werken" }, pauze: { icon: Coffee, label: "Pauze" },
  presentatie: { icon: Presentation, label: "Instructie" }, toets: { icon: ClipboardCheck, label: "Toets" },
  video: { icon: Video, label: "Video" }, muziek: { icon: Music, label: "Muziek" },
  sport: { icon: Dumbbell, label: "Sport" }, opruimen: { icon: Trash2, label: "Opruimen" },
  vraag: { icon: HelpCircle, label: "Vragen" }, lamp: { icon: Lightbulb, label: "Idee" },
  rekenen: { icon: Calculator, label: "Rekenen" }, globe: { icon: Globe, label: "Aardrijkskunde" },
  palet: { icon: Palette, label: "Tekenen" }, schaar: { icon: Scissors, label: "Knutselen" },
  koptelefoon: { icon: Headphones, label: "Luisteren" }, klok: { icon: Clock, label: "Tijd" },
};
export type Row = LessonRow;
export const sortRows = (rows: Row[]) => [...rows].sort((a, b) => timeMinutes(a.time) - timeMinutes(b.time));

export function LesplanningSettings({ data, update }: WidgetProps) {
  const duration = lessonDuration(data.duration);
  return <div className="space-y-2"><span className="text-xs font-semibold text-muted-foreground">Lesduur</span>
    <div className="flex flex-wrap gap-1" role="group" aria-label="Lesduur">
      {LESSON_DURATIONS.map((minutes) => <Button key={minutes} size="sm" variant={duration === minutes ? "default" : "secondary"} aria-pressed={duration === minutes}
        disabled={!!data.startedAt} onClick={() => update({ duration: minutes, rows: resizeLesson(data.rows ?? [], duration, minutes, data.startTime), timingVersion: 2 })}>{minutes} min</Button>)}
    </div></div>;
}

export function Dagplanning({ data, update, widget }: WidgetProps) {
  const now = useNow(1000);
  const [edit, setEdit] = useState(false);
  const duration = lessonDuration(data.duration);
  const raw: Row[] = Array.isArray(data.rows) ? data.rows : [];
  const rows = data.timingVersion === 2 ? raw : migrateLessonRows(raw, duration);
  const startTime: string = data.startTime ?? (data.timingVersion !== 2 ? raw[0]?.time : timeLabel(timeMinutes(rows[rows.length - 1]?.time ?? "00:00") - duration)) ?? "00:00";
  const elapsed = data.startedAt ? ((data.pausedAt ?? now) - data.startedAt - (data.pausedMs ?? 0)) / 60000 : 0;
  const phase = lessonPhase(rows, startTime, elapsed);
  const valid = validLesson(rows, startTime);
  const active = rows[phase.index];
  const Icon = PICTOS[active?.icon ?? ""]?.icon ?? Check;
  const ends = lessonEnds(rows, startTime);
  const save = (next: Row[]) => update({ rows: next, startTime, timingVersion: 2 });
  const mins = rows.map((_, i) => (ends[i] ?? 0) - (ends[i - 1] ?? 0));
  const setMins = (idx: number, m: number) => {
    const next = mins.map((v, i) => i === idx ? Math.max(1, Math.min(120, m)) : v);
    let acc = timeMinutes(startTime);
    save(rows.map((row, i) => { acc += next[i] ?? 0; return { ...row, time: timeLabel(acc) }; }));
  };
  const change = (id: string, patch: Partial<Row>) => save(rows.map((row) => row.id === id ? { ...row, ...patch } : row));
  const start = () => {
    const at = new Date();
    const actual = at.getHours() * 60 + at.getMinutes();
    update({ rows: rows.map((row, i) => ({ ...row, time: timeLabel(actual + (ends[i] ?? 0)), done: false })), startTime: timeLabel(actual), timingVersion: 2, startedAt: at.getTime(), pausedAt: null, pausedMs: 0 });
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
      <Button variant="ghost" size="icon" aria-label={edit ? "Klaar met plannen" : "Les bewerken"} title={edit ? "Klaar" : "Les bewerken"} onClick={() => setEdit(!edit)}>{edit ? <Check /> : <Pencil />}</Button>
    </div>
    {edit ? <div className="min-h-0 flex-1 space-y-3 overflow-auto p-4">
      <div className="flex flex-wrap items-center gap-2"><label className="flex items-center gap-2 text-sm font-semibold">Begin les<input type="time" aria-label="Begin les" value={startTime} disabled={!!data.startedAt} onChange={(e) => update({ startTime: e.target.value, rows, timingVersion: 2 })} className="rounded-md border bg-background px-2 py-1" /></label><LesplanningSettings data={{ ...data, rows, startTime }} update={update} widget={widget} /></div>
      <div className="flex justify-between text-xs font-semibold text-muted-foreground"><span>Lesfase</span><span>Minuten · totaal {ends[ends.length - 1] ?? 0} min</span></div>
      {rows.map((row, i) => <div key={row.id} className="space-y-2 border-b pb-3">
        <div className="flex gap-2"><select aria-label={`Symbool fase ${i + 1}`} value={row.icon} onChange={(e) => change(row.id, symbolPatch(row, e.target.value, PICTOS[e.target.value]?.label ?? "", Object.values(PICTOS).map((p) => p.label)))} className="min-w-0 flex-1 rounded-md border bg-background p-2 text-sm">{Object.entries(PICTOS).map(([key, p]) => <option key={key} value={key}>{p.label}</option>)}</select>
          <div className="flex shrink-0 items-center gap-1"><Button variant="secondary" size="sm" aria-label={`Fase ${i + 1} 5 minuten korter`} onClick={() => setMins(i, (mins[i] ?? 5) - 5)}>-5</Button>
            <input type="number" min={1} max={120} aria-label={`Minuten fase ${i + 1}`} value={mins[i] ?? 0} onChange={(e) => setMins(i, Number(e.target.value) || 1)} className="w-14 rounded-md border bg-background px-1 py-1 text-center text-base tabular-nums" />
            <Button variant="secondary" size="sm" aria-label={`Fase ${i + 1} 5 minuten langer`} onClick={() => setMins(i, (mins[i] ?? 0) + 5)}>+5</Button></div>
          <Button variant="ghost" size="icon" aria-label={`Verwijder fase ${i + 1}`} className="shrink-0 text-destructive" onClick={() => save(rows.filter((r) => r.id !== row.id))}><Trash2 /></Button></div>
        <input aria-label={`Tekst fase ${i + 1}`} value={row.text} onChange={(e) => change(row.id, { text: e.target.value })} className="w-full rounded-md border bg-background p-2 text-base" />
      </div>)}
      <Button variant="outline" className="w-full" onClick={() => save([...rows, { id: uid(), time: timeLabel(timeMinutes(rows[rows.length - 1]?.time ?? startTime) + 5), text: "Nieuwe activiteit", icon: "boek", done: false }])}><Plus />Activiteit toevoegen</Button>
      {!valid && <p role="alert" className="text-sm text-destructive">Zet eindtijden op volgorde, na het begin van de les (maximaal 4 uur).</p>}
      {!data.startedAt && <Button variant="secondary" disabled={!valid} className="w-full" onClick={startScheduled}><Clock />Start om {startTime}</Button>}
    </div> : <div className="min-h-0 flex-1 overflow-auto">
      <div className={cn("sb-lesson-now", data.startedAt ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
        <span className="text-xs font-semibold uppercase">{!data.startedAt ? "Les klaarzetten" : data.pausedAt ? "Gepauzeerd" : phase.index < 0 ? "Les afgerond" : elapsed < 0 ? `Begint om ${startTime}` : "Nu"}</span>
        <div className="flex items-center justify-center gap-3"><Icon className="h-7 w-7 shrink-0" /><h2 className="sb-lesson-title">{!data.startedAt ? rows[0]?.text ?? "Maak je lesplanning" : elapsed < 0 ? rows[0]?.text ?? "" : active?.text ?? "Goed gewerkt!"}</h2></div>
        <div className="sb-lesson-count tabular-nums">{data.startedAt && phase.index >= 0 ? Math.ceil(elapsed < 0 ? -elapsed : phase.remaining) : duration}<span className="ml-2 text-base font-medium">{data.startedAt && phase.index >= 0 ? "minuten over" : data.startedAt ? "✓" : "minuten"}</span></div>
        {data.startedAt && phase.index >= 0 && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary-foreground/20"><div className="h-full bg-primary-foreground transition-all" style={{ width: `${phase.progress * 100}%` }} /></div>}
      </div>
      <ol className="px-4">{rows.map((row, i) => { const Picto = PICTOS[row.icon]?.icon ?? Clock; const past = !!data.startedAt && (phase.index < 0 || i < phase.index); return <li key={row.id} className={cn("sb-lesson-row flex items-center gap-3 border-b", past && "opacity-45", !!data.startedAt && i === phase.index && "text-primary")}>
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", !!data.startedAt && i === phase.index ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{past ? <Check className="h-5 w-5" /> : <Picto className="h-5 w-5" />}</span>
        <span className="sb-lesson-row-text min-w-0 flex-1 font-semibold">{row.text}</span><span className="shrink-0 text-right tabular-nums"><span className="block text-[10px] text-muted-foreground">tot</span><span className="text-base font-semibold">{row.time}</span></span>
      </li>; })}</ol>
      {!rows.length && <Button variant="ghost" className="m-4" onClick={() => setEdit(true)}><Plus />Lesfase toevoegen</Button>}
    </div>}
    <div className="flex shrink-0 flex-wrap justify-center gap-2 border-t p-3">
      {!data.startedAt ? <><Button disabled={!valid} onClick={start}><Play />Start nu</Button><Button variant="secondary" disabled={!valid} onClick={startScheduled}><Clock />Start om {startTime}</Button></> : <>
        {phase.index >= 0 && <><Button variant="secondary" onClick={pause} aria-label={data.pausedAt ? "Les hervatten" : "Les pauzeren"}>{data.pausedAt ? <Play /> : <Pause />}</Button>
          <Button variant="secondary" onClick={() => save(extendLesson(rows, phase.index))}><Plus />5 min</Button>
          <Button onClick={() => { const delta = phase.remaining; save(rows.map((row, i) => i >= phase.index ? { ...row, time: timeLabel(timeMinutes(row.time) - delta) } : row)); }} aria-label="Volgende fase"><SkipForward /></Button></>}
        <Button variant="ghost" onClick={() => update({ startedAt: null, pausedAt: null, pausedMs: 0 })} title="Les opnieuw klaarzetten" aria-label="Les resetten"><RotateCcw /></Button>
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
