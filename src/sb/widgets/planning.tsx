import { useEffect, useRef, useState } from "react";
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  BookOpen, PenLine, Laptop, Users, VolumeX, Coffee, Presentation, ClipboardCheck, Video, Music,
  Dumbbell, Trash2, HelpCircle, Lightbulb, Calculator, Globe, Palette, Scissors, Headphones, Clock,
  GripVertical, Plus, X, Eraser, type LucideIcon,
} from "lucide-react";
import type { WidgetProps } from "../registry";
import { uid } from "../store";
import { useNow } from "../hooks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { LESSON_DURATIONS, lessonDuration, resizeLesson, symbolPatch, timeLabel, timeMinutes, type LessonRow } from "../lesson";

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

function RowItem({ row, active, progress, leftMin, onChange, onDelete }: {
  row: Row; active: boolean; progress: number; leftMin: number;
  onChange: (p: Partial<Row>, resort?: boolean) => void; onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: row.id });
  const Icon = PICTOS[row.icon]?.icon ?? Clock;
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("border-b border-border py-2", active && "bg-accent/5", isDragging && "relative z-10 bg-card opacity-80")}>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" {...attributes} {...listeners} className="h-7 w-6 shrink-0 cursor-grab touch-none text-muted-foreground" aria-label="Activiteit verslepen"><GripVertical /></Button>
        <input type="checkbox" checked={row.done} onChange={(e) => onChange({ done: e.target.checked })} className="h-4 w-4 shrink-0 accent-primary" aria-label="Activiteit afgevinkt" />
        <input type="time" aria-label="Starttijd activiteit" value={row.time} onChange={(e) => onChange({ time: e.target.value })} onBlur={() => onChange({}, true)} className="sb-selectable ml-1 w-[6rem] shrink-0 rounded-md bg-muted px-1 py-1 text-xs tabular-nums" />
        <Icon className="ml-1 h-4 w-4 shrink-0 text-primary" />
        <select aria-label="Symbool kiezen" value={row.icon} onChange={(e) => {
          const icon = e.target.value;
          const label = PICTOS[icon]?.label ?? "";
          onChange(symbolPatch(row, icon, label, Object.values(PICTOS).map((p) => p.label)));
        }} className="sb-selectable min-w-0 flex-1 rounded-md bg-muted px-1 py-1 text-xs">
          {Object.entries(PICTOS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
        </select>
        <Button variant="ghost" size="icon" onClick={onDelete} className="h-8 w-8 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive" title="Activiteit verwijderen" aria-label="Activiteit verwijderen"><Trash2 /></Button>
      </div>
      <input aria-label="Activiteit" value={row.text} onChange={(e) => onChange({ text: e.target.value })} placeholder="Activiteit" className={cn("sb-selectable mt-1 w-full bg-transparent px-9 py-1 text-sm font-medium outline-none focus:bg-muted", row.done && "text-muted-foreground line-through")} />
      {active && <div className="px-9 pb-1">
        <div className="h-1 overflow-hidden rounded-full bg-muted"><div className="h-full bg-accent" style={{ width: `${progress * 100}%` }} /></div>
        <div className="mt-1 text-right text-xs text-accent">nog {leftMin} min</div>
      </div>}
    </li>
  );
}

export function LesplanningSettings({ data, update }: WidgetProps) {
  const duration = lessonDuration(data.duration);
  return <div className="space-y-2">
    <span className="text-xs font-semibold text-muted-foreground">Lesduur</span>
    <div className="flex gap-1" role="group" aria-label="Lesduur">
      {LESSON_DURATIONS.map((minutes) => <Button key={minutes} size="sm" variant={duration === minutes ? "default" : "secondary"} aria-pressed={duration === minutes}
        onClick={() => update({ duration: minutes, rows: resizeLesson(Array.isArray(data.rows) ? data.rows : [], duration, minutes) })}>{minutes} min</Button>)}
    </div>
  </div>;
}

export function Dagplanning({ data, update }: WidgetProps) {
  const now = new Date(useNow(15000));
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const rows: Row[] = Array.isArray(data.rows) ? data.rows : [];
  const duration = lessonDuration(data.duration);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const start = rows[0] ? timeMinutes(rows[0].time) : nowMin;
  const relativeNow = (nowMin - start + 1440) % 1440;
  const endFor = (index: number) => {
    const next = rows[index + 1];
    return next ? (timeMinutes(next.time) - start + 1440) % 1440 : duration;
  };
  const activeIdx = rows.findIndex((r, i) => {
    const begin = (timeMinutes(r.time) - start + 1440) % 1440;
    return relativeNow >= begin && relativeNow < endFor(i);
  });
  const onDragEnd = (e: DragEndEvent) => {
    const over = e.over;
    if (!over || e.active.id === over.id) return;
    const from = rows.findIndex((r) => r.id === e.active.id);
    const to = rows.findIndex((r) => r.id === over.id);
    if (from < 0 || to < 0) return;
    update({ rows: arrayMove(rows, from, to) });
  };
  const addRow = () => {
    const last = rows[rows.length - 1];
    const t = last ? timeMinutes(last.time) + 5 : now.getHours() * 60 + now.getMinutes();
    update({ rows: [...rows, { id: uid(), time: timeLabel(t), text: "Instructie", icon: "presentatie", done: false }] });
  };
  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden p-3">
      <label className="block shrink-0 rounded-lg bg-primary px-3 py-2 text-primary-foreground">
        <span className="text-xs font-semibold uppercase">Lesdoel</span>
        <input aria-label="Lesdoel" value={data.doel ?? ""} onChange={(e) => update({ doel: e.target.value })} className="sb-selectable block w-full bg-transparent py-1 text-base font-semibold outline-none placeholder:text-primary-foreground/60" placeholder="Wat leren we vandaag?" />
      </label>
      <div className="flex shrink-0 items-center justify-between text-xs text-muted-foreground"><span>Activiteiten</span><span>{duration} minuten</span></div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
            <ul>{rows.map((r, i) => {
              const begin = (timeMinutes(r.time) - start + 1440) % 1440;
              const end = endFor(i);
              return <RowItem key={r.id} row={r} active={i === activeIdx} progress={Math.max(0, Math.min(1, (relativeNow - begin) / Math.max(1, end - begin)))} leftMin={Math.max(0, Math.ceil(end - relativeNow))}
                onChange={(p, resort) => { const next = rows.map((x) => x.id === r.id ? { ...x, ...p } : x); update({ rows: resort ? sortRows(next) : next }); }}
                onDelete={() => update({ rows: rows.filter((x) => x.id !== r.id) })} />;
            })}</ul>
          </SortableContext>
        </DndContext>
        <Button variant="secondary" onClick={addRow} className="mt-3 w-full text-primary"><Plus /> Activiteit toevoegen</Button>
      </div>
    </div>
  );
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
