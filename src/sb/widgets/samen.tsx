import { useState } from "react";
import { Check, Pencil, Plus, Star, Trash2 } from "lucide-react";
import type { WidgetProps } from "../registry";
import { Namenkiezer } from "./tools";
import { Groepjesmaker } from "./groups";
import { Stoplicht } from "./basic";
import { Werkhouding } from "./fun";
import { cn } from "@/lib/utils";

/** Strakke schakelaar bovenin een samengevoegd widget. */
function Wissel<T extends string>({ value, opties, onChange }: { value: T; opties: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="mx-auto mt-2 flex shrink-0 rounded-full bg-muted p-0.5 text-sm font-semibold">
      {opties.map(([k, l]) => (
        <button key={k} onClick={() => onChange(k)} aria-pressed={value === k}
          className={cn("rounded-full px-4 py-1 transition", value === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l}</button>
      ))}
    </div>
  );
}

/* ---------------- Leerlingen: beurt + groepjes, één namenlijst ---------------- */
export function Leerlingen(props: WidgetProps) {
  const weergave = props.data.weergave === "groepjes" ? "groepjes" : "beurt";
  const data = { mode: "grootte", n: 4, groups: [], ...props.data };
  return (
    <div className="flex h-full flex-col">
      <Wissel value={weergave} opties={[["beurt", "Wie is de beurt?"], ["groepjes", "Groepjes"]]} onChange={(v) => props.update({ weergave: v })} />
      <div className="relative min-h-0 flex-1">
        {weergave === "beurt" ? <Namenkiezer {...props} data={data} /> : <Groepjesmaker {...props} data={data} />}
      </div>
    </div>
  );
}

/* ---------------- Werkhouding + stoplicht naast elkaar, gekoppeld ---------------- */
const LAMP_NAAR_STAND = { rood: "stil", oranje: "fluister", groen: "overleg" } as const;
const STAND_NAAR_LAMP: Record<string, "rood" | "oranje" | "groen"> = { stil: "rood", fluister: "oranje", overleg: "groen", klassikaal: "rood" };

export function WerkhoudingStoplicht(props: WidgetProps) {
  const stand = props.data.stand ?? LAMP_NAAR_STAND[(props.data.active as "rood") ?? "rood"] ?? "stil";
  const active = props.data.active ?? STAND_NAAR_LAMP[stand] ?? "rood";
  const weergave = props.data.weergave ?? "beide";
  const data = { ...props.data, stand, active, labels: props.data.labels ?? {} };
  const update = (p: Record<string, unknown>) => {
    if (typeof p['active'] === "string") props.update({ ...p, stand: LAMP_NAAR_STAND[p['active'] as "rood"] });
    else if (typeof p['stand'] === "string") props.update({ ...p, active: STAND_NAAR_LAMP[p['stand']] });
    else props.update(p);
  };
  return (
    <div className="flex h-full flex-col">
      <div className="mx-auto mt-2 flex shrink-0 rounded-full bg-muted p-0.5 text-xs font-semibold">
        {([["licht", "Stoplicht"], ["beide", "Beide"], ["kaart", "Instructie"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => props.update({ weergave: k })} className={cn("rounded-full px-3 py-1 transition", weergave === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground")}>{l}</button>
        ))}
      </div>
      <div className={cn("sb-wh-samen min-h-0 flex-1", weergave !== "beide" && "!grid-cols-1")}>
        {weergave !== "kaart" && <div className="sb-wh-licht"><Stoplicht {...props} data={data} update={update} /></div>}
        {weergave !== "licht" && <div className="sb-wh-kaart"><Werkhouding {...props} data={data} update={update} /></div>}
      </div>
    </div>
  );
}

/* ---------------- Schoolregels ---------------- */
export interface Regel { id: string; emoji: string; tekst: string; aan: boolean }
export const STANDAARD_REGELS: Regel[] = [
  { id: "r1", emoji: "🙋", tekst: "Vinger opsteken als je iets wilt zeggen", aan: true },
  { id: "r2", emoji: "🤫", tekst: "Stil werken tijdens werktijd", aan: true },
  { id: "r3", emoji: "🤝", tekst: "We hebben respect voor elkaar", aan: true },
  { id: "r4", emoji: "📱", tekst: "Telefoon in de tas", aan: true },
  { id: "r5", emoji: "🧹", tekst: "Lokaal netjes achterlaten", aan: true },
];
const EMOJIS = ["🙋", "🤫", "🤝", "📱", "🧹", "⏰", "📚", "✏️", "👂", "🎧", "🍎", "💬", "✅", "⭐"];

export function Schoolregels({ data, update }: WidgetProps) {
  const regels: Regel[] = Array.isArray(data.regels) ? data.regels : STANDAARD_REGELS;
  const [edit, setEdit] = useState(false);
  const zet = (r: Regel[]) => update({ regels: r });
  const focus = regels.find((r) => r.id === data.focus);

  if (edit) {
    return (
      <div className="flex h-full flex-col gap-2 p-3">
        <div className="min-h-0 flex-1 space-y-1.5 overflow-auto">
          {regels.map((r, i) => (
            <div key={r.id} className="flex items-center gap-1.5">
              <input type="checkbox" checked={r.aan} aria-label="Tonen" onChange={(e) => zet(regels.map((x) => x.id === r.id ? { ...x, aan: e.target.checked } : x))} className="h-4 w-4 accent-[var(--primary)]" />
              <button aria-label="Ander symbool" className="h-9 w-9 shrink-0 rounded-lg bg-muted text-lg"
                onClick={() => zet(regels.map((x) => x.id === r.id ? { ...x, emoji: EMOJIS[(EMOJIS.indexOf(x.emoji) + 1) % EMOJIS.length]! } : x))}>{r.emoji}</button>
              <input value={r.tekst} aria-label={`Regel ${i + 1}`} onChange={(e) => zet(regels.map((x) => x.id === r.id ? { ...x, tekst: e.target.value } : x))}
                className="sb-selectable min-w-0 flex-1 rounded-lg border bg-background px-2 py-1.5 text-base outline-none focus:ring-2 focus:ring-ring sm:text-sm" />
              <button aria-label="Verwijder regel" onClick={() => zet(regels.filter((x) => x.id !== r.id))} className="rounded-lg p-2 text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <button onClick={() => zet([...regels, { id: `r${Date.now()}`, emoji: "✅", tekst: "", aan: true }])}
          className="flex items-center justify-center gap-1 rounded-lg border-2 border-dashed py-2 text-sm font-semibold text-muted-foreground hover:border-primary hover:text-primary"><Plus className="h-4 w-4" /> Regel toevoegen</button>
        <button onClick={() => setEdit(false)} className="rounded-lg bg-primary py-2 text-sm font-bold text-primary-foreground"><Check className="mr-1 inline h-4 w-4" />Klaar</button>
      </div>
    );
  }

  const zichtbaar = regels.filter((r) => r.aan && r.tekst.trim());
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      {focus ? (
        <button onClick={() => update({ focus: null })} className="sb-pop flex flex-1 flex-col items-center justify-center rounded-2xl bg-accent/10 p-4 text-center">
          <span className="text-xs font-bold uppercase tracking-wide text-accent">Afspraak van vandaag</span>
          <span className="text-[clamp(3rem,25cqmin,10rem)] leading-none">{focus.emoji}</span>
          <span className="mt-2 text-[clamp(1.4rem,9cqmin,4rem)] font-black leading-tight text-foreground">{focus.tekst}</span>
        </button>
      ) : (
        <ol className="flex min-h-0 flex-1 flex-col justify-center gap-[clamp(0.25rem,2cqh,1rem)] overflow-auto">
          {zichtbaar.map((r) => (
            <li key={r.id} className="group flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-[clamp(0.25rem,1.5cqh,1rem)]">
              <span className="text-[clamp(1.4rem,7cqmin,3.5rem)] leading-none">{r.emoji}</span>
              <span className="flex-1 text-[clamp(1rem,5cqmin,2.6rem)] font-bold leading-tight text-foreground">{r.tekst}</span>
              <button aria-label="Uitlichten" onClick={() => update({ focus: r.id })} className="rounded-lg p-1.5 text-muted-foreground opacity-40 hover:bg-card hover:text-accent group-hover:opacity-100"><Star className="h-4 w-4" /></button>
            </li>
          ))}
          {!zichtbaar.length && <p className="text-center text-muted-foreground">Nog geen regels. Tik op Bewerken.</p>}
        </ol>
      )}
      <button onClick={() => setEdit(true)} className="mx-auto flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground"><Pencil className="h-3 w-3" /> Bewerken</button>
    </div>
  );
}
