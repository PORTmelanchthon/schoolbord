import { useContext, useState } from "react";
import { Check, ChevronRight, Maximize, Minus, Plus, Shuffle, SlidersHorizontal } from "lucide-react";
import { InstellenContext, useInstellen } from "../instellen";
import type { WidgetProps } from "../registry";
import { randInt } from "../hooks";
import { leesbareBladen, useMaat } from "../passend";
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
  const [edit, setEdit] = useInstellen(!String(data.names ?? "").trim());
  const all: string[] = String(data.names ?? "").split(/[\r\n\t;]+/).map((n) => n.trim()).filter(Boolean);
  const groups: string[][] = Array.isArray(data.groups) ? data.groups : [];
  // Eén groep in em. Een enkele heel lange naam wordt afgekapt in plaats van dat alle namen klein worden.
  const langste = Math.min(16, Math.max(6, ...groups.flat().map((n) => n.length)));
  const grootste = Math.max(1, ...groups.map((g) => g.length));
  const { ref, maat } = useMaat();
  const ruim = leesbareBladen(groups.length, maat, langste * 0.58 + 1.7, (grootste + 1.35) * 1.25, 14.5);
  const bladen = Math.max(1, Math.ceil(groups.length / ruim.per));
  // Zijn de groepjes gemaakt, dan gaat de bediening dicht en is alle ruimte voor de namen.
  const [bediening, setBediening] = useState(false);
  const dicht = groups.length > 0 && !bediening;
  const groot = useContext(InstellenContext)?.groot;
  const [blad, setBlad] = useState(0);
  const nu = Math.min(blad, bladen - 1);
  const btn = "rounded-lg px-3 py-2 text-sm font-semibold transition active:scale-95 bg-muted hover:bg-muted/70";

  if (edit) {
    return (
      <div className="flex h-full flex-col gap-2 p-3">
        <p className="text-sm text-muted-foreground">Eén naam per regel (plakken uit Excel of Magister werkt). De lijst blijft bij deze klas bewaard, op dit apparaat.</p>
        <textarea className="sb-selectable flex-1 resize-none rounded-lg border bg-background p-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          value={data.names} onChange={(e) => update({ names: e.target.value, groups: [] })} placeholder={"Anna\nBram\nCem\nDina"} />
        <button className={cn(btn, "bg-primary text-primary-foreground")} onClick={() => setEdit(false)}><Check className="mr-1 inline h-4 w-4" />Klaar ({all.length} namen)</button>
      </div>
    );
  }
  return (
    <div className={cn("flex h-full flex-col gap-2 p-2", dicht && "gm-dicht")}>
      {!dicht && <div className="gm-balk">
        <select aria-label="Verdelen op" value={data.mode} onChange={(e) => update({ mode: e.target.value })}>
          <option value="grootte">Per groep</option>
          <option value="aantal">Aantal groepen</option>
        </select>
        <div className="ds-aantal">
          <button type="button" aria-label="Minder" disabled={data.n <= 2} onClick={() => update({ n: data.n - 1 })}><Minus className="h-5 w-5" /></button>
          <span>{data.n}</span>
          <button type="button" aria-label="Meer" disabled={data.n >= 12} onClick={() => update({ n: data.n + 1 })}><Plus className="h-5 w-5" /></button>
        </div>
        <button type="button" className="ds-gooi ml-auto" aria-label="Maak groepjes" disabled={!all.length} onClick={() => { update({ groups: makeGroups(all, data.mode, data.n) }); setBlad(0); setBediening(false); }}><Shuffle className="h-5 w-5 shrink-0" /><span>Maak groepjes</span></button>
      </div>}
      <div className="gm-vlak">
        {groups.length === 0 ? <p className="py-6 text-center text-muted-foreground">{all.length} namen. Kies een grootte en tik op Maak groepjes.</p> : (
          <div className="gm-blad">
            <div ref={ref} className="gm-raster" style={{ gridTemplateColumns: `repeat(${ruim.kolommen}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${ruim.rijen}, minmax(0, 1fr))`, fontSize: ruim.letter }}>
              {groups.map((g, i) => ({ g, i })).slice(nu * ruim.per, (nu + 1) * ruim.per).map(({ g, i }) => (
                <div key={i} className="gm-groep sb-pop" style={{ animationDelay: `${(i % ruim.per) * 60}ms`, "--groep": COLORS[i % COLORS.length] } as React.CSSProperties}>
                  <h3>Groep {i + 1}</h3>
                  <ul>{g.map((n, j) => <li key={j} title={n}>{n}</li>)}</ul>
                </div>
              ))}
            </div>
            {(dicht || bladen > 1) && <div className="gm-zij">
              {dicht && <button type="button" aria-label="Opnieuw verdelen" title="Opnieuw verdelen" onClick={() => setBediening(true)}><SlidersHorizontal /></button>}
              {bladen > 1 && groot && <button type="button" aria-label="Alle groepjes groot tonen" title="Alle groepjes groot tonen" onClick={groot}><Maximize /></button>}
              {bladen > 1 && <button type="button" className="gm-verder" aria-label="Volgende groepjes" title="Volgende groepjes" onClick={() => setBlad((nu + 1) % bladen)}><ChevronRight /><span>{nu + 1}/{bladen}</span></button>}
            </div>}
          </div>
        )}
      </div>
    </div>
  );
}
