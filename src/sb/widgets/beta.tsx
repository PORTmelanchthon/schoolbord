import { useEffect, useRef, useState } from "react";
import { Box, Eye, EyeOff, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { WidgetProps } from "../registry";
import { deleteFile, getFile, putFile } from "../files";
import { elementPos, ELEMENTEN, elementCat, CAT_NAAM, TIJDVAKKEN, tijdvakVoor, type ElCat } from "../beta";

/* ---------- STL-viewer ---------- */
export function StlViewer({ widget, data, update }: WidgetProps) {
  const host = useRef<HTMLDivElement>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const wire = data.wire === true;
  const key = `stl-${widget.id}`;
  useEffect(() => { if (data.has) getFile(key).then((b) => b && setBlob(b)).catch(() => {}); }, [key, data.has]);
  useEffect(() => {
    if (!blob || !host.current) return;
    let stop = false; let cleanup = () => {};
    (async () => {
      const THREE = await import("three");
      const { STLLoader } = await import("three/examples/jsm/loaders/STLLoader.js");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      if (stop || !host.current) return;
      const el = host.current;
      const geo = new STLLoader().parse(await blob.arrayBuffer());
      geo.center(); geo.computeVertexNormals(); geo.computeBoundingSphere();
      const r = geo.boundingSphere?.radius || 1;
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(40, 1, r / 100, r * 100);
      cam.position.set(r * 1.8, r * 1.4, r * 2.2);
      const ren = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      ren.setPixelRatio(Math.min(2, window.devicePixelRatio));
      el.appendChild(ren.domElement);
      const col = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim() || "#00447C";
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(col.startsWith("#") ? col : "#00447C"), metalness: 0.1, roughness: 0.55, wireframe: wire });
      const mesh = new THREE.Mesh(geo, mat); mesh.rotation.x = -Math.PI / 2; scene.add(mesh);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 1.6));
      const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(1, 2, 3); scene.add(d);
      const ctl = new OrbitControls(cam, ren.domElement); ctl.enableDamping = true; ctl.autoRotate = true; ctl.autoRotateSpeed = 1.2;
      ctl.addEventListener("start", () => { ctl.autoRotate = false; });
      const size = () => { const w = el.clientWidth, h = el.clientHeight; ren.setSize(w, h); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); };
      const ro = new ResizeObserver(size); ro.observe(el); size();
      let raf = 0; const loop = () => { ctl.update(); ren.render(scene, cam); raf = requestAnimationFrame(loop); }; loop();
      cleanup = () => { cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); geo.dispose(); mat.dispose(); ren.dispose(); ren.domElement.remove(); };
    })().catch(() => {});
    return () => { stop = true; cleanup(); };
  }, [blob, wire]);
  const kies = async (f?: File) => { if (!f) return; await putFile(key, f); setBlob(f); update({ has: true, naam: f.name }); };
  return <div className="flex h-full flex-col">
    {blob ? <div ref={host} className="relative min-h-0 flex-1 touch-none" /> :
      <label className="m-3 flex flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-muted-foreground hover:border-primary">
        <Box className="h-10 w-10" /><span className="font-semibold text-foreground">STL-bestand kiezen</span><span className="text-sm">3D-model draaien met vinger of muis</span>
        <input type="file" accept=".stl" className="hidden" onChange={(e) => kies(e.target.files?.[0])} />
      </label>}
    {blob && <div className="flex shrink-0 items-center gap-2 border-t p-2">
      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{data.naam}</span>
      <Button variant="outline" className="h-11" onClick={() => update({ wire: !wire })}>{wire ? "Massief" : "Draadmodel"}</Button>
      <label className="inline-flex h-11 cursor-pointer items-center gap-1 rounded-md border px-3 text-sm font-medium hover:bg-muted"><Upload className="h-4 w-4" />Ander<input type="file" accept=".stl" className="hidden" onChange={(e) => kies(e.target.files?.[0])} /></label>
      <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Model verwijderen" onClick={() => { deleteFile(key).catch(() => {}); setBlob(null); update({ has: false, naam: "" }); }}><Trash2 className="h-4 w-4" /></Button>
    </div>}
  </div>;
}

