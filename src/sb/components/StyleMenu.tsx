import { useRef } from "react";
import { Download, ImagePlus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useBoard } from "../store";
import type { Bordstijl } from "../types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DEFAULT_BACKGROUND, resizeUpload } from "../background";
import { AtlasMap } from "./AtlasMap";
import { SUBJECTS } from "../subjects";
import { SubjectBackground } from "./SubjectBackground";
import wall from "@/assets/wandkaart-2048.webp.asset.json";

export const BACKGROUNDS = [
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
  if(bg.startsWith("wereld-")||bg.startsWith("kaart-")||bg.startsWith("vak-")||bg==="wandkaart"||bg==="eigen")return {className:"sb-bg-whiteboard"};
  return { className: `sb-bg-${BACKGROUNDS.some((b) => b.id === bg) ? bg : "donkerblauw"}` };
}

export function StyleMenu({ onExport, onImport }: { onExport: () => void; onImport: () => void }) {
  const settings = useBoard((s) => s.settings);
  const setSettings = useBoard((s) => s.setSettings);
  const logoInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const background = useBoard(s => s.tabs.find(t => t.id === s.activeTabId)?.background) ?? {...DEFAULT_BACKGROUND,id:settings.achtergrond};
  const setBackground = useBoard(s => s.setBackground);
  const maps = [{id:"wereld-staatkundig",naam:"Wereld staatkundig"},{id:"wereld-fysisch",naam:"Wereld fysisch"},{id:"wereld-blind",naam:"Wereld blind"},{id:"kaart-europa",naam:"Europa"},{id:"kaart-nederland",naam:"Nederland"},{id:"wandkaart",naam:"Wandkaart NL"}];

  const onLogo = (f?: File) => {
    if (!f) return;
    if (f.size > 1_500_000) { toast.error("Kies een logo kleiner dan 1,5 MB."); return; }
    const r = new FileReader();
    r.onload = () => setSettings({ logo: String(r.result), logoZichtbaar: true });
    r.readAsDataURL(f);
  };

  return (
    <div className="sb-style-menu w-[min(520px,calc(100vw-40px))] max-h-[75dvh] overflow-y-auto space-y-4 p-2">
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bordstijl</h3>
        <div className="grid grid-cols-3 gap-1.5">
          {(["wit", "kleur", "glas"] as Bordstijl[]).map((s) => (
            <Button key={s} onClick={() => setSettings({ bordstijl: s })}
              className={cn("rounded-lg border-2 px-2 py-2 text-sm font-semibold capitalize", settings.bordstijl === s ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}>
              {s}
            </Button>
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Achtergrond</h3>
        <div className="grid grid-cols-3 gap-1.5">
          {BACKGROUNDS.map((b) => (
            <Button variant="outline" key={b.id} onClick={() => setBackground({ id: b.id, image: undefined })} title={b.naam}
              className={cn("flex h-16 flex-col justify-end overflow-hidden rounded-lg border-2 text-left", background.id === b.id ? "border-accent" : "border-border")}>
              <span className={cn("block flex-1 w-full", `sb-bg-${b.id}`)} />
              <span className="bg-card px-1.5 py-0.5 text-[11px] font-medium">{b.naam}</span>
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
      <section>
        <h3 className="mb-2 text-sm font-semibold text-muted-foreground">Kaarten</h3>
        <div className="grid grid-cols-2 gap-2">{maps.map(m=><Button aria-label={m.naam} key={m.id} variant="outline" className={cn("h-auto flex-col p-2 whitespace-normal",background.id===m.id&&"border-accent border-2")} onClick={()=>setBackground({id:m.id,image:undefined,zoom:1,x:0,y:0})}><span className="h-20 w-full overflow-hidden">{m.id==='wandkaart'?<img src={wall.url} alt="" className="h-full w-full object-contain"/>:<AtlasMap id={m.id}/>}</span>{m.naam}</Button>)}</div>
        <Button variant="secondary" className="mt-3 w-full" onClick={()=>imageInput.current?.click()}><ImagePlus/>Eigen afbeelding</Button>
        <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{const image=await resizeUpload(f);setBackground({id:'eigen',image,zoom:1,x:0,y:0});toast.success('Afbeelding verkleind en opgeslagen.')}catch(err){toast.error(err instanceof Error?err.message:'Afbeelding kon niet laden.')}}}/>
      </section>
      {['Talen','Exact'].map(group=><section key={group}><h3 className="mb-2 text-sm font-semibold text-muted-foreground">{group}</h3><div className="grid grid-cols-2 gap-2">{SUBJECTS.filter(s=>s.groep===group).map(subject=><Button aria-label={subject.naam} key={subject.id} variant="outline" className={cn('h-auto flex-col p-2 whitespace-normal',background.id===subject.id&&'border-accent border-2')} onClick={()=>setBackground({id:subject.id,image:undefined,zoom:1,x:0,y:0})}><span className="h-20 w-full overflow-hidden"><SubjectBackground id={subject.id}/></span>{subject.naam}</Button>)}</div></section>)}
      <section className="space-y-3 border-t pt-3">
        <label className="flex items-center justify-between gap-2 text-sm">Weergave<select aria-label="Achtergrondweergave" className="rounded border bg-background p-2" value={background.fit} onChange={e=>setBackground({fit:e.target.value as 'contain'|'cover'|'center'})}><option value="contain">Passend</option><option value="cover">Vullend</option><option value="center">Gecentreerd</option></select></label>
        <label className="block text-sm">Achtergrond dimmen · {background.dim}%<input aria-label="Achtergrond dimmen" type="range" min="0" max="60" value={background.dim} className="w-full" onChange={e=>setBackground({dim:Number(e.target.value)})}/></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={background.locked} onChange={e=>setBackground({locked:e.target.checked})}/>Achtergrond vergrendeld</label>
        <div className="flex gap-2"><Button variant="secondary" aria-label="Achtergrond uitzoomen" onClick={()=>setBackground({zoom:Math.max(1,background.zoom-.25)})}>−</Button><Button variant="secondary" aria-label="Achtergrond inzoomen" onClick={()=>setBackground({zoom:Math.min(4,background.zoom+.25)})}>+</Button><Button variant="ghost" onClick={()=>setBackground({zoom:1,x:0,y:0})}>Herstellen</Button></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.bordstijl==='glas'} onChange={e=>setSettings({bordstijl:e.target.checked?'glas':'wit'})}/>Widgets halfdoorzichtig</label>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Schoollogo</h3>
        <div className="flex gap-1.5">
          <Button onClick={() => logoInput.current?.click()} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-muted py-2 text-sm font-medium hover:bg-muted/70"><ImagePlus className="h-4 w-4" />Logo kiezen</Button>
          {settings.logo && <Button onClick={() => setSettings({ logo: null })} aria-label="Logo verwijderen" className="rounded-lg bg-muted px-3 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>}
        </div>
        <input ref={logoInput} type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden onChange={(e) => onLogo(e.target.files?.[0])} />
      </section>
      <section className="flex gap-1.5 border-t pt-3 sm:hidden">
        <Button onClick={onExport} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-muted py-2 text-sm"><Download className="h-4 w-4" />Exporteren</Button>
        <Button onClick={onImport} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-muted py-2 text-sm"><Upload className="h-4 w-4" />Importeren</Button>
      </section>
    </div>
  );
}
