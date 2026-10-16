import { useRef } from "react";
import { Download, ImagePlus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useBoard } from "../store";
import type { Bordstijl } from "../types";
import { cn } from "@/lib/utils";

export const BACKGROUNDS = [
  { id: "donkerblauw", naam: "Donkerblauw" },
  { id: "krijtbord", naam: "Krijtbord" },
  { id: "prikbord", naam: "Prikbord" },
  { id: "lijntjes", naam: "Lijntjespapier" },
  { id: "ruitjes", naam: "Ruitjespapier" },
];

export function backgroundProps(bg: string): { className: string; style?: React.CSSProperties } {
  if (bg.startsWith("#")) return { className: "", style: { backgroundColor: bg } };
  return { className: `sb-bg-${BACKGROUNDS.some((b) => b.id === bg) ? bg : "donkerblauw"}` };
}

export function StyleMenu({ onExport, onImport }: { onExport: () => void; onImport: () => void }) {
  const settings = useBoard((s) => s.settings);
  const setSettings = useBoard((s) => s.setSettings);
  const logoInput = useRef<HTMLInputElement>(null);

  const onLogo = (f?: File) => {
    if (!f) return;
    if (f.size > 1_500_000) { toast.error("Kies een logo kleiner dan 1,5 MB."); return; }
    const r = new FileReader();
    r.onload = () => setSettings({ logo: String(r.result), logoZichtbaar: true });
    r.readAsDataURL(f);
  };

  return (
    <div className="w-72 space-y-4 p-2">
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bordstijl</h3>
        <div className="grid grid-cols-3 gap-1.5">
          {(["wit", "kleur", "glas"] as Bordstijl[]).map((s) => (
            <button key={s} onClick={() => setSettings({ bordstijl: s })}
              className={cn("rounded-lg border-2 px-2 py-2 text-sm font-semibold capitalize", settings.bordstijl === s ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}>
              {s}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Achtergrond</h3>
        <div className="grid grid-cols-3 gap-1.5">
          {BACKGROUNDS.map((b) => (
            <button key={b.id} onClick={() => setSettings({ achtergrond: b.id })} title={b.naam}
              className={cn("flex h-16 flex-col justify-end overflow-hidden rounded-lg border-2 text-left", settings.achtergrond === b.id ? "border-accent" : "border-border")}>
              <span className={cn("block flex-1 w-full", `sb-bg-${b.id}`)} />
              <span className="bg-card px-1.5 py-0.5 text-[11px] font-medium">{b.naam}</span>
            </button>
          ))}
          <label className={cn("flex h-16 cursor-pointer flex-col overflow-hidden rounded-lg border-2", settings.achtergrond.startsWith("#") ? "border-accent" : "border-border")}>
            <input type="color" className="h-full w-full flex-1 cursor-pointer border-0 p-0"
              value={settings.achtergrond.startsWith("#") ? settings.achtergrond : "#3a6ea5"}
              onChange={(e) => setSettings({ achtergrond: e.target.value })} />
            <span className="bg-card px-1.5 py-0.5 text-[11px] font-medium">Eigen kleur</span>
          </label>
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Schoollogo</h3>
        <div className="flex gap-1.5">
          <button onClick={() => logoInput.current?.click()} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-muted py-2 text-sm font-medium hover:bg-muted/70"><ImagePlus className="h-4 w-4" />Logo kiezen</button>
          {settings.logo && <button onClick={() => setSettings({ logo: null })} aria-label="Logo verwijderen" className="rounded-lg bg-muted px-3 hover:text-destructive"><Trash2 className="h-4 w-4" /></button>}
        </div>
        <input ref={logoInput} type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden onChange={(e) => onLogo(e.target.files?.[0])} />
      </section>
      <section className="flex gap-1.5 border-t pt-3 sm:hidden">
        <button onClick={onExport} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-muted py-2 text-sm"><Download className="h-4 w-4" />Exporteren</button>
        <button onClick={onImport} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-muted py-2 text-sm"><Upload className="h-4 w-4" />Importeren</button>
      </section>
    </div>
  );
}
