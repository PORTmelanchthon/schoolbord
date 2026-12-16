import { useCallback, useEffect, useRef, useState } from "react";
import { Music, Piano, ChevronDown, RotateCcw, Volume2, VolumeX, Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { WidgetProps } from "../registry";
import { speelToon } from "../audio";
import { gClef, fClef, noteheadWhole, sharp, flat } from "../data/muziekglyphs";
import {
  NIVEAUS,
  niveau,
  nieuweNoot,
  knoppen,
  naam,
  balkPlek,
  bereik,
  hulplijnen,
  frequentie,
  LETTERS,
  type Noot,
  type Sleutel,
  type Teken,
} from "../muziek";

export const muziekDefaults = () => ({
  tab: "noten",
  niveau: "basis-g",
  hulplijnen: 1,
  zeldzaam: true,
  geluid: true,
  goed: 0,
  fout: 0,
  pianoMol: false,
  pianoNamen: true,
});

const TABS = [
  ["noten", "Noten lezen", Music],
  ["piano", "Piano", Piano],
] as const;
const GOED = "#15803D",
  FOUT = "#DC2626";

export function Muziek({ data, update }: WidgetProps) {
  const tab: string = data.tab === "piano" ? "piano" : "noten";
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} className="mz-widget @container flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-1.5 border-b bg-card px-2 py-1.5">
        <div
          role="tablist"
          aria-label="Muziek"
          className="flex shrink-0 items-center gap-0.5 rounded-full bg-muted p-1"
        >
          {TABS.map(([id, label, Icoon]) => {
            const aan = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={aan}
                tabIndex={aan ? 0 : -1}
                title={label}
                aria-label={label}
                onClick={() => update({ tab: id })}
                className={cn(
                  "flex h-[max(2.25rem,2.2em)] min-w-10 items-center justify-center gap-1.5 rounded-full px-2.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  aan
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
                style={{ fontSize: "clamp(13px,1.4cqi,24px)" }}
              >
                <Icoon className="size-[1.15em] shrink-0" aria-hidden />
                <span
                  className={cn(
                    "hidden whitespace-nowrap",
                    aan ? "@[26rem]:inline" : "@[40rem]:inline",
                  )}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex min-w-0 items-center gap-1.5">
          {tab === "noten" ? (
            <NiveauKiezer data={data} update={update} />
          ) : (
            <PianoOpties data={data} update={update} />
          )}
          <button
            type="button"
            onClick={() => update({ geluid: data.geluid === false })}
            aria-pressed={data.geluid !== false}
            title={data.geluid === false ? "Geluid aan" : "Geluid uit"}
            aria-label={data.geluid === false ? "Geluid aan" : "Geluid uit"}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
          >
            {data.geluid === false ? (
              <VolumeX className="h-5 w-5" />
            ) : (
              <Volume2 className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
      {tab === "noten" ? <NotenLezen data={data} update={update} /> : <PianoTab data={data} />}
    </div>
  );
}

type Sub = { data: WidgetProps["data"]; update: WidgetProps["update"] };

function NiveauKiezer({ data, update }: Sub) {
  const nv = niveau(data.niveau);
  const [open, setOpen] = useState(false);
  const hl = typeof data.hulplijnen === "number" ? data.hulplijnen : 1;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-[max(2.5rem,2.3em)] min-w-0 items-center gap-1.5 rounded-full bg-secondary px-3 font-semibold text-secondary-foreground hover:bg-secondary/80"
          style={{ fontSize: "clamp(13px,1.4cqi,24px)" }}
          aria-label={`Niveau: ${nv.naam}`}
        >
          <span className="truncate">{nv.naam}</span>
          <ChevronDown className="h-4 w-4 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,90vw)] p-2">
        <div className="grid gap-1">
          {NIVEAUS.map((n) => {
            const aan = n.id === nv.id;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  update({ niveau: n.id, goed: 0, fout: 0 });
                  setOpen(false);
                }}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors",
                  aan
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:bg-muted",
                )}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/5 text-xs font-extrabold">
                  {n.sleutels.map((s) => s.toUpperCase()).join("+")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{n.naam}</span>
                  <span
                    className={cn("block text-xs", aan ? "opacity-85" : "text-muted-foreground")}
                  >
                    {n.uitleg}
                  </span>
                </span>
                {aan && <Check className="h-5 w-5 shrink-0" />}
              </button>
            );
          })}
        </div>
        <div className="mt-2 border-t pt-2">
          <p className="mb-1 px-1 text-xs font-semibold text-muted-foreground">
            Hoe ver buiten de notenbalk?
          </p>
          <div className="grid grid-cols-3 gap-1">
            {[
              [0, "Geen hulplijnen"],
              [1, "1 hulplijn"],
              [2, "2 hulplijnen"],
            ].map(([w, l]) => (
              <button
                key={w}
                type="button"
                onClick={() => update({ hulplijnen: w })}
                className={cn(
                  "h-10 rounded-lg border text-sm font-semibold",
                  hl === w
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:bg-muted",
                )}
              >
                {l}
              </button>
            ))}
          </div>
          {nv.tekens && (
            <button
              type="button"
              role="switch"
              aria-checked={data.zeldzaam !== false}
              onClick={() => update({ zeldzaam: data.zeldzaam === false })}
              className="mt-1.5 flex min-h-10 w-full items-center gap-2 rounded-lg px-1 text-left text-sm"
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded border-2",
                  data.zeldzaam !== false
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-muted-foreground/50",
                )}
              >
                {data.zeldzaam !== false && <Check className="h-3.5 w-3.5" />}
              </span>
              Ook Eis, Bis, Ces en Fes vragen
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ------------------------------------------------------------------ notenbalk */

const SP = 250; // notenbalkafstand in Bravura-eenheden
const y = (plek: number) => -plek * (SP / 2);
const LIJN = 30;

function Notenbalk({
  noot,
  sleutel,
  kleur,
  label,
  onKlik,
  className,
  hulp = 2,
}: {
  hulp?: number;
  noot: Noot | null;
  sleutel: Sleutel;
  kleur?: string | undefined;
  label?: string | undefined;
  onKlik?: () => void;
  className?: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [verhouding, setVerhouding] = useState(2);
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const o = new ResizeObserver(([e]) => {
      const r = e?.contentRect;
      if (r && r.width > 0 && r.height > 0) setVerhouding(r.width / r.height);
    });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const [lo, hi] = bereik(hulp);
  const top = Math.max(hi + 2.5, 12),
    onder = Math.min(lo - 2.5, -4.5);
  const H = (top - onder) * (SP / 2);
  const W = Math.round(Math.max(3600, Math.min(24000, H * verhouding)));
  // Rechts van de noot moet ruimte blijven voor het antwoord (bv. "Bes").
  const X = Math.round(Math.max(1350, Math.min(1000 + (W - 1000) * 0.42, W - 2200)));
  const plek = noot ? balkPlek(noot) : 4;
  const inkt = "var(--mz-inkt)";
  return (
    <svg
      ref={svg}
      viewBox={`0 ${y(top)} ${W} ${H}`}
      className={cn("block h-full w-full", className)}
      role="img"
      aria-label={noot ? `Noot op de ${sleutel === "g" ? "G" : "F"}-sleutel` : "Notenbalk"}
    >
      {[0, 2, 4, 6, 8].map((p) => (
        <rect
          key={p}
          x={120}
          y={y(p) - LIJN / 2}
          width={W - 240}
          height={LIJN}
          rx={LIJN / 2}
          fill={inkt}
        />
      ))}
      <rect x={120} y={y(8) - LIJN / 2} width={40} height={1000 + LIJN} fill={inkt} />
      <rect x={W - 160} y={y(8) - LIJN / 2} width={40} height={1000 + LIJN} fill={inkt} />
      <path
        d={sleutel === "g" ? gClef : fClef}
        transform={`translate(330 ${y(sleutel === "g" ? 2 : 6)}) scale(1 -1)`}
        fill={inkt}
      />
      {noot && (
        <g
          key={`${naam(noot)}${noot.octaaf}${noot.sleutel}`}
          className={cn("mz-noot", onKlik && "cursor-pointer")}
          onClick={onKlik}
          style={{ color: kleur ?? inkt }}
        >
          <rect x={X - 700} y={y(plek) - 600} width={1400} height={1200} fill="transparent" />
          {hulplijnen(plek).map((p) => (
            <rect
              key={p}
              x={X - 110}
              y={y(p) - 20}
              width={422 + 220}
              height={40}
              rx={20}
              fill={inkt}
            />
          ))}
          {noot.teken !== 0 && (
            <path
              d={noot.teken === 1 ? sharp : flat}
              transform={`translate(${X - (noot.teken === 1 ? 330 : 300)} ${y(plek)}) scale(1 -1)`}
              fill="currentColor"
            />
          )}
          <path
            d={noteheadWhole}
            transform={`translate(${X} ${y(plek)}) scale(1 -1)`}
            fill="currentColor"
          />
          {label && (
            <text
              x={X + 720}
              y={y(plek) + 200}
              fontSize={600}
              fontWeight={800}
              fill="currentColor"
              className="mz-label"
            >
              {label}
            </text>
          )}
        </g>
      )}
    </svg>
  );
}

/* --------------------------------------------------------------- noten lezen */

function NotenLezen({ data, update }: Sub) {
  const opties = {
    niveau: String(data.niveau ?? "basis-g"),
    hulplijnen: typeof data.hulplijnen === "number" ? data.hulplijnen : 1,
    zeldzaam: data.zeldzaam !== false,
  };
  const [noot, setNoot] = useState<Noot>(() => nieuweNoot(opties, null));
  const [antwoord, setAntwoord] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const geluid = data.geluid !== false;
  const goed = Number(data.goed) || 0,
    fout = Number(data.fout) || 0;
  const sleutel = `${opties.niveau}|${opties.hulplijnen}|${opties.zeldzaam}`;

  const volgende = useCallback(
    (vorige: Noot | null) => {
      clearTimeout(timer.current);
      setAntwoord(null);
      setNoot(nieuweNoot(opties, vorige));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sleutel],
  );

  const eerste = useRef(true);
  useEffect(() => {
    if (eerste.current) {
      eerste.current = false;
      return;
    }
    volgende(null);
  }, [volgende]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const juist = naam(noot);
  const kies = (n: string) => {
    if (antwoord) {
      if (antwoord !== juist) volgende(noot);
      return;
    }
    const ok = n === juist;
    setAntwoord(n);
    if (geluid) speelToon(frequentie(noot));
    update(ok ? { goed: goed + 1 } : { fout: fout + 1 });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => volgende(noot), ok ? 900 : 2600);
  };

  const { rijen } = knoppen(opties);
  const totaal = goed + fout;
  const status = antwoord ? (antwoord === juist ? "goed" : "fout") : null;
  const kleur = status === "goed" ? GOED : status === "fout" ? FOUT : undefined;

  return (
    <div className="min-h-0 flex-1" style={{ containerType: "size" }}>
      <div
        className={cn(
          "mz-oefen grid h-full gap-[clamp(8px,1.6cqmin,24px)] p-[clamp(8px,1.6cqmin,24px)]",
          rijen.length > 1 && "mz-expert",
        )}
      >
        <div className="mz-balk relative min-h-0 overflow-hidden rounded-2xl border bg-[var(--mz-papier)]">
          <Notenbalk
            hulp={opties.hulplijnen}
            noot={noot}
            sleutel={noot.sleutel}
            kleur={kleur}
            label={status === "fout" ? juist : undefined}
            onKlik={() => geluid && speelToon(frequentie(noot))}
            className="absolute inset-0 p-[2%]"
          />
          <span
            className="absolute left-3 top-2 rounded-full bg-card/80 px-2 py-0.5 text-xs font-semibold text-muted-foreground"
            style={{ fontSize: "clamp(12px,2.2cqmin,34px)" }}
          >
            Hoe heet deze noot?
          </span>
        </div>
        <div className="mz-score grid min-h-0 gap-[clamp(6px,1.2cqmin,16px)]">
          <Teller label="Goed" waarde={goed} kleur={GOED} actief={status === "goed"} />
          <Teller label="Fout" waarde={fout} kleur={FOUT} actief={status === "fout"} />
          <div className="mz-extra flex min-w-0 flex-col items-stretch justify-center gap-[clamp(4px,1cqmin,12px)]">
            <div
              className="text-center font-semibold text-muted-foreground"
              style={{ fontSize: "clamp(12px,2.6cqmin,36px)" }}
            >
              {totaal ? `${Math.round((goed / totaal) * 100)}% goed` : "\u00a0"}
            </div>
            <button
              type="button"
              onClick={() => {
                update({ goed: 0, fout: 0 });
                volgende(noot);
              }}
              className="flex items-center justify-center gap-2 rounded-xl bg-secondary px-3 font-semibold text-secondary-foreground hover:bg-secondary/80"
              style={{ height: "clamp(36px,6cqmin,96px)", fontSize: "clamp(13px,2.4cqmin,34px)" }}
            >
              <RotateCcw className="h-[1.1em] w-[1.1em]" />
              Opnieuw
            </button>
          </div>
        </div>
        <div
          className="mz-knoppen grid min-h-0 content-center gap-[clamp(4px,1cqmin,12px)]"
          style={{ gridTemplateRows: `repeat(${rijen.length},minmax(0,1fr))` }}
        >
          {rijen.map((rij, r) => (
            <div key={r} className="grid min-h-0 grid-cols-7 gap-[clamp(4px,1cqmin,12px)]">
              {rij.map((k, i) => {
                const isJuist = status && k.naam === juist;
                const isFout = status === "fout" && k.naam === antwoord;
                return (
                  <button
                    key={k.naam}
                    type="button"
                    onClick={() => kies(k.naam)}
                    className={cn(
                      "mz-knop min-h-0 min-w-0 rounded-xl border-2 font-bold transition-[transform,background-color,border-color] active:scale-95",
                      k.teken === 0
                        ? "border-border bg-card text-foreground"
                        : "border-transparent bg-muted text-foreground",
                      !status && "hover:border-primary",
                      isJuist && "!border-[var(--mz-goed)] !bg-[var(--mz-goed)] !text-white",
                      isFout && "!border-[var(--mz-fout)] !bg-[var(--mz-fout)] !text-white",
                      status && !isJuist && !isFout && "opacity-45",
                    )}
                    style={{
                      fontSize:
                        rijen.length > 1
                          ? "clamp(14px,min(3.2cqmin,2.4cqi),40px)"
                          : "clamp(16px,min(5cqmin,3.4cqi),56px)",
                    }}
                  >
                    {k.naam}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Teller({
  label,
  waarde,
  kleur,
  actief,
}: {
  label: string;
  waarde: number;
  kleur: string;
  actief: boolean;
}) {
  return (
    <div
      className={cn(
        "mz-teller flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center rounded-2xl transition-transform",
        actief && "scale-105",
      )}
      style={{
        background: `color-mix(in oklab, ${kleur} 12%, var(--card))`,
        color: kleur,
        boxShadow: actief ? `inset 0 0 0 3px ${kleur}` : undefined,
      }}
    >
      <span
        className="font-bold uppercase tracking-wider"
        style={{ fontSize: "clamp(12px,3cqmin,30px)" }}
      >
        {label}
      </span>
      <span
        key={waarde}
        className={cn("font-extrabold leading-none tabular-nums", actief && "mz-pop")}
        style={{ fontSize: "clamp(28px,min(15cqmin,9cqi),170px)" }}
      >
        {waarde}
      </span>
    </div>
  );
}

/* --------------------------------------------------------------------- piano */

function PianoOpties({ data, update }: Sub) {
  const knop = (aan: boolean) =>
    cn(
      "h-10 shrink-0 rounded-full px-3 font-semibold",
      aan
        ? "bg-primary text-primary-foreground"
        : "bg-secondary text-secondary-foreground hover:bg-secondary/80",
    );
  return (
    <>
      <button
        type="button"
        className={knop(data.pianoNamen !== false)}
        aria-pressed={data.pianoNamen !== false}
        onClick={() => update({ pianoNamen: data.pianoNamen === false })}
        style={{ fontSize: "clamp(13px,1.4cqi,24px)" }}
      >
        Namen
      </button>
      <div
        className="flex shrink-0 rounded-full bg-muted p-1"
        role="group"
        aria-label="Zwarte toetsen als"
      >
        {[
          [false, "♯ Cis"],
          [true, "♭ Des"],
        ].map(([mol, l]) => (
          <button
            key={String(mol)}
            type="button"
            aria-pressed={!!data.pianoMol === mol}
            onClick={() => update({ pianoMol: mol })}
            className={cn(
              "h-8 rounded-full px-2.5 text-sm font-semibold",
              !!data.pianoMol === mol ? "bg-card shadow-sm" : "text-muted-foreground",
            )}
          >
            {l}
          </button>
        ))}
      </div>
    </>
  );
}

const WIT = [0, 1, 2, 3, 4, 5, 6];
const ZWART = new Set([0, 1, 3, 4, 5]); // na C, D, F, G, A volgt een zwarte toets

function GroteBalk({ noot, kleur }: { noot: Noot | null; kleur: string }) {
  // G-balk boven, F-balk onder; centrale C ligt op een hulplijn ertussen.
  const yG = (p: number) => -p * (SP / 2);
  const yF = (p: number) => 750 + (8 - p) * (SP / 2);
  const svg = useRef<SVGSVGElement>(null);
  const [verhouding, setVerhouding] = useState(3);
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const o = new ResizeObserver(([e]) => {
      const r = e?.contentRect;
      if (r && r.width > 0 && r.height > 0) setVerhouding(r.width / r.height);
    });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const top = -1750,
    H = 2450 - top;
  const W = Math.round(Math.max(3600, Math.min(24000, H * verhouding)));
  const X = Math.round(Math.max(1350, Math.min(1000 + (W - 1000) * 0.42, W - 2200)));
  const inkt = "var(--mz-inkt)";
  const plek = noot ? balkPlek(noot) : 0;
  const yN = noot?.sleutel === "f" ? yF : yG;
  const lijn = (yy: number) => (
    <rect
      key={yy}
      x={120}
      y={yy - LIJN / 2}
      width={W - 240}
      height={LIJN}
      rx={LIJN / 2}
      fill={inkt}
    />
  );
  return (
    <svg
      ref={svg}
      viewBox={`0 ${top} ${W} ${H}`}
      className="absolute inset-0 block h-full w-full p-[2%]"
      role="img"
      aria-label="Notenbalk met G- en F-sleutel"
    >
      {[0, 2, 4, 6, 8].map((p) => lijn(yG(p)))}
      {[0, 2, 4, 6, 8].map((p) => lijn(yF(p)))}
      <rect x={120} y={yG(8) - LIJN / 2} width={50} height={yF(0) - yG(8) + LIJN} fill={inkt} />
      <rect x={W - 160} y={yG(8) - LIJN / 2} width={40} height={1000 + LIJN} fill={inkt} />
      <rect x={W - 160} y={yF(8) - LIJN / 2} width={40} height={1000 + LIJN} fill={inkt} />
      <path d={gClef} transform={`translate(330 ${yG(2)}) scale(1 -1)`} fill={inkt} />
      <path d={fClef} transform={`translate(330 ${yF(6)}) scale(1 -1)`} fill={inkt} />
      {noot && (
        <g key={`${naam(noot)}${noot.octaaf}`} className="mz-noot" style={{ color: kleur }}>
          {hulplijnen(plek).map((p) => (
            <rect
              key={p}
              x={X - 110}
              y={yN(p) - 20}
              width={422 + 220}
              height={40}
              rx={20}
              fill={inkt}
            />
          ))}
          {noot.teken !== 0 && (
            <path
              d={noot.teken === 1 ? sharp : flat}
              transform={`translate(${X - (noot.teken === 1 ? 330 : 300)} ${yN(plek)}) scale(1 -1)`}
              fill="currentColor"
            />
          )}
          <path
            d={noteheadWhole}
            transform={`translate(${X} ${yN(plek)}) scale(1 -1)`}
            fill="currentColor"
          />
          <text
            x={X + 720}
            y={yN(plek) + 200}
            fontSize={600}
            fontWeight={800}
            fill="currentColor"
            className="mz-label"
          >
            {naam(noot)}
          </text>
        </g>
      )}
    </svg>
  );
}

const OCTAVEN: Record<number, number[]> = { 1: [4], 2: [3, 4], 3: [3, 4, 5] };

function PianoTab({ data }: { data: WidgetProps["data"] }) {
  const [noot, setNoot] = useState<Noot | null>(null);
  const mol = !!data.pianoMol,
    namen = data.pianoNamen !== false,
    geluid = data.geluid !== false;
  const klavier = useRef<HTMLDivElement>(null);
  const [breedte, setBreedte] = useState(1200);
  useEffect(() => {
    const el = klavier.current;
    if (!el) return;
    const o = new ResizeObserver(([e]) => {
      if (e && e.contentRect.width > 0) setBreedte(e.contentRect.width);
    });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  // Smalle widgets en telefoons: minder octaven rond de centrale C, zodat de toetsen te raken zijn.
  const octaven = OCTAVEN[breedte < 560 ? 1 : breedte < 1000 ? 2 : 3]!;
  const toetsen = [
    ...octaven.flatMap((o) => WIT.map((l) => ({ l, o }))),
    { l: 0, o: octaven[octaven.length - 1]! + 1 },
  ];
  const witBreed = breedte / toetsen.length;
  const zwartNamen = namen && witBreed * 0.62 >= 30;
  const witNamen = namen && witBreed >= 18;
  const druk = (letter: number, octaaf: number, zwart: boolean) => {
    const n0 = zwart
      ? mol
        ? {
            letter: (letter + 1) % 7,
            octaaf: letter === 6 ? octaaf + 1 : octaaf,
            teken: -1 as Teken,
          }
        : { letter, octaaf, teken: 1 as Teken }
      : { letter, octaaf, teken: 0 as Teken };
    const sleutel: Sleutel = n0.octaaf * 7 + n0.letter >= 4 * 7 ? "g" : "f";
    const n: Noot = { ...n0, sleutel };
    setNoot(n);
    if (geluid) speelToon(frequentie(n));
  };
  // Aanwijzen/tikken speelt bij pointerdown; toetsenbord (Enter/spatie) geeft een click met detail 0.
  const bediening = (l: number, o: number, zwart: boolean) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      druk(l, o, zwart);
    },
    onClick: (e: React.MouseEvent) => {
      if (e.detail === 0) druk(l, o, zwart);
    },
  });
  const isAan = (l: number, o: number, zwart: boolean) => {
    if (!noot) return false;
    const m = 12 * (o + 1) + [0, 2, 4, 5, 7, 9, 11][l]! + (zwart ? 1 : 0);
    return m === 12 * (noot.octaaf + 1) + [0, 2, 4, 5, 7, 9, 11][noot.letter]! + noot.teken;
  };
  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-[clamp(8px,1.6cqmin,24px)] p-[clamp(8px,1.6cqmin,24px)]"
      style={{ containerType: "size" }}
    >
      <div className="relative min-h-0 flex-[1.7] overflow-hidden rounded-2xl border bg-[var(--mz-papier)]">
        <GroteBalk noot={noot} kleur="var(--primary)" />
        {!noot && (
          <span
            className="absolute inset-x-0 bottom-2 text-center font-semibold text-muted-foreground"
            style={{ fontSize: "clamp(12px,2.4cqmin,32px)" }}
          >
            Tik op een toets: je hoort hem en ziet hem op de balk
          </span>
        )}
      </div>
      <div
        ref={klavier}
        className="relative min-h-0 flex-1 select-none"
        style={{ touchAction: "manipulation" }}
      >
        <div className="flex h-full gap-[0.35%]">
          {toetsen.map(({ l, o }) => {
            const aan = isAan(l, o, false);
            const middenC = l === 0 && o === 4;
            return (
              <button
                key={`${l}${o}`}
                type="button"
                {...bediening(l, o, false)}
                aria-label={middenC ? "C, centrale C" : `${LETTERS[l]}${o}`}
                className={cn(
                  "relative flex min-w-0 flex-1 flex-col items-center justify-end gap-[0.2em] rounded-b-lg border border-slate-300 pb-[4%] font-bold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
                  aan
                    ? "bg-primary text-primary-foreground"
                    : "bg-white text-slate-500 hover:bg-slate-50",
                )}
                style={{
                  fontSize: "clamp(10px,min(3cqmin,1.8cqi),34px)",
                  boxShadow: "inset 0 -6px 0 rgba(0,0,0,.06)",
                }}
              >
                {middenC && (
                  <span
                    aria-hidden
                    className={cn(
                      "h-[0.45em] w-[0.45em] rounded-full",
                      aan ? "bg-primary-foreground" : "bg-primary",
                    )}
                  />
                )}
                {witNamen && LETTERS[l]}
              </button>
            );
          })}
        </div>
        {toetsen.map(({ l, o }, i) => {
          if (!ZWART.has(l) || i === toetsen.length - 1) return null;
          const aan = isAan(l, o, true);
          const breed = 100 / toetsen.length;
          const n = mol ? naam({ letter: (l + 1) % 7, teken: -1 }) : naam({ letter: l, teken: 1 });
          return (
            <button
              key={`z${l}${o}`}
              type="button"
              {...bediening(l, o, true)}
              aria-label={n}
              className={cn(
                "absolute top-0 flex h-[60%] items-end justify-center rounded-b-md pb-[2%] font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
                aan
                  ? "bg-primary text-primary-foreground"
                  : "bg-slate-900 text-white/80 hover:bg-slate-700",
              )}
              style={{
                left: `${(i + 1) * breed - breed * 0.31}%`,
                width: `${breed * 0.62}%`,
                fontSize: "clamp(9px,min(2.6cqmin,1.35cqi),26px)",
              }}
            >
              {zwartNamen && n}
            </button>
          );
        })}
      </div>
    </div>
  );
}
