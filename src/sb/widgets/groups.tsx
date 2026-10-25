import { useState } from "react";
import { Check, Pencil, Shuffle } from "lucide-react";
import type { WidgetProps } from "../registry";
import { randInt } from "../hooks";
import { cn } from "@/lib/utils";

const COLORS = ["#00447C", "#EE257D", "#F08A24", "#22A06B", "#7C5CFF", "#0EA5A4", "#E5484D", "#E5B800"];

/** Verdeelt namen willekeurig: modus "grootte" = n per groep, "aantal" = n groepen. */
export function makeGroups(names: string[], mode: "grootte" | "aantal", n: number, rand = randInt): string[][] {
  const pool = [...names];
  for (let i = pool.length - 1; i > 0; i--) { const j = rand(i + 1); [pool[i], pool[j]] = [pool[j]!, pool[i]!]; }
  const count = Math.max(1, mode === "aantal" ? Math.min(n, pool.length || 1) : Math.ceil(pool.length / Math.max(1, n)));
  const groups: string[][] = Array.from({ length: count }, () => []);
  pool.forEach((name, i) => groups[i % count]!.push(name));
  return groups;
}

export function Groepjesmaker({ data, update }: WidgetProps) {
  const [edit, setEdit] = useState(!String(data.names ?? "").trim());
  const all: string[] = String(data.names ?? "").split(/[\r\n\t;]+/).map((n) => n.trim()).filter(Boolean);
  const groups: string[][] = Array.isArray(data.groups) ? data.groups : [];
  const btn = "rounded-lg px-3 py-2 text-sm font-semibold transition active:scale-95 bg-muted hover:bg-muted/70";

  if (edit) {
    return (
      <div className="flex h-full flex-col gap-2 p-3">
        <p className="text-sm text-muted-foreground">Eén naam per regel (plakken uit Excel of Magister werkt).</p>
        <textarea className="sb-selectable flex-1 resize-none rounded-lg border bg-background p-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          value={data.names} onChange={(e) => update({ names: e.target.value, groups: [] })} placeholder={"Anna\nBram\nCem\nDina"} />
        <button className={cn(btn, "bg-primary text-primary-foreground")} onClick={() => setEdit(false)}><Check className="mr-1 inline h-4 w-4" />Klaar ({all.length} namen)</button>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select className="rounded-md border bg-background px-2 py-1.5" value={data.mode} onChange={(e) => update({ mode: e.target.value })}>
          <option value="grootte">Per groep</option>
          <option value="aantal">Aantal groepen</option>
        </select>
        <div className="flex gap-1">
          {[2, 3, 4, 5, 6].map((n) => (
            <button key={n} onClick={() => update({ n })} className={cn("h-8 w-8 rounded-md font-bold", data.n === n ? "bg-primary text-primary-foreground" : "bg-muted")}>{n}</button>
          ))}
        </div>
        <button className={cn(btn, "ml-auto bg-accent text-accent-foreground hover:bg-accent/90")} disabled={!all.length}
          onClick={() => update({ groups: makeGroups(all, data.mode, data.n) })}><Shuffle className="mr-1 inline h-4 w-4" />Maak groepjes</button>
        <button className={btn} aria-label="Namen bewerken" onClick={() => setEdit(true)}><Pencil className="h-4 w-4" /></button>
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-min gap-2 overflow-auto" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>
        {groups.length === 0 && <p className="col-span-full py-6 text-center text-muted-foreground">{all.length} namen — kies een grootte en tik op Maak groepjes.</p>}
        {groups.map((g, i) => (
          <div key={i} className="sb-pop overflow-hidden rounded-xl border bg-card shadow-sm" style={{ animationDelay: `${i * 60}ms`, borderColor: COLORS[i % COLORS.length] }}>
            <div className="px-3 py-1.5 text-sm font-bold text-primary-foreground" style={{ background: COLORS[i % COLORS.length] }}>Groep {i + 1}</div>
            <ul className="space-y-0.5 px-3 py-2 text-[clamp(0.9rem,3.5cqw,1.4rem)] font-medium">
              {g.map((n) => <li key={n}>{n}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
