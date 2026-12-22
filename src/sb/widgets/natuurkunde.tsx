import { useState } from "react";
import { ArrowLeft, Scale, Zap, Lightbulb, Waves, Rocket, Atom, FlaskConical, Beaker } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimationScreen } from "../components/AnimationScreen";
import { PROEVEN, ONDERWERPEN, type Proef, type Vak } from "../natuurkunde";

const ICONEN = { krachten: Scale, beweging: Rocket, elektriciteit: Zap, licht: Lightbulb, golven: Waves, atomen: Atom, reacties: FlaskConical, stoffen: Beaker } as const;

/** Natuurkunde: rustige tegels, daarna de proef groot in de widget. */
export function Natuurkunde() { return <Proeven vak="natuurkunde" />; }
export function Scheikunde() { return <Proeven vak="scheikunde" />; }

function Proeven({ vak }: { vak: Vak }) {
  const [keuze, setKeuze] = useState<Proef | null>(null);
  const [laden, setLaden] = useState(true);
  if (keuze) {
    return (
      <div className="flex h-full min-h-0 flex-col"><AnimationScreen title={keuze.naam} kop={(groot) => <>
          {!groot && <Button variant="secondary" className="h-11 shrink-0 gap-1" aria-label="Alle proeven" title="Alle proeven" onClick={() => setKeuze(null)}><ArrowLeft className="h-5 w-5" /><span className="hidden @[36rem]:inline">Alle proeven</span></Button>}
          <span className="min-w-0 truncate px-1 font-semibold" style={{ fontSize: "clamp(14px,1.6cqi,20px)" }}>{keuze.naam}</span>
        </>}>
        <div className="relative min-h-64 w-full flex-1 overflow-hidden bg-background">
          {laden && <div className="absolute inset-0 z-10 flex items-center justify-center text-muted-foreground">Proef laden…</div>}
          <iframe key={keuze.id} src={keuze.url} title={keuze.naam} className="absolute inset-0 h-full w-full border-0 bg-background" onLoad={() => setLaden(false)} allow="fullscreen" allowFullScreen />
          {!keuze.eigen && <a href="https://phet.colorado.edu/nl/" target="_blank" rel="noreferrer"
            className="absolute bottom-1 left-1 z-20 rounded bg-card/85 px-1.5 py-0.5 text-[10px] text-muted-foreground">
            PhET, University of Colorado Boulder (CC BY 4.0)
          </a>}
        </div>
      </AnimationScreen></div>
    );
  }
  return (
    <div className="nsk-menu h-full overflow-y-auto p-3">
      {ONDERWERPEN[vak].map((o) => {
        const Icon = ICONEN[o.id];
        return (
          <section key={o.id} className="mb-3 last:mb-0">
            <h3 className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"><span className="h-px flex-1 bg-border" />{o.naam}<span className="h-px flex-1 bg-border" /></h3>
            <div className="grid grid-cols-2 gap-1.5 @[520px]:grid-cols-3">
              {PROEVEN[vak].filter((p) => p.onderwerp === o.id).map((p) => (
                <Button key={p.id} variant="ghost" onClick={() => { setKeuze(p); setLaden(true); }}
                  className="nsk-knop w-full justify-start gap-2 rounded-xl border bg-card p-2 text-left hover:border-primary">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.naam}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{p.eigen ? "Schoolbord" : "PhET"}</span>
                  </span>
                </Button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