/* ---------- Periodiek systeem ---------- */
const CAT_KLEUR: Record<ElCat, string> = { alkali: "#F59E0B", aardalkali: "#FBBF24", overgang: "#60A5FA", metaal: "#94A3B8", halfmetaal: "#2DD4BF", nietmetaal: "#4ADE80", halogeen: "#A3E635", edelgas: "#C084FC", lanthanide: "#F472B6", actinide: "#FB7185" };
export function Periodiek({ data, update }: WidgetProps) {
  const sel: number | null = data.sel ?? null;
  const blind = data.blind === true;
  const filter: ElCat | null = data.filter ?? null;
  const e = sel ? ELEMENTEN[sel - 1] : null;
  return <div className="flex h-full flex-col gap-2 p-2" style={{ containerType: "size" }}>
    <div className="sb-tool-scroll flex shrink-0 items-center gap-1 overflow-x-auto">
      {(Object.keys(CAT_NAAM) as ElCat[]).map((c) => <button key={c} onClick={() => update({ filter: filter === c ? null : c })}
        className={cn("shrink-0 rounded-full px-2 py-1 !min-h-0 text-xs font-semibold", filter === c ? "ring-2 ring-foreground" : "")} style={{ background: CAT_KLEUR[c] + "55" }}>{CAT_NAAM[c]}</button>)}
      <Button variant="outline" className="sticky right-0 ml-auto h-9 shrink-0 gap-1 bg-card text-xs" onClick={() => update({ blind: !blind })}>{blind ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}{blind ? "Symbolen tonen" : "Symbolen verbergen"}</Button>
    </div>
    <div className="grid min-h-0 flex-1 gap-[2px]" style={{ gridTemplateColumns: "repeat(18,minmax(0,1fr))", gridTemplateRows: "repeat(10,minmax(0,1fr))" }}>
      {ELEMENTEN.map((el, i) => { const z = i + 1; const [r, c] = elementPos(z); const cat = elementCat(z);
        return <button key={z} onClick={() => update({ sel: sel === z ? null : z })} title={blind ? undefined : el[1]}
          className={cn("flex flex-col items-center justify-center overflow-hidden rounded-[3px] leading-none text-slate-900 transition", sel === z && "ring-2 ring-foreground z-10", filter && filter !== cat && "opacity-20")}
          style={{ gridRow: r, gridColumn: c, background: CAT_KLEUR[cat], fontSize: "min(2.2cqw,3.4cqh)" }}>
          <span style={{ fontSize: "0.55em" }}>{z}</span><b>{blind && sel !== z ? "?" : el[0]}</b>
        </button>; })}
      {e && sel && <div className="flex flex-col justify-center rounded-lg bg-card p-2 shadow" style={{ gridRow: "1 / 4", gridColumn: "4 / 12" }}>
        <div className="flex items-baseline gap-2"><span className="font-black text-primary" style={{ fontSize: "min(6cqw,9cqh)" }}>{e[0]}</span><span className="font-bold" style={{ fontSize: "min(2.6cqw,4cqh)" }}>{e[1]}</span></div>
        <span className="text-muted-foreground" style={{ fontSize: "min(1.8cqw,3cqh)" }}>Atoomnummer {sel} · {CAT_NAAM[elementCat(sel)]}{e[2] ? ` · ${e[2]}` : ""}</span>
      </div>}
    </div>
  </div>;
}

/* ---------- Tijdvakken ---------- */
export function Tijdvakken({ data, update }: WidgetProps) {
  const sel: number | null = data.sel ?? null;
  const items: { jaar: number; tekst: string }[] = Array.isArray(data.items) ? data.items : [];
  const [jaar, setJaar] = useState(""); const [tekst, setTekst] = useState("");
  const tv = sel ? TIJDVAKKEN[sel - 1] : null;
  const voeg = () => { const j = parseInt(jaar, 10); if (!Number.isFinite(j) || !tekst.trim()) return; update({ items: [...items, { jaar: j, tekst: tekst.trim() }].sort((a, b) => a.jaar - b.jaar), sel: tijdvakVoor(j) }); setJaar(""); setTekst(""); };
  return <div className="flex h-full flex-col gap-2 p-2" style={{ containerType: "size" }}>
    <div className="grid shrink-0 gap-1" style={{ gridTemplateColumns: "repeat(10,1fr)" }}>
      {TIJDVAKKEN.map((t, i) => <button key={t.naam} onClick={() => update({ sel: sel === i + 1 ? null : i + 1 })}
        className={cn("flex min-h-14 flex-col items-center justify-center rounded-lg border p-1 text-center transition", sel === i + 1 ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary")}>
        <b style={{ fontSize: "min(3cqw,22px)" }}>{i + 1}</b><span className="leading-tight" style={{ fontSize: "min(1.4cqw,12px)" }}>{t.naam}</span>
      </button>)}
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto rounded-lg bg-muted/40 p-3">
      {tv ? <>
        <p className="font-bold text-primary" style={{ fontSize: "min(4cqw,28px)" }}>{sel}. Tijd van {tv.naam}</p>
        <p className="text-muted-foreground" style={{ fontSize: "min(2.4cqw,18px)" }}>{tv.periode}</p>
        <ul className="mt-2 list-disc pl-5" style={{ fontSize: "min(2.6cqw,20px)" }}>{tv.kenmerken.map((k) => <li key={k}>{k}</li>)}</ul>
      </> : <p className="text-muted-foreground">Tik op een tijdvak voor de kenmerken.</p>}
      {items.filter((it) => !sel || tijdvakVoor(it.jaar) === sel).map((it, i) => <div key={i} className="mt-2 flex items-center gap-2 rounded-md bg-card px-2 py-1">
        <b className="text-accent">{it.jaar}</b><span className="flex-1">{it.tekst}</span>
        <button aria-label="Verwijderen" className="p-2 text-muted-foreground" onClick={() => update({ items: items.filter((x) => x !== it) })}><Trash2 className="h-4 w-4" /></button>
      </div>)}
    </div>
    <div className="flex shrink-0 gap-1">
      <input value={jaar} onChange={(e) => setJaar(e.target.value)} placeholder="Jaar" inputMode="numeric" className="sb-selectable w-20 rounded-md border bg-background px-2 text-base" />
      <input value={tekst} onChange={(e) => setTekst(e.target.value)} onKeyDown={(e) => e.key === "Enter" && voeg()} placeholder="Gebeurtenis, bijv. Slag bij Nieuwpoort" className="sb-selectable min-w-0 flex-1 rounded-md border bg-background px-2 text-base" />
      <Button className="h-11 w-11" size="icon" aria-label="Gebeurtenis toevoegen" onClick={voeg}><Plus className="h-5 w-5" /></Button>
    </div>
  </div>;
}
