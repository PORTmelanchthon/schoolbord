import { createContext, useContext, useEffect, useState } from "react";

/**
 * Eén plek voor instellingen: het tandwiel in de titelbalk van elk widget.
 * Widgets die hun instellingen in het widget zelf tonen (namenlijst, lesdoelen …)
 * lezen hier of het tandwiel aan staat. Buiten een widgetframe (tests) valt het terug op lokale state.
 */
type Ctx = { open: boolean; set: (v: boolean) => void; /** Groot venster openen; ontbreekt als het al groot is. */ groot?: (() => void) | undefined };
export const InstellenContext = createContext<Ctx | null>(null);

export function useInstellen(startOpen = false): [boolean, (v: boolean) => void] {
  const ctx = useContext(InstellenContext);
  const [local, setLocal] = useState(startOpen);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (ctx && startOpen) ctx.set(true); }, []);
  return ctx ? [ctx.open, ctx.set] : [local, setLocal];
}

/** Vaste opmaak voor instellingen: kopje + inhoud. */
export function InstelGroep({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titel}</h3>
      {children}
    </section>
  );
}

/** Vaste keuzeknoppen (één actief), gelijk in elk widget. */
export function Keuze<T extends string | number | boolean>({ value, opties, onChange, kolommen }: { value: T; opties: readonly (readonly [T, string])[]; onChange: (v: T) => void; kolommen?: number }) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${kolommen ?? Math.min(opties.length, 4)}, minmax(0, 1fr))` }}>
      {opties.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => onChange(k)}
          className={"h-11 rounded-lg border-2 px-2 text-sm font-semibold transition " + (value === k ? "border-primary bg-primary/10 text-primary" : "border-transparent bg-muted text-foreground hover:bg-muted/70")}>
          {l}
        </button>
      ))}
    </div>
  );
}
