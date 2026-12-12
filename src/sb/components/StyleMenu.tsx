import { useRef } from "react";
import { Check, Copy, Download, ImagePlus, Trash2, Upload } from "lucide-react";
import { DEFAULT_THEME, THEMES, readableOn } from "../theme";
import { DEFAULT_SCHOOL, SCHOLEN } from "../scholen";
import { toast } from "sonner";
import { useBoard } from "../store";
import type { Bordstijl } from "../types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DEFAULT_BACKGROUND, resizeUpload } from "../background";
import wall from "@/assets/wandkaart-2048.webp";
import fys from "@/assets/wereld-fysisch.webp";

export const BACKGROUNDS = [
  { id: "fris", naam: "Fris (licht)" },
  { id: "donkerblauw", naam: "Donkerblauw" },
  { id: "krijtbord", naam: "Krijtbord" },
  { id: "prikbord", naam: "Prikbord" },
  { id: "lijntjes", naam: "Lijntjespapier" },
  { id: "ruitjes", naam: "Ruitjespapier" },
  { id: "whiteboard", naam: "Whiteboard" },
  { id: "millimeter", naam: "Millimeter" },
  { id: "assen", naam: "Assenstelsel" },
];

export function backgroundProps(bg: string): { className: string; style?: React.CSSProperties } {
  if (bg.startsWith("#")) return { className: "", style: { backgroundColor: bg } };
  if(bg.startsWith("wereld-")||bg.startsWith("kaart-")||bg.startsWith("vak-")||bg==="wandkaart"||bg==="fysisch"||bg==="eigen")return {className:"sb-bg-whiteboard"};
  return { className: `sb-bg-${BACKGROUNDS.some((b) => b.id === bg) ? bg : "donkerblauw"}` };
}

