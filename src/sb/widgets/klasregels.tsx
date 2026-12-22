import { useInstellen } from "../instellen";
import { Check, Headphones, Laptop, Plus, Shirt, Smartphone, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePassend } from "../passend";
import { cn } from "@/lib/utils";
import type { WidgetProps } from "../registry";

interface Klasregel { id: string; naam: string; aan: boolean; toegestaan: boolean; ja: string; nee: string }
export const KLASREGELS: Klasregel[] = [
  { id: "telefoon", naam: "Telefoon", aan: true, toegestaan: false, ja: "Mag gebruikt worden", nee: "In de tas" },
  { id: "oortjes", naam: "Oortjes", aan: true, toegestaan: false, ja: "Mogen in", nee: "Oortjes uit" },
  { id: "jas", naam: "Jas", aan: true, toegestaan: false, ja: "Mag aanblijven", nee: "Jas uit" },
  { id: "laptop", naam: "Laptop", aan: false, toegestaan: false, ja: "Scherm open", nee: "Scherm dicht" },
];
const icons = { telefoon: Smartphone, oortjes: Headphones, jas: Shirt, laptop: Laptop };
export function Klasregels({ data, update }: WidgetProps) {
  const regels: Klasregel[] = Array.isArray(data.klasregels) ? data.klasregels : KLASREGELS;
  const [edit, setEdit] = useInstellen();
  const set = (next: Klasregel[]) => update({ klasregels: next });
  const patch = (id: string, value: Partial<Klasregel>) => set(regels.map((r) => r.id === id ? { ...r, ...value } : r));
  const visible = regels.filter((r) => r.aan);
  const { ref, kolommen, rijen } = usePassend(visible.length, 2.6);
  return <div className="flex h-full flex-col overflow-hidden">
    {edit ? <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3">{regels.map((r) => <div key={r.id} className="space-y-2 border-b pb-3">
      <div className="flex items-center gap-2"><input type="checkbox" aria-label={`${r.naam} tonen`} checked={r.aan} onChange={(e) => patch(r.id, { aan: e.target.checked })} /><input aria-label="Naam afspraak" value={r.naam} onChange={(e) => patch(r.id, { naam: e.target.value })} className="min-w-0 flex-1 rounded-md border bg-background p-2 font-semibold" /><Button size="icon" variant="ghost" aria-label={`Verwijder ${r.naam}`} className="text-destructive" onClick={() => set(regels.filter((x) => x.id !== r.id))}><Trash2 /></Button></div>
      <label className="flex items-center gap-2 text-sm"><X className="h-4 w-4 text-destructive" /><input aria-label={`${r.naam} niet toegestaan`} value={r.nee} onChange={(e) => patch(r.id, { nee: e.target.value })} className="w-full rounded-md border bg-background p-2" /></label>
      <label className="flex items-center gap-2 text-sm"><Check className="h-4 w-4 text-success" /><input aria-label={`${r.naam} toegestaan`} value={r.ja} onChange={(e) => patch(r.id, { ja: e.target.value })} className="w-full rounded-md border bg-background p-2" /></label>
    </div>)}<Button variant="outline" className="w-full" onClick={() => set([...regels, { id: `regel-${Date.now()}`, naam: "Nieuwe afspraak", aan: true, toegestaan: false, ja: "Mag wel", nee: "Mag niet" }])}><Plus />Afspraak toevoegen</Button></div> : <div ref={ref} className="kr-raster" style={{ gridTemplateColumns: `repeat(${kolommen}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rijen}, minmax(0, 1fr))` }}>{visible.map((r) => { const Icon = icons[r.id as keyof typeof icons] ?? Check; return <Button key={r.id} variant="ghost" aria-label={`${r.naam}: ${r.toegestaan ? r.ja : r.nee}`} aria-pressed={r.toegestaan} onClick={() => patch(r.id, { toegestaan: !r.toegestaan })} className={cn("kr-regel", r.toegestaan ? "kr-mag" : "kr-mag-niet")}>
      <span className="kr-binnen"><span className="kr-beeld"><Icon />{!r.toegestaan && <i aria-hidden />}</span><span className="kr-tekst"><b>{r.naam}</b><span>{r.toegestaan ? r.ja : r.nee}</span></span><span className="kr-stand">{r.toegestaan ? <Check /> : <X />}</span></span>
    </Button>; })}{!visible.length && <div className="flex justify-center p-4"><Button variant="secondary" className="h-11" onClick={() => setEdit(true)}><Plus />Afspraken kiezen</Button></div>}</div>}
    {edit && <div className="flex shrink-0 justify-end border-t p-2"><Button className="h-11" onClick={() => setEdit(false)}><Check />Klaar</Button></div>}
  </div>;
}