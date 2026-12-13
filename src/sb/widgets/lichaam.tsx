import { useEffect, useMemo, useRef, useState } from "react";
import { Eye, Minus, Plus, RotateCw, Search, X } from "lucide-react";
import type { WidgetProps } from "../registry";
import { ONTBREKEND, ONTBREKEND_VROUW, STELSELS, deelKleur, uitlegVoor } from "../data/lichaam";
import {
  laadIndex,
  type AnatomieIndex,
  type Aanzicht,
  type Deel,
  type Lichaam3D,
  type Model,
} from "../lichaam3d";
import { cn } from "@/lib/utils";

/** Standaard aan per model. Bij Vrouw geen skelet: dat is onvolledig (geen schedel, ribben, armen). */
const STANDAARD: Record<Model, string[]> = {
  man: ["skelet", "hart", "ademhaling", "vertering", "uitscheiding"],
  vrouw: ["hart", "ademhaling", "vertering", "uitscheiding", "voortplanting"],
};

export const lichaamDefaults = () => ({
  model: "man",
  stelsels: [...STANDAARD.man],
  orgaan: null,
  deel: null,
  alleen: false,
  uit: 0,
  draai: false,
});

const sleutel = (d: Pick<Deel, "stelsel" | "o">) => `${d.stelsel}:${d.o}`;

