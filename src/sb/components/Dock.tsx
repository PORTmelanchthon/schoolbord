import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, LayoutGrid, WandSparkles, PenTool, Plus, Search, GripVertical, GripHorizontal, X } from "lucide-react";
import { BALK_KEY, useActiveTab, useBoard } from "../store";
import { HEADER_H, MOBILE_BP } from "../geometry";
import { uiZoom, viewH, viewW } from "../uiscale";
import { CATEGORIEEN, WIDGET_LIST, type Categorie } from "../registry";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useFloatingPosition } from "./useFloatingPosition";

export function Dock() {
  const tab = useActiveTab();
  const drawing = useBoard((s) => s.drawing);
  const collapsed = useBoard((s) => s.dockCollapsed);
  const { setUI, addWidget, arrangeAll } = useBoard.getState();
  const [menu, setMenu] = useState(false);
  const [cat, setCat] = useState<Categorie | "alles">("alles");
  const [zoek, setZoek] = useState("");
  const floating = useFloatingPosition();
  const tekenPos = useFloatingPosition();
  const menuPlek = useBoard((s) => s.settings.menuPlek ?? "zwevend");
  const [smal, setSmal] = useState(false);
  useEffect(() => { const r = () => setSmal(viewW() < MOBILE_BP); r(); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
  const opzij = !smal && (menuPlek === "links" || menuPlek === "rechts") ? menuPlek : null;
  const zweef = !smal && menuPlek === "zwevend";
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menu) return;
    const down = (e: PointerEvent) => { if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setMenu(false); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [menu]);

  const counts = tab.widgets.reduce<Record<string, number>>((a, w) => ((a[w.type] = (a[w.type] ?? 0) + 1), a), {});
  const add = (type: string) => {
    const d = WIDGET_LIST.find((x) => x.type === type);
    if (!d) return;
    addWidget(type, d.size, d.defaults());
    setMenu(false);
    const nieuw = useBoard.getState().tabs.find((t) => t.id === useBoard.getState().activeTabId)?.widgets.at(-1);
    if (nieuw) requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-wid="${nieuw.id}"]`);
      el?.classList.add("sb-nieuw");
      setTimeout(() => el?.classList.remove("sb-nieuw"), 1600);
    });
  };

  const balkRand = useBoard((s) => s.balkRand);
  /* Tekenen is een eigen ronde knop in een hoek, los van het widgetmenu: zo tik je nooit per ongeluk op de pen
     als je het widgetmenu opent. De knop staat rechtsonder (links als de balk links staat), bij een vaste zijbalk
     direct onder die balk. De tekenbalk ligt in één rij naast de knop in de strook onderaan; tijdens het tekenen
     maakt de widgetbalk daar plaats voor. */
  const tekenKant: "links" | "rechts" = opzij ?? (zweef && balkRand === "links" ? "links" : "rechts");
  const navRef = useRef<HTMLElement>(null);
  const [navOnder, setNavOnder] = useState(0);
  useLayoutEffect(() => {
    const n = navRef.current; if (!n) return;
    const r = n.getBoundingClientRect(), k = uiZoom(), o = Math.round(r.bottom / k);
    if (o !== navOnder) setNavOnder(o);
  });
  const knopRand = opzij ? 14 : zweef ? 8 : 12;
  // telefoon: de menubalk staat midden onder en is bijna schermbreed, dus de penknop staat erboven (tijdens tekenen is die balk weg)
  const knopOnder = smal && !drawing ? 88 : knopRand;
  const knopBoven = opzij && navOnder ? navOnder + 10 : null;
  const verborgen = collapsed && !zweef;
  const tekenknop = !verborgen && <Tekenknop aan={drawing} kant={tekenKant} rand={knopRand} onder={knopOnder} boven={knopBoven} onClick={() => { setMenu(false); setUI({ drawing: !drawing }); }} />;
  // naast de knop; bij een vaste zijbalk staat de knop bovenaan, dan ligt de tekenbalk onderaan naast de zijbalk
  const tekenNaast = opzij ? 8 + 84 + 8 : smal ? 8 : knopRand + TEKENKNOP + 8;
  // telefoon: te smal voor één rij, dan over de volle breedte net boven de penknop
  const tekenOnder = opzij ? 8 : smal ? knopOnder + TEKENKNOP + 8 : knopOnder;
  const tekenbalk = (
    /* Tekenbalk: los en verschuifbaar met de greep, zodat hij niet over je werk blijft liggen. */
    <div ref={tekenPos.ref} className={cn("sb-dock-teken fixed z-[60] flex items-stretch rounded-2xl border bg-card/95 shadow-[var(--sb-shadow)] backdrop-blur-xl", (!drawing || verborgen) && "hidden")}
      style={{ width: `min(1080px, calc((100vw/var(--sb-zoom,1)) - ${tekenNaast + 8}px))`, bottom: `calc(env(safe-area-inset-bottom) + ${tekenOnder}px)`, [tekenKant === "links" ? "left" : "right"]: tekenNaast, ...tekenPos.style }}>
      <Button variant="ghost" aria-label="Tekenbalk verplaatsen" title="Tekenbalk verplaatsen" className="h-auto w-9 shrink-0 touch-none cursor-grab rounded-l-2xl rounded-r-none px-0 text-muted-foreground" {...tekenPos.handle}><GripVertical className="h-5 w-5" /></Button>
      <div id="sb-draw-tools" className="min-w-0 flex-1" />
    </div>
  );

  const picker = menu && createPortal(
        <WidgetPicker menuRef={menuRef} onClose={() => setMenu(false)}>{pickerInhoud()}</WidgetPicker>, document.body);

  if (zweef) {
    return (
      <>
        {!drawing && <Zweefbalk items={[
            { label: "Widgets", icon: Plus, active: menu, onClick: () => setMenu((m) => !m), ref: btnRef, badge: tab.widgets.length },
            { label: "Rangschikken", icon: WandSparkles, onClick: arrangeAll },
          ]} />}
        {tekenknop}
        {tekenbalk}
        {picker}
      </>
    );
  }

  if (collapsed && opzij) {
    // ingeklapt aan de zijkant: het lipje blijft aan dezelfde rand
    const Uit = opzij === "links" ? ChevronRight : ChevronLeft;
    return (
      <Button onClick={() => setUI({ dockCollapsed: false })} aria-label="Menubalk tonen" title="Menubalk tonen"
        className={cn("fixed z-[60] h-16 w-7 border bg-card/90 p-0 text-foreground shadow-lg backdrop-blur hover:bg-card", opzij === "links" ? "left-0 rounded-r-xl border-l-0" : "right-0 rounded-l-xl border-r-0")}
        style={{ top: HEADER_H + 4 }}>
        <Uit className="h-5 w-5" />
      </Button>
    );
  }

  if (collapsed) {
    return (
      <Button onClick={() => { floating.reset(); setUI({ dockCollapsed: false }); }} aria-label="Dock tonen"
        className="fixed bottom-0 left-1/2 z-[60] -translate-x-1/2 rounded-t-xl border border-b-0 bg-card/90 px-6 pt-1 text-foreground shadow-lg backdrop-blur"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 4px)" }}>
        <ChevronUp className="h-5 w-5" />
      </Button>
    );
  }

  function pickerInhoud() {
    return (<>
          <div className="sticky -top-3 z-10 -mx-4 -mt-3 mb-3 space-y-2 bg-popover px-4 pb-2 pt-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={zoek} onChange={(e) => setZoek(e.target.value)} placeholder="Zoek een widget" aria-label="Zoek widget"
                className="sb-selectable w-full rounded-xl border-0 bg-muted py-2.5 pl-9 pr-3 text-base outline-none sm:text-sm focus:ring-2 focus:ring-ring" />
            </label>
            <div className="sb-picker-filters flex flex-wrap gap-1" role="tablist" aria-label="Categorie">
              {([{ id: "alles", naam: "Alles" }, ...CATEGORIEEN] as const).map((c) => (
                <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}
                  className={cn("shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition", cat === c.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>{c.naam}</button>
              ))}
            </div>
          </div>
          {CATEGORIEEN.filter((c) => cat === "alles" || cat === c.id).map((c) => {
            const items = WIDGET_LIST.filter((d) => !d.verborgen && d.categorie === c.id && d.naam.toLowerCase().includes(zoek.trim().toLowerCase()));
            if (!items.length) return null;
            return (
          <section key={c.id} className="mb-4 last:mb-0">
          {cat === "alles" && <h3 className="mb-1.5 px-1 text-xs font-medium text-muted-foreground">{c.naam}</h3>}
          <div className="sb-widget-menu-grid grid grid-cols-3 gap-1 sm:grid-cols-5">
            {items.map((d) => {
              const n = counts[d.type] ?? 0;
              return (
                <button key={d.type} onClick={() => add(d.type)} title={n > 0 ? `${d.naam} toevoegen (${n}x open)` : `${d.naam} toevoegen`}
                  className="sb-picker-tile group relative flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-center transition hover:bg-muted active:scale-[.97]">
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl transition group-hover:scale-105" style={{ background: `color-mix(in oklab, ${d.kleur} 13%, var(--card))`, color: d.kleur }}>
                    <d.icoon className="h-6 w-6" />
                    {n > 0 && <span aria-label={`${n}x open`} className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-popover bg-foreground px-1 text-[10px] font-semibold text-background">{n}</span>}
                  </span>
                  <span className="w-full truncate text-[13px] font-medium leading-tight text-foreground">{d.naam}</span>
                </button>
              );
            })}
          </div>
          </section>
            );
          })}
        </>);
  }


  if (opzij) {
    const Inklap = opzij === "links" ? ChevronLeft : ChevronRight;
    return (
      <>
        {/* Verticale menubalk tegen de rand: het bord houdt de volle hoogte. */}
        <nav ref={navRef} aria-label="Menubalk" className={cn("sb-dock sb-dock-opzij fixed z-[60] sb-dock-kolom flex w-[84px] flex-col items-center gap-1 rounded-2xl border bg-card/95 p-1.5 shadow-[var(--sb-shadow)] backdrop-blur-xl", opzij === "links" ? "left-2" : "right-2")}
          style={{ top: HEADER_H + 4 }}>
          <DockBtn ref={btnRef} active={menu} onClick={() => setMenu((m) => !m)} icon={LayoutGrid} label="Widgets" badge={tab.widgets.length} />
          <DockBtn onClick={arrangeAll} icon={WandSparkles} label="Rangschikken" />
          <Button variant="ghost" onClick={() => { setMenu(false); setUI({ dockCollapsed: true, drawing: false }); }} aria-label="Menubalk inklappen" title="Menubalk inklappen" className="h-11 w-full rounded-xl text-muted-foreground hover:bg-muted">
            <Inklap className="h-5 w-5" />
          </Button>
        </nav>
        {tekenknop}
        {tekenbalk}
        {picker}
      </>
    );
  }

  return (
    <>
      <div ref={floating.ref} className={cn("sb-dock fixed left-1/2 z-[60] -translate-x-1/2 rounded-2xl border bg-card/95 shadow-[var(--sb-shadow)] backdrop-blur-xl", drawing && "hidden")}
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 12px)", ...floating.style }}>
      <nav className="flex items-center justify-center gap-1 p-1.5">
        <Button variant="ghost" size="icon" aria-label="Menubalk verplaatsen" title="Menubalk verplaatsen" className="h-12 w-11 shrink-0 touch-none cursor-grab text-muted-foreground" {...floating.handle}><GripVertical className="h-5 w-5" /></Button>
        <DockBtn ref={btnRef} active={menu} onClick={() => setMenu((m) => !m)} icon={LayoutGrid} label="Widgets" badge={tab.widgets.length} />
        <DockBtn onClick={arrangeAll} icon={WandSparkles} label="Rangschikken" />
        <Button variant="ghost" onClick={() => { setMenu(false); setUI({ dockCollapsed: true, drawing: false }); }} aria-label="Dock inklappen" className="flex h-12 w-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted">
          <ChevronDown className="h-5 w-5" />
        </Button>
      </nav>
      </div>
      {tekenknop}
      {tekenbalk}
      {picker}
    </>
  );
}

function WidgetPicker({ children, menuRef, onClose }: { children: React.ReactNode; menuRef: React.RefObject<HTMLDivElement | null>; onClose: () => void }) {
  const floating = useFloatingPosition();
  const [vaag, setVaag] = useState(false);
  const tik = useRef(Date.now());
  useEffect(() => {
    const id = setInterval(() => setVaag(Date.now() - tik.current > 10000 && !!document.querySelector("[data-sb-groot]")), 500);
    return () => clearInterval(id);
  }, []);
  const wakker = () => { tik.current = Date.now(); setVaag(false); };
  return <div ref={(node) => { floating.ref.current = node; menuRef.current = node; }} onPointerMove={wakker} onPointerDown={wakker} onWheel={wakker} onKeyDown={wakker}
    className={cn("sb-tool-panel fixed left-1/2 z-[70] transition-[opacity,background-color] duration-500 flex w-[min((94vw/var(--sb-zoom,1)),920px)] max-h-[min((70vh/var(--sb-zoom,1)),calc((100dvh/var(--sb-zoom,1))-24px))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-2xl", vaag && "opacity-40 !bg-popover/60 backdrop-blur-md")} data-vaag={vaag || undefined}
    style={{ bottom: "calc(env(safe-area-inset-bottom) + 84px)", ...floating.style }}>
    <div className="flex shrink-0 items-center justify-between border-b px-2 py-1">
      <Button variant="ghost" className="h-11 gap-2 touch-none cursor-grab text-muted-foreground" aria-label="Widgetmenu verplaatsen" {...floating.handle}><GripVertical className="h-5 w-5" /><span className="text-sm font-semibold text-foreground">Widgets</span></Button>
      <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Widgetmenu sluiten" onClick={onClose}><X className="h-5 w-5" /></Button>
    </div>
    <div className="sb-tool-scroll min-h-0 overflow-y-auto p-3 pr-4">{children}</div>
  </div>;
}

import { forwardRef } from "react";

const TEKENKNOP = 56;
/** Penknop in een benedenhoek (of onder de zijbalk). Wakker staat het woord "Tekenen" ernaast, zodat collega's hem vinden;
    in rust alleen een half doorzichtig rondje. Het rondje zelf blijft op dezelfde plek, de tekst groeit naar het bord toe. */
function Tekenknop({ aan, kant, rand, onder, boven, onClick }: { aan: boolean; kant: "links" | "rechts"; rand: number; onder: number; boven: number | null; onClick: () => void }) {
  const [rust, setRust] = useState(false);
  const laatst = useRef(Date.now());
  const hover = useRef(false);
  useEffect(() => {
    const id = setInterval(() => setRust(!hover.current && Date.now() - laatst.current > RUST_MS), 500);
    return () => clearInterval(id);
  }, []);
  const wakker = () => { laatst.current = Date.now(); setRust(false); };
  const vaag = rust && !aan;
  const tekst = !vaag && !aan;
  return (
    <button type="button" onClick={() => { wakker(); onClick(); }} aria-pressed={aan} aria-label={aan ? "Tekenen sluiten" : "Tekenen"} title={aan ? "Tekenen sluiten" : "Tekenen"}
      data-vaag={vaag || undefined}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") { hover.current = true; wakker(); } }}
      onPointerLeave={() => { hover.current = false; laatst.current = Date.now(); }}
      className={cn("sb-tekenknop fixed z-[65] flex items-center gap-2 rounded-full border font-semibold shadow-[var(--sb-shadow)] backdrop-blur-xl transition-[opacity,background-color,color] duration-500",
        kant === "rechts" && "flex-row-reverse",
        aan ? "border-primary bg-primary text-primary-foreground" : "bg-card/95 text-foreground hover:bg-muted", vaag && "opacity-45")}
      style={{ height: TEKENKNOP, minWidth: TEKENKNOP, padding: tekst ? "0 18px 0 15px" : "0 15px", ...(kant === "rechts" && tekst ? { padding: "0 15px 0 18px" } : {}),
        ...(boven != null ? { top: boven } : { bottom: `calc(env(safe-area-inset-bottom) + ${onder}px)` }), [kant === "links" ? "left" : "right"]: rand }}>
      {aan ? <X className="h-6 w-6 shrink-0" strokeWidth={2} /> : <PenTool className="h-6 w-6 shrink-0" strokeWidth={1.9} />}
      {tekst && <span className="text-[15px] leading-none">Tekenen</span>}
    </button>
  );
}

const DockBtn = forwardRef<HTMLButtonElement, { active?: boolean; onClick: () => void; icon: typeof Plus; label: string; badge?: number }>(
  ({ active, onClick, icon: Icon, label, badge }, ref) => (
    <Button variant="ghost" aria-label={label} ref={ref} onClick={onClick} aria-pressed={active}
      className={cn("relative flex h-14 min-w-16 flex-col items-center justify-center gap-0.5 rounded-xl px-3 text-foreground transition",
        active ? "bg-primary/10 text-primary" : "hover:bg-muted")}>
      <Icon className="!h-6 !w-6" strokeWidth={1.75} />
      <span className="text-[11px] font-medium">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold text-background">{badge}</span>
      )}
    </Button>
  ),
);
DockBtn.displayName = "DockBtn";

/* Zwevende balk: standaard midden onder. Vrij te verslepen; tegen de linker- of rechterrand wordt hij een staande
   balk, tegen de onderrand een liggende. Na een paar tellen niets doen krimpt hij tot een half doorzichtig plusje, zodat hij zo min
   mogelijk van de widget eronder afdekt; aanwijzen of aantikken maakt hem meteen weer helder. Eén tik op "Widgets" opent direct het menu. */
type MenuItem = { label: string; icon: typeof Plus; active?: boolean; onClick: () => void; ref?: React.RefObject<HTMLButtonElement | null>; badge?: number };
type Rand = "links" | "rechts" | "onder" | null;
type BalkPos = { fx: number; fy: number; rand: Rand };
const MARGE = 10, RAND = 6, VANG = 56, RUST_MS = 4000;
const STANDAARD: BalkPos = { fx: 0.5, fy: 1, rand: "onder" };
function Zweefbalk({ items }: { items: MenuItem[] }) {
  const [pos, setPos] = useState<BalkPos>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(BALK_KEY) ?? "");
      if (typeof p?.fx === "number" && typeof p?.fy === "number") return { fx: p.fx, fy: p.fy, rand: ["links", "rechts", "onder"].includes(p.rand) ? p.rand : null };
    } catch { /* standaardplek */ }
    return STANDAARD;
  });
  const staand = pos.rand === "links" || pos.rand === "rechts";
  const [maat, setMaat] = useState({ w: 1280, h: 720 });
  const balk = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 300, h: 56 });
  const vaagRef = useRef(false);
  // in rust (alleen het plusje) niet opnieuw meten: dan blijft de plek van het plusje gelijk als de balk weer uitvouwt
  const meet = () => { if (balk.current && !vaagRef.current) { const r = balk.current.getBoundingClientRect(), k = uiZoom(); setBox((b) => (Math.abs(b.w - r.width / k) < 0.5 && Math.abs(b.h - r.height / k) < 0.5 ? b : { w: r.width / k, h: r.height / k })); } };
  useEffect(() => { const r = () => { setMaat({ w: viewW(), h: viewH() }); meet(); }; r(); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
  useLayoutEffect(meet);
  const breed = !staand && maat.w >= 1600; // genoeg ruimte: ook Rangschikken met tekst
  // staand tegen een rand: onderaan ruimte laten voor de ronde tekenknop
  const vrijW = Math.max(1, maat.w - box.w - 2 * MARGE), vrijH = Math.max(1, maat.h - box.h - 2 * MARGE - (staand ? TEKENKNOP + 8 : 0));
  const x = pos.rand === "links" ? RAND : pos.rand === "rechts" ? maat.w - box.w - RAND : MARGE + pos.fx * vrijW;
  const y = pos.rand === "onder" ? maat.h - box.h - RAND : MARGE + pos.fy * vrijH;
  // het bord houdt pas een strook vrij als de balk is neergezet, niet tijdens het slepen
  useEffect(() => { if (!sleep.current && useBoard.getState().balkRand !== pos.rand) useBoard.setState({ balkRand: pos.rand }); });

  // half doorzichtig na even niets doen; niet zolang het widgetmenu of tekenen open is
  const [rust, setRust] = useState(false);
  const laatst = useRef(Date.now());
  const hover = useRef(false);
  const bezig = items.some((it) => it.active);
  useEffect(() => {
    const id = setInterval(() => setRust(!hover.current && Date.now() - laatst.current > RUST_MS), 500);
    return () => clearInterval(id);
  }, []);
  const wakker = () => { laatst.current = Date.now(); setRust(false); };
  const vaag = rust && !bezig;
  vaagRef.current = vaag;
  // een tweede tik vlak na de eerste (dubbeltik, of tik die na het uitvouwen nog binnenkomt) niet als nieuwe klik tellen
  const laatsteKlik = useRef(0);

  const sleep = useRef<{ px: number; py: number; x: number; y: number; id: number; bewogen: boolean } | null>(null);
  const negeerKlik = useRef(false);
  const tikKnop = useRef<HTMLButtonElement | null>(null);
  return (
    <div ref={balk} role="toolbar" aria-label="Widgets en tekenen" aria-orientation={staand ? "vertical" : "horizontal"} data-rand={pos.rand ?? "vrij"} data-vaag={vaag || undefined}
      className={cn("sb-zweefbalk fixed z-[65] flex touch-none select-none items-center gap-0.5 rounded-2xl border bg-card/95 p-1 shadow-[var(--sb-shadow)] backdrop-blur-xl transition-opacity duration-500",
        staand ? "flex-col" : "flex-row", vaag && "opacity-45")}
      style={pos.rand === "onder" ? { left: x, bottom: `calc(${RAND}px + env(safe-area-inset-bottom))` } : pos.rand === "rechts" ? { right: RAND, top: y } : { left: x, top: y }}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") { hover.current = true; wakker(); } }}
      onPointerLeave={() => { hover.current = false; laatst.current = Date.now(); }}
      onFocus={wakker}
      onPointerDown={(e) => {
        // in rust niet meteen uitvouwen: dan schuift de knop onder de vinger weg en mist de tik.
        // Uitvouwen gebeurt na de tik (klik) of zodra je begint te slepen.
        if (!vaag) wakker();
        tikKnop.current = (e.target as HTMLElement).closest("button");
        const s = { px: e.clientX, py: e.clientY, x, y, id: e.pointerId, bewogen: false };
        sleep.current = s;
        // luister op het venster: een snelle muisbeweging is meteen buiten de balk
        const move = (ev: PointerEvent) => {
          if (ev.pointerId !== s.id) return;
          const k = uiZoom(), dx = (ev.clientX - s.px) / k, dy = (ev.clientY - s.py) / k;
          if (!s.bewogen) { if (Math.hypot(dx, dy) < 8) return; s.bewogen = true; }
          ev.preventDefault();
          wakker();
          // de vinger/muis bepaalt de rand: dicht bij links, rechts of onder klikt de balk daar vast
          const px = ev.clientX / k, py = ev.clientY / k, mw = viewW(), mh = viewH();
          const rand: Rand = px < VANG ? "links" : px > mw - VANG ? "rechts" : py > mh - VANG ? "onder" : null;
          setPos({ rand, fx: Math.max(0, Math.min(1, (s.x + dx - MARGE) / vrijW)), fy: Math.max(0, Math.min(1, (s.y + dy - MARGE) / vrijH)) });
        };
        const end = (ev: PointerEvent) => {
          if (ev.pointerId !== s.id) return;
          window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end);
          sleep.current = null;
          setTimeout(wakker, s.bewogen ? 0 : 250); // na de klik, zodat de knop niet onder de vinger verspringt
          if (s.bewogen && ev.type === "pointerup") { negeerKlik.current = true; setTimeout(() => { negeerKlik.current = false; }, 0); setPos((p) => { localStorage.setItem(BALK_KEY, JSON.stringify(p)); setTimeout(() => useBoard.setState({ balkRand: p.rand }), 0); return p; }); }
        };
        window.addEventListener("pointermove", move); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
      }}
      onClickCapture={(e) => { if (negeerKlik.current) { e.stopPropagation(); e.preventDefault(); } }}
      // Chromium met CSS-zoom (4K) stuurt een tik soms naar de balk zelf in plaats van naar de knop: geef hem door
      onClick={(e) => { const k = tikKnop.current; tikKnop.current = null; if (k && k.isConnected && !(e.target as HTMLElement).closest("button")) k.click(); }}
      onDoubleClick={(e) => { if ((e.target as HTMLElement).closest("[data-greep]")) { setPos(STANDAARD); localStorage.removeItem(BALK_KEY); useBoard.setState({ balkRand: STANDAARD.rand }); } }}>
      {(vaag ? items.slice(0, 1) : items).map((it, i) => (
        <button key={it.label} ref={it.ref} type="button" onClick={() => { const nu = Date.now(); if (nu - laatsteKlik.current < 450) return; laatsteKlik.current = nu; it.onClick(); }} aria-pressed={it.active} aria-label={it.label} title={it.label}
          className={cn("relative flex items-center rounded-xl font-semibold transition",
            staand ? "h-14 w-[78px] flex-col justify-center gap-1 px-0 text-[11px] tracking-tight" : "h-12 gap-2 px-3 text-[15px]",
            i === 0 ? (it.active ? "bg-primary/85 text-primary-foreground" : "bg-primary text-primary-foreground hover:bg-primary/90") : it.active ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted")}>
          <it.icon className="h-5 w-5 shrink-0" strokeWidth={1.9} />{!vaag && (staand || i === 0 || breed) && <span className="leading-none">{it.label}</span>}
          {!!it.badge && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1 text-[11px] font-semibold text-background">{it.badge}</span>}
        </button>
      ))}
      {!vaag && <span data-greep aria-hidden title="Sleep om te verplaatsen (dubbelklik: terug naar midden onder)" className={cn("flex cursor-grab items-center justify-center text-muted-foreground", staand ? "h-6 w-full" : "h-12 w-6")}>
        {staand ? <GripHorizontal className="h-5 w-5" /> : <GripVertical className="h-5 w-5" />}
      </span>}
    </div>
  );
}
