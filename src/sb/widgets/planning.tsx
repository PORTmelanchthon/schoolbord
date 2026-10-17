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

export interface Row { id: string; time: string; text: string; icon: string; done: boolean }
const QUICK = ["presentatie", "stilte", "pen", "boek", "groep", "laptop", "vraag", "toets", "pauze", "opruimen"];

const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return (h ?? 0) * 60 + (m || 0); };
export const sortRows = (rows: Row[]) => [...rows].sort((a, b) => toMin(a.time) - toMin(b.time));

function RowItem({ row, active, progress, leftMin, onChange, onDelete }: {
  row: Row; active: boolean; progress: number; leftMin: number;
  onChange: (p: Partial<Row>, resort?: boolean) => void; onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: row.id });
  const [picker, setPicker] = useState(false);
  const Icon = PICTOS[row.icon]?.icon ?? Clock;
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative rounded-lg border bg-card", active ? "border-accent border-2 shadow-md" : "border-border", isDragging && "z-10 opacity-80", row.done && "opacity-50")}>
      <div className="flex items-center gap-1.5 p-1.5">
        <button {...attributes} {...listeners} className="cursor-grab touch-none p-1 text-muted-foreground" aria-label="Verslepen"><GripVertical className="h-4 w-4" /></button>
        <input type="checkbox" checked={row.done} onChange={(e) => onChange({ done: e.target.checked })} className="h-4 w-4 accent-[var(--primary)]" aria-label="Afgevinkt" />
        <input type="time" value={row.time} onChange={(e) => onChange({ time: e.target.value })} onBlur={() => onChange({}, true)} className="sb-selectable w-[5.5rem] rounded bg-muted px-1 py-0.5 text-sm tabular-nums" />
        <button onClick={() => setPicker((p) => !p)} className="rounded p-1 text-primary hover:bg-muted" aria-label="Pictogram kiezen"><Icon className="h-5 w-5" /></button>
        <input value={row.text} onChange={(e) => onChange({ text: e.target.value })} placeholder="Activiteit" className={cn("sb-selectable min-w-0 flex-1 bg-transparent px-1 text-sm outline-none", row.done && "line-through")} />
        <button onClick={onDelete} className="p-1 text-muted-foreground hover:text-destructive" aria-label="Rij verwijderen"><X className="h-4 w-4" /></button>
      </div>
      {active && (
        <div className="px-2 pb-1.5">
          <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-accent transition-all" style={{ width: `${progress * 100}%` }} /></div>
          <div className="mt-0.5 text-right text-xs font-medium text-accent">nog {leftMin} min</div>
        </div>
      )}
      {picker && (
        <div className="absolute left-8 top-full z-20 mt-1 grid w-64 grid-cols-5 gap-1 rounded-lg border bg-popover p-2 shadow-lg">
          {Object.entries(PICTOS).map(([k, p]) => (
            <button key={k} title={p.label} onClick={() => {
              const isDefault = !row.text.trim() || Object.values(PICTOS).some((x) => x.label === row.text);
              onChange(isDefault ? { icon: k, text: p.label } : { icon: k }); setPicker(false);
            }} className={cn("flex items-center justify-center rounded p-1.5 hover:bg-muted", row.icon === k && "bg-primary text-primary-foreground")}>
              <p.icon className="h-5 w-5" />
            </button>
          ))}
        </div>
      )}
    </li>
  );
}

export function Dagplanning({ data, update }: WidgetProps) {
  const now = new Date(useNow(15000));
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const rows: Row[] = data.rows;
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const [editDoel, setEditDoel] = useState(false);

  const activeIdx = rows.findIndex((r, i) => {
    const start = toMin(r.time);
    const end = rows[i + 1] ? toMin(rows[i + 1]!.time) : start + 45;
    return nowMin >= start && nowMin < end && end > start;
  });

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = rows.findIndex((r) => r.id === e.active.id);
    const to = rows.findIndex((r) => r.id === e.over!.id);
    update({ rows: arrayMove(rows, from, to) });
  };
  const addRow = (icon: string) => {
    const last = rows[rows.length - 1];
    const t = last ? toMin(last.time) + 15 : now.getHours() * 60 + Math.ceil(now.getMinutes() / 5) * 5;
    const time = `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
    update({ rows: [...rows, { id: uid(), time, text: PICTOS[icon]?.label ?? "", icon, done: false }] });
  };

  return (
    <div className="flex h-full flex-col gap-2 overflow-hidden p-3">
      <div onClick={() => setEditDoel(true)} className="rounded-lg bg-primary px-3 py-2 text-primary-foreground">
        <span className="text-xs font-semibold uppercase tracking-wide opacity-80">Lesdoel</span>
        {editDoel ? (
          <input autoFocus value={data.doel} onChange={(e) => update({ doel: e.target.value })} onBlur={() => setEditDoel(false)} onKeyDown={(e) => e.key === "Enter" && setEditDoel(false)} className="sb-selectable block w-full bg-transparent text-lg font-semibold outline-none placeholder:text-primary-foreground/50" placeholder="Wat leren we vandaag?" />
        ) : (
          <div className="text-lg font-semibold">{data.doel || "Klik om het lesdoel te schrijven…"}</div>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-1.5">
              {rows.map((r, i) => {
                const start = toMin(r.time);
                const end = rows[i + 1] ? toMin(rows[i + 1]!.time) : start + 45;
                return (
                  <RowItem key={r.id} row={r} active={i === activeIdx}
                    progress={Math.min(1, (nowMin - start) / Math.max(1, end - start))}
                    leftMin={Math.max(0, Math.ceil(end - nowMin))}
                    onChange={(p, resort) => {
                      const next = rows.map((x) => (x.id === r.id ? { ...x, ...p } : x));
                      update({ rows: resort ? sortRows(next) : next });
                    }}
                    onDelete={() => update({ rows: rows.filter((x) => x.id !== r.id) })} />
                );
              })}
            </ul>
          </SortableContext>
        </DndContext>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="mr-1 text-xs font-semibold text-muted-foreground"><Plus className="inline h-3.5 w-3.5" /> Toevoegen:</span>
        {QUICK.map((k) => {
          const p = PICTOS[k]!;
          return (
            <button key={k} title={p.label} aria-label={`${p.label} toevoegen`} onClick={() => addRow(k)}
              className="rounded-lg bg-muted p-1.5 text-primary hover:bg-primary hover:text-primary-foreground">
              <p.icon className="h-5 w-5" />
            </button>
          );
        })}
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