export function Lichaam({ data, update }: WidgetProps) {
  const host = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const boven = useRef<HTMLDivElement>(null);
  const onder = useRef<HTMLDivElement>(null);
  const viewer = useRef<Lichaam3D | null>(null);
  const [index, setIndex] = useState<AnatomieIndex | null>(null);
  const [laden, setLaden] = useState<Set<string>>(new Set());
  const [fout, setFout] = useState("");
  const [zoek, setZoek] = useState("");
  const [zoekOpen, setZoekOpen] = useState(false);
  const [uitLokaal, setUitLokaal] = useState<number | null>(null);

  const stelsels: string[] = Array.isArray(data.stelsels) ? data.stelsels : [];
  const orgaan: string | null = typeof data.orgaan === "string" ? data.orgaan : null;
  const alleen = data.alleen === true && !!orgaan;
  const uit = uitLokaal ?? (typeof data.uit === "number" ? data.uit : 0);
  const draai = data.draai === true;
  const model: Model = data.model === "vrouw" ? "vrouw" : "man";

  const gekozen = useMemo(() => {
    if (!index || !orgaan) return [] as number[];
    return index.delen.filter((d) => sleutel(d) === orgaan).map((d) => d.i);
  }, [index, orgaan]);
  const getikt = useMemo(
    () => index?.delen.find((d) => d.id === data.deel && sleutel(d) === orgaan),
    [index, data.deel, orgaan, gekozen],
  );

  // Index en viewer starten
  useEffect(() => {
    let stop = false;
    setIndex(null);
    setFout("");
    laadIndex(model)
      .then((i) => {
        if (!stop) setIndex(i);
      })
      .catch((e) => setFout(e instanceof Error ? e.message : "Laden mislukt."));
    return () => {
      stop = true;
    };
  }, [model]);
  useEffect(() => {
    if (!index || !host.current) return;
    let stop = false;
    (async () => {
      const THREE = await import("three");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      const { Lichaam3D } = await import("../lichaam3d");
      if (stop || !host.current) return;
      try {
        const v = new Lichaam3D(THREE, OrbitControls as never, host.current, index);
        v.onFout = setFout;
        viewer.current = v;
        setLaden(new Set()); // forceer render zodat de toestand doorgezet wordt
      } catch {
        setFout("Deze browser kan geen 3D tonen (WebGL staat uit).");
      }
    })();
    return () => {
      stop = true;
      viewer.current?.opruimen();
      viewer.current = null;
    };
  }, [index]);

  // Toestand doorgeven en stelsels laden
  const nodig = useMemo(() => {
    const s = new Set(stelsels);
    if (index && orgaan) s.add(orgaan.split(":")[0]!);
    return [...s];
  }, [stelsels, orgaan, index]);
  useEffect(() => {
    const v = viewer.current;
    if (!v) return;
    v.zetToestand({ zichtbaar: new Set(stelsels), gekozen: new Set(gekozen), alleen, uit, draai });
    for (const s of nodig) {
      if (v.geladen(s)) continue;
      setLaden((l) => new Set(l).add(s));
      v.laad(s).finally(() =>
        setLaden((l) => {
          const n = new Set(l);
          n.delete(s);
          return n;
        }),
      );
    }
  }, [stelsels, gekozen, alleen, uit, draai, nodig, viewer.current]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tikken op het model
  useEffect(() => {
    const v = viewer.current;
    if (!v) return;
    v.onTik = (d) => {
      if (!d) {
        if (!alleen) update({ orgaan: null, deel: null });
        return;
      }
      update({ orgaan: sleutel(d), deel: d.id });
    };
    v.onFrame = () => {
      const el = label.current;
      if (!el) return;
      if (!gekozen.length) {
        el.style.opacity = "0";
        return;
      }
      const p = getikt ? v.positie(getikt.i) : v.midden(gekozen),
        s = v.scherm(p);
      if (!s) {
        el.style.opacity = "0";
        return;
      }
      el.style.opacity = "1";
      el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px)`;
    };
  }, [viewer.current, alleen, gekozen, getikt, update]); // eslint-disable-line react-hooks/exhaustive-deps

  // Na het uit elkaar schuiven de camera opnieuw passend maken (na de animatie).
  const opgeslagenUit = typeof data.uit === "number" ? data.uit : 0;
  const eersteUit = useRef(true);
  useEffect(() => {
    if (eersteUit.current) {
      eersteUit.current = false;
      return;
    }
    const t = setTimeout(() => viewer.current?.pas(alleen ? gekozen : undefined), 700);
    return () => clearTimeout(t);
  }, [opgeslagenUit]); // eslint-disable-line react-hooks/exhaustive-deps

  // Knoppenbalken meten, zodat het model ertussen past
  useEffect(() => {
    const v = viewer.current;
    if (!v || !boven.current || !onder.current) return;
    const meet = () => {
      v.marges = {
        boven: (boven.current?.offsetHeight ?? 0) + 12,
        onder: (onder.current?.offsetHeight ?? 0) + 12,
      };
    };
    meet();
    const ro = new ResizeObserver(meet);
    ro.observe(boven.current);
    ro.observe(onder.current);
    return () => ro.disconnect();
  }, [viewer.current]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bij "Alleen dit" inzoomen op het orgaan, bij terug weer op alles
  const vorigAlleen = useRef(alleen);
  useEffect(() => {
    const v = viewer.current;
    if (!v || vorigAlleen.current === alleen) return;
    vorigAlleen.current = alleen;
    const t = setTimeout(() => v.pas(alleen ? gekozen : undefined), 30);
    return () => clearTimeout(t);
  }, [alleen, gekozen]);

  const zetStelsel = (id: string) => {
    const aan = stelsels.includes(id);
    const nieuw = aan ? stelsels.filter((s) => s !== id) : [...stelsels, id];
    const patch: Record<string, unknown> = { stelsels: nieuw };
    if (aan && orgaan?.startsWith(id + ":") && !alleen) {
      patch["orgaan"] = null;
      patch["deel"] = null;
    }
    update(patch);
  };

  const organen = useMemo(() => {
    if (!index) return [] as { k: string; o: string; s: string }[];
    const m = new Map<string, { k: string; o: string; s: string }>();
    for (const d of index.delen) {
      const k = sleutel(d);
      if (!m.has(k)) m.set(k, { k, o: d.o, s: d.stelsel });
    }
    return [...m.values()].sort((a, b) => a.o.localeCompare(b.o, "nl"));
  }, [index]);
  const treffers = useMemo(() => {
    const q = zoek.trim().toLowerCase();
    if (!q || !index) return [];
    const extra = (k: string) =>
      index.delen.some((d) => sleutel(d) === k && (d.d ?? "").toLowerCase().includes(q));
    return organen
      .filter((o) => o.o.toLowerCase().includes(q) || extra(o.k))
      .sort(
        (a, b) =>
          Number(!a.o.toLowerCase().startsWith(q)) - Number(!b.o.toLowerCase().startsWith(q)),
      )
      .slice(0, 7);
  }, [zoek, organen, index]);
  const ontbreekt = useMemo(() => {
    const q = zoek.trim().toLowerCase();
    if (q.length < 3) return [] as [string, string][];
    return Object.entries(model === "vrouw" ? ONTBREKEND_VROUW : ONTBREKEND).filter(([k]) =>
      k.toLowerCase().startsWith(q),
    );
  }, [zoek, model]);
  const kiesOrgaan = (k: string) => {
    const st = k.split(":")[0]!;
    update({
      orgaan: k,
      deel: null,
      alleen: false,
      stelsels: stelsels.includes(st) ? stelsels : [...stelsels, st],
    });
    setZoek("");
    setZoekOpen(false);
    setTimeout(() => {
      const v = viewer.current;
      if (v && index)
        v.pas(
          index.delen.filter((d) => sleutel(d) === k).map((d) => d.i),
          undefined,
          2.4,
        );
    }, 400);
  };

  const bewaarUit = () => {
    if (uitLokaal === null) return;
    update({ uit: uitLokaal });
    setUitLokaal(null);
  };

  const stelselNaam = (id: string) => STELSELS.find((s) => s.id === id)?.naam ?? id;
  const keuze = orgaan && gekozen.length ? index!.delen[gekozen[0]!]! : null;
  const titel = keuze?.o ?? "";
  const detail = getikt
    ? [getikt.d, getikt.z && `${getikt.z} in het lichaam`].filter(Boolean).join(", ")
    : "";
  const bezig = laden.size > 0;
  const mb = index
    ? index.stelsels.filter((s) => laden.has(s.id)).reduce((n, s) => n + s.gz, 0) / 1e6
    : 0;

  return (
    <div
      className="sb-lichaam relative h-full w-full overflow-hidden"
      style={{ containerType: "size" }}
    >
      <div
        ref={host}
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse at 50% 40%, #FFFFFF 0%, #EEF1F4 70%)" }}
      />

      {/* Label bij de keuze */}
      <div
        ref={label}
        className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity"
        style={{ willChange: "transform" }}
      >
        <div
          className="-translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap rounded-full bg-foreground px-3 py-1 font-semibold text-background shadow-lg"
          style={{ fontSize: "clamp(13px, 2.6cqmin, 26px)" }}
        >
          {titel}
        </div>
        <div className="absolute left-0 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow" />
      </div>

      {/* Stelsels */}
      <div
        ref={boven}
        className="pointer-events-none absolute inset-x-2 top-2 flex items-start gap-2"
      >
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <div className="sb-tool-scroll pointer-events-auto flex min-w-0 max-w-full flex-wrap gap-1.5 @max-[600px]:flex-nowrap @max-[600px]:overflow-x-auto @max-[600px]:pb-1">
            {STELSELS.filter((s) =>
              index ? index.stelsels.some((x) => x.id === s.id) : s.id !== "zwangerschap",
            ).map((s) => {
              const aan = stelsels.includes(s.id);
              return (
                <button
                  key={s.id}
                  onClick={() => zetStelsel(s.id)}
                  aria-pressed={aan}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-2.5 font-semibold shadow-sm transition !min-h-0",
                    aan
                      ? "border-transparent bg-card text-foreground ring-2 ring-primary/70"
                      : "border-border/70 bg-card/80 text-muted-foreground hover:bg-card",
                  )}
                  style={{
                    fontSize: "clamp(12px, 2.1cqmin, 22px)",
                    height: "clamp(42px, 5.6cqmin, 56px)",
                  }}
                >
                  <span
                    className={cn(
                      "h-3 w-3 shrink-0 rounded-full",
                      laden.has(s.id) && "animate-pulse",
                    )}
                    style={{
                      background:
                        s.id === "bloedvaten"
                          ? "linear-gradient(90deg,#C8423A 50%,#3E6FB0 50%)"
                          : s.kleur,
                      opacity: aan ? 1 : 0.45,
                    }}
                  />
                  {s.naam}
                </button>
              );
            })}
          </div>
          {model === "vrouw" && (
            <p
              className="rounded-full bg-amber-50/95 px-3 py-1 leading-snug text-amber-900 shadow-sm"
              style={{ fontSize: "clamp(12px, 1.8cqmin, 18px)" }}
            >
              <span className="@max-[600px]:hidden">
                Dit model toont vooral de organen in borst, buik en bekken. Onder andere schedel,
                ribben, armen, maag en schildklier zitten alleen in Man.
              </span>
              <span className="hidden @max-[600px]:inline">
                Zonder schedel, ribben, armen en maag
              </span>
            </p>
          )}
        </div>
        <div className="pointer-events-auto relative shrink-0">
          <label
            className="flex items-center gap-1.5 rounded-full border bg-card/95 px-3 shadow-sm"
            style={{ height: "clamp(42px, 5.6cqmin, 56px)" }}
          >
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={zoek}
              onChange={(e) => {
                setZoek(e.target.value);
                setZoekOpen(true);
              }}
              onFocus={() => setZoekOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && treffers[0]) kiesOrgaan(treffers[0].k);
                if (e.key === "Escape") {
                  setZoek("");
                  setZoekOpen(false);
                }
              }}
              placeholder="Zoek orgaan"
              aria-label="Zoek een orgaan of bot"
              className="w-[min(22cqw,220px)] min-w-[90px] bg-transparent outline-none @max-[600px]:min-w-[60px]"
              style={{ fontSize: "clamp(12px, 2.1cqmin, 22px)" }}
            />
          </label>
          {zoekOpen && (treffers.length > 0 || ontbreekt.length > 0) && (
            <div
              className="absolute right-0 top-full z-10 mt-1 w-72 overflow-hidden rounded-xl border bg-card shadow-lg"
              style={{ fontSize: "clamp(13px, 1.9cqmin, 18px)" }}
            >
              {treffers.map((t) => (
                <button
                  key={t.k}
                  onClick={() => kiesOrgaan(t.k)}
                  className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: deelKleur(t.s, t.o) }}
                  />
                  <span className="font-semibold">{t.o}</span>
                  <span
                    className="ml-auto truncate text-muted-foreground"
                    style={{ fontSize: "0.8em" }}
                  >
                    {stelselNaam(t.s)}
                  </span>
                </button>
              ))}
              {ontbreekt.map(([k, t]) => (
                <div
                  key={k}
                  className="border-t px-3 py-2 leading-snug text-muted-foreground"
                  style={{ fontSize: "0.9em" }}
                >
                  <span className="font-semibold text-foreground">{k}</span>: {t}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bediening onder */}
      <div
        ref={onder}
        className="pointer-events-none absolute inset-x-2 bottom-2 flex flex-wrap items-end gap-2"
      >
        <div
          className="pointer-events-auto flex items-center gap-1 rounded-full border bg-card/95 p-1 shadow-sm"
          style={{ fontSize: "clamp(12px, 2cqmin, 20px)" }}
          role="group"
          aria-label="Man of vrouw"
        >
          {(["man", "vrouw"] as Model[]).map((m) => (
            <button
              key={m}
              onClick={() => {
                if (m !== model)
                  update({
                    model: m,
                    stelsels: [...STANDAARD[m]],
                    orgaan: null,
                    deel: null,
                    alleen: false,
                  });
              }}
              aria-pressed={model === m}
              className={cn(
                "rounded-full px-3 font-semibold !min-h-0",
                model === m ? "bg-primary text-primary-foreground" : "hover:bg-muted",
              )}
              style={{ height: "clamp(42px, 5cqmin, 52px)" }}
            >
              {m === "man" ? "Man" : "Vrouw"}
            </button>
          ))}
        </div>
        <div
          className="pointer-events-auto flex items-center gap-1 rounded-full border bg-card/95 p-1 shadow-sm"
          style={{ fontSize: "clamp(12px, 2cqmin, 20px)" }}
        >
          {(["voor", "zij", "achter"] as Aanzicht[]).map((a) => (
            <button
              key={a}
              onClick={() => viewer.current?.aanzicht(a)}
              className="rounded-full px-3 font-semibold capitalize hover:bg-muted !min-h-0"
              style={{ height: "clamp(42px, 5cqmin, 52px)" }}
            >
              {a === "zij" ? "Zij" : a === "voor" ? "Voor" : "Achter"}
              <span className="@max-[600px]:hidden">kant</span>
            </button>
          ))}
          <span className="mx-0.5 h-5 w-px bg-border" />
          <button
            onClick={() => update({ draai: !draai })}
            aria-pressed={draai}
            title="Langzaam ronddraaien"
            className={cn(
              "flex items-center gap-1 rounded-full px-3 font-semibold !min-h-0",
              draai ? "bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
            style={{ height: "clamp(42px, 5cqmin, 52px)" }}
          >
            <RotateCw className="h-4 w-4" />
            <span className="@max-[600px]:hidden">Draaien</span>
          </button>
          <button
            onClick={() => viewer.current?.zoom(0.8)}
            aria-label="Inzoomen"
            className="grid place-items-center rounded-full hover:bg-muted !min-h-0 @max-[600px]:hidden"
            style={{ height: "clamp(42px, 5cqmin, 52px)", width: "clamp(42px, 5cqmin, 52px)" }}
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            onClick={() => viewer.current?.zoom(1.25)}
            aria-label="Uitzoomen"
            className="grid place-items-center rounded-full hover:bg-muted !min-h-0 @max-[600px]:hidden"
            style={{ height: "clamp(42px, 5cqmin, 52px)", width: "clamp(42px, 5cqmin, 52px)" }}
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>
        <label
          className="pointer-events-auto flex items-center gap-2 rounded-full border bg-card/95 px-3 font-semibold shadow-sm"
          style={{ fontSize: "clamp(12px, 2cqmin, 20px)", height: "clamp(52px, 6cqmin, 62px)" }}
        >
          Uit elkaar
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={uit}
            aria-label="Uit elkaar schuiven"
            onChange={(e) => setUitLokaal(Number(e.target.value))}
            onPointerUp={bewaarUit}
            onKeyUp={bewaarUit}
            className="accent-[var(--primary)]"
            style={{ width: "clamp(80px, 16cqw, 220px)" }}
          />
        </label>
        <span className="pointer-events-auto ml-auto self-end rounded bg-card/70 px-1.5 text-[10px] text-muted-foreground">
          Model:{" "}
          {model === "vrouw" ? (
            <a
              href="https://doi.org/10.48539/HBM352.BTSQ.586"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              HuBMAP Female Reference Organs
            </a>
          ) : (
            <a
              href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              BodyParts3D
            </a>
          )}{" "}
          (CC BY 4.0) via{" "}
          <a
            href="https://github.com/ashemag/human-atlas"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Human Atlas
          </a>
          , bewerkt
        </span>
      </div>

      {/* Uitleg bij keuze */}
      {keuze && (
        <div
          className="sb-lichaam-info absolute right-2 @max-[600px]:left-2 @max-[600px]:!w-auto flex flex-col gap-2 rounded-2xl border bg-card/95 p-3 shadow-lg"
          style={{
            top: "clamp(44px, 8cqmin, 70px)",
            width: "clamp(220px, 34cqw, 460px)",
            maxHeight: "calc(100% - clamp(110px, 20cqmin, 170px))",
            fontSize: "clamp(13px, 2.2cqmin, 22px)",
          }}
        >
          <div className="flex items-start gap-2">
            <span
              className="mt-[0.35em] h-3 w-3 shrink-0 rounded-full"
              style={{ background: deelKleur(keuze.stelsel, keuze.o, getikt?.v) }}
            />
            <div className="min-w-0 flex-1">
              <div className="font-bold leading-tight" style={{ fontSize: "1.35em" }}>
                {keuze.o}
              </div>
              {detail && <div className="text-muted-foreground">{detail}</div>}
            </div>
            <button
              onClick={() => update({ orgaan: null, deel: null, alleen: false })}
              aria-label="Sluiten"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-muted !min-h-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p
            className="min-h-0 overflow-hidden leading-snug"
            style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 8 }}
          >
            {uitlegVoor(keuze.stelsel, keuze.o)}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => update({ alleen: !alleen })}
              className={cn(
                "flex min-h-11 items-center gap-1.5 rounded-full px-4 font-semibold",
                alleen ? "bg-muted" : "bg-primary text-primary-foreground",
              )}
            >
              <Eye className="h-4 w-4" />
              {alleen ? "Alles tonen" : "Alleen dit"}
            </button>
            <span className="ml-auto text-muted-foreground" style={{ fontSize: "0.75em" }}>
              {stelselNaam(keuze.stelsel)}
            </span>
          </div>
        </div>
      )}

      {(bezig || !index) && !fout && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-card/90 px-4 py-2 text-sm font-semibold shadow">
          Model laden{mb > 0.5 ? ` (${mb.toFixed(0)} MB)` : ""}…
        </div>
      )}
      {fout && (
        <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 rounded-xl bg-card p-4 text-center shadow">
          {fout}
        </div>
      )}
    </div>
  );
}