export function StyleMenu({ onExport, onImport }: { onExport: () => void; onImport: () => void }) {
  const settings = useBoard((s) => s.settings);
  const setSettings = useBoard((s) => s.setSettings);
  const logoInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const background = useBoard(s => s.tabs.find(t => t.id === s.activeTabId)?.background) ?? {...DEFAULT_BACKGROUND,id:settings.achtergrond};
  const setBackground = useBoard(s => s.setBackground);
  const backgroundToAll = useBoard(s => s.backgroundToAll);
  const theme = settings.themakleur ?? DEFAULT_THEME;
  const custom = !THEMES.some(t => t.id === theme.toUpperCase());
  const maps = [{id:"wandkaart",naam:"Wereldkaart NL"},{id:"fysisch",naam:"Fysische wereldkaart"}];

  const onLogo = (f?: File) => {
    if (!f) return;
    if (f.size > 1_500_000) { toast.error("Kies een logo kleiner dan 1,5 MB."); return; }
    const r = new FileReader();
    r.onload = () => setSettings({ logo: String(r.result), school: "eigen", logoZichtbaar: true });
    r.readAsDataURL(f);
  };

  return (
    <div className="sb-style-menu w-[min(520px,calc((100vw/var(--sb-zoom,1))-40px))] max-h-[calc(75dvh/var(--sb-zoom,1))] overflow-y-auto space-y-4 p-2">
      <section>
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Huisstijl</h3>
        <p className="mb-2 text-xs text-muted-foreground">Geldt voor alle klassen.</p>
        <div className="flex flex-wrap items-center gap-2">
          {THEMES.map((t) => { const on = theme.toUpperCase() === t.id; return (
            <button key={t.id} type="button" aria-label={t.naam} aria-pressed={on} title={t.naam} onClick={() => setSettings({ themakleur: t.id })}
              className={cn("flex h-11 w-11 items-center justify-center rounded-full border-2 transition", on ? "border-foreground" : "border-transparent")}>
              <span className="relative block h-8 w-8 overflow-hidden rounded-full" style={{ background: t.id }}>
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-tl-full" style={{ background: t.accent }} />
                {on && <Check className="absolute inset-0 m-auto h-4 w-4" style={{ color: readableOn(t.id) }} />}
              </span>
            </button>); })}
          <label className={cn("flex h-11 cursor-pointer items-center gap-2 rounded-full border-2 pl-1 pr-3 text-sm font-medium", custom ? "border-foreground" : "border-border")}>
            <input type="color" aria-label="Eigen kleur" value={theme} onChange={(e) => setSettings({ themakleur: e.target.value })} className="h-8 w-8 cursor-pointer rounded-full border-0 bg-transparent p-0" />
            Eigen kleur
          </label>
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bordstijl</h3>
        <div className="grid grid-cols-3 gap-1.5">
          {(["wit", "kleur", "glas"] as Bordstijl[]).map((s) => (
            <Button variant="ghost" key={s} aria-pressed={settings.bordstijl === s} onClick={() => setSettings({ bordstijl: s })}
              className={cn("rounded-lg border-2 px-2 py-2 text-sm font-semibold capitalize", settings.bordstijl === s ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" : "border-border bg-card text-card-foreground hover:bg-muted hover:text-foreground")}>
              {s}
            </Button>
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Achtergrond</h3>
        <div className="grid grid-cols-3 gap-1.5">
          {BACKGROUNDS.map((b) => (
            <Button variant="outline" key={b.id} aria-pressed={background.id === b.id} onClick={() => setBackground({ id: b.id, image: undefined })} title={b.naam}
              className={cn("flex h-16 min-w-0 flex-col justify-end gap-0 overflow-hidden rounded-lg border-2 p-0 text-left text-card-foreground hover:bg-card hover:text-card-foreground", background.id === b.id ? "border-accent" : "border-border")}>
              <span className={cn("block min-h-0 flex-1 w-full", `sb-bg-${b.id}`)} />
              <span className="w-full shrink-0 bg-card px-1.5 py-1 text-center text-[11px] font-medium text-card-foreground">{b.naam}</span>
            </Button>
          ))}
          <label className={cn("flex h-16 cursor-pointer flex-col overflow-hidden rounded-lg border-2", background.id.startsWith("#") ? "border-accent" : "border-border")}>
            <input type="color" className="h-full w-full flex-1 cursor-pointer border-0 p-0"
              value={background.id.startsWith("#") ? background.id : "#3a6ea5"}
              onChange={(e) => setBackground({ id: e.target.value })} />
            <span className="bg-card px-1.5 py-0.5 text-[11px] font-medium">Eigen kleur</span>
          </label>
        </div>
      </section>
      <Button variant="outline" className="h-11 w-full" onClick={()=>{backgroundToAll();toast.success('Achtergrond staat nu bij alle klassen.')}}><Copy/>Achtergrond voor alle klassen</Button>
      <section>
        <h3 className="mb-2 text-sm font-semibold text-muted-foreground">Wereldkaarten</h3>
        <div className="grid grid-cols-2 gap-2">{maps.map(m=><Button aria-label={m.naam} key={m.id} variant="outline" className={cn("h-auto flex-col p-2 whitespace-normal",background.id===m.id&&"border-accent border-2")} onClick={()=>setBackground({id:m.id,image:undefined,zoom:1,x:0,y:0})}><span className="h-20 w-full overflow-hidden"><img src={m.id==='wandkaart'?wall:fys} alt="" className="h-full w-full object-contain"/></span>{m.naam}</Button>)}</div>
        <Button variant="secondary" className="mt-3 w-full" onClick={()=>imageInput.current?.click()}><ImagePlus/>Eigen afbeelding</Button>
        <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{const image=await resizeUpload(f);setBackground({id:'eigen',image,zoom:1,x:0,y:0});toast.success('Afbeelding verkleind en opgeslagen.')}catch(err){toast.error(err instanceof Error?err.message:'Afbeelding kon niet laden.')}}}/>
      </section>
      <section className="space-y-3 border-t pt-3">
        <label className="flex items-center justify-between gap-2 text-sm">Weergave<select aria-label="Achtergrondweergave" className="rounded border bg-background p-2" value={background.fit} onChange={e=>setBackground({fit:e.target.value as 'contain'|'cover'|'center'})}><option value="contain">Passend</option><option value="cover">Vullend</option><option value="center">Gecentreerd</option></select></label>
        <label className="block text-sm">Achtergrond dimmen · {background.dim}%<input aria-label="Achtergrond dimmen" type="range" min="0" max="60" value={background.dim} className="w-full" onChange={e=>setBackground({dim:Number(e.target.value)})}/></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={background.locked} onChange={e=>setBackground({locked:e.target.checked})}/>Achtergrond vergrendeld</label>
        <div className="flex gap-2"><Button variant="secondary" aria-label="Achtergrond uitzoomen" onClick={()=>setBackground({zoom:Math.max(1,background.zoom-.25)})}>−</Button><Button variant="secondary" aria-label="Achtergrond inzoomen" onClick={()=>setBackground({zoom:Math.min(4,background.zoom+.25)})}>+</Button><Button variant="ghost" onClick={()=>setBackground({zoom:1,x:0,y:0})}>Herstellen</Button></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.bordstijl==='glas'} onChange={e=>setSettings({bordstijl:e.target.checked?'glas':'wit'})}/>Widgets halfdoorzichtig</label>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Schoollogo</h3>
        <div className="mb-2 grid grid-cols-2 gap-1.5">
          {SCHOLEN.map((s) => {
            const actief = (settings.school ?? (settings.logo ? "eigen" : DEFAULT_SCHOOL)) === s.id;
            return <button key={s.id} type="button" aria-pressed={actief} onClick={() => useBoard.getState().setSchool(s.id)} className={cn("flex flex-col items-stretch gap-1 rounded-lg border-2 p-1 text-xs font-medium", actief ? "border-accent" : "border-transparent hover:border-border")}>
              <span className="flex h-10 items-center justify-center overflow-hidden rounded" style={{ background: s.balk }}><img src={s.logo} alt="" className="h-full w-full object-contain" /></span>{s.naam}
            </button>;
          })}
        </div>
        <div className="flex gap-1.5">
          <Button variant={settings.school === "geen" ? "default" : "secondary"} onClick={() => setSettings({ school: "geen" })} className="rounded-lg py-2 text-sm">Geen</Button>
          <Button variant="secondary" onClick={() => settings.logo && settings.school !== "eigen" ? setSettings({ school: "eigen", logoZichtbaar: true }) : logoInput.current?.click()} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium"><ImagePlus className="h-4 w-4" />Eigen logo</Button>
          {settings.logo && <Button variant="secondary" onClick={() => setSettings({ logo: null, school: DEFAULT_SCHOOL })} aria-label="Logo verwijderen" className="rounded-lg px-3 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>}
        </div>
        <input ref={logoInput} type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden onChange={(e) => onLogo(e.target.files?.[0])} />
      </section>
      <section className="flex gap-1.5 border-t pt-3 sm:hidden">
        <Button variant="secondary" onClick={onExport} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm"><Download className="h-4 w-4" />Exporteren</Button>
        <Button variant="secondary" onClick={onImport} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm"><Upload className="h-4 w-4" />Importeren</Button>
      </section>
    </div>
  );
}
