import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ClipboardPaste, ImagePlus, Minus, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { WidgetProps } from "../registry";
import { deleteFile, getFile, putFile } from "../files";
import { documentWidth, sectionScroll, type ViewerFit } from "../viewer";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";

const MAX = 15_000_000;

export function Screenshot({ widget, data, update }: WidgetProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const pdf = data.kind === "pdf";
  const [zoom, setZoom] = useState(1);
  const fit: ViewerFit = data.fit === "page" ? "page" : "width";
  const [aspect, setAspect] = useState(210 / 297);
  const [size, setSize] = useState({ w: 1, h: 1 });
  const [scroll, setScroll] = useState({ top: 0, max: 0 });
  const viewport = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  const measure = () => {
    const el = viewport.current;
    if (el) {
      setSize({ w: el.clientWidth, h: el.clientHeight });
      setScroll({ top: el.scrollTop, max: Math.max(0, el.scrollHeight - el.clientHeight) });
    }
  };
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, [url]);
  useEffect(() => {
    viewport.current?.scrollTo({ top: 0, left: 0 });
    measure();
  }, [url, page, fit]);
  useEffect(measure, [size.w, size.h, aspect, zoom]);
  const width = documentWidth(fit, size.w, size.h, aspect, zoom);
  const part = (direction: -1 | 1) => {
    const el = viewport.current;
    if (el) el.scrollTo({ top: sectionScroll(el.scrollTop, el.clientHeight, el.scrollHeight, direction), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  useEffect(() => {
    let u: string | null = null, live = true;
    if (data.has) getFile(widget.id).then((b) => { if (live && b) { u = URL.createObjectURL(b); setUrl(u); } }).catch(() => {});
    else setUrl(null);
    return () => { live = false; if (u) URL.revokeObjectURL(u); };
  }, [widget.id, data.has, data.v]);

  const save = async (f: Blob | null | undefined) => {
    const isPdf = !!f && (f.type === "application/pdf" || (f instanceof File && f.name.toLowerCase().endsWith(".pdf")));
    if (!f || (!isPdf && !f.type.startsWith("image/"))) { toast.error("Kies een afbeelding of een PDF."); return; }
    if (f.size > MAX) { toast.error("Bestand is te groot (max 15 MB)."); return; }
    const blob = isPdf && f.type !== "application/pdf" ? new Blob([f], { type: "application/pdf" }) : f;
    try { await putFile(widget.id, blob); setZoom(1); setPages(0); setPage(1); setAspect(210 / 297); update({ has: true, kind: isPdf ? "pdf" : "img", v: Date.now() }); }
    catch { toast.error("Opslag vol, verwijder een achtergrond of afbeelding."); }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const el = root.current, active = document.activeElement;
      const typing = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || (active as HTMLElement | null)?.isContentEditable;
      const mine = el?.contains(active);
      const lone = document.querySelectorAll(".sb-shot").length === 1;
      if (!el || (typing && !mine) || (!mine && !lone)) return;
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      if (item) { e.preventDefault(); save(item.getAsFile()); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  const pasteBtn = async () => {
    try {
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find((t) => t.startsWith("image/"));
        if (type) return save(await item.getType(type));
      }
      toast.error("Geen afbeelding op het klembord. Maak eerst een screenshot.");
    } catch { toast.info("Druk op Ctrl+V (of ⌘+V) om te plakken."); }
  };

  const go = (n: number) => { setPage(Math.max(1, Math.min(pages || 1, n))); setZoom(1); };

  const remove = async () => { await deleteFile(widget.id).catch(() => {}); update({ has: false }); };

  return (
    <div ref={root} tabIndex={0} className="sb-shot relative flex h-full min-h-0 flex-col outline-none"
      onPointerDown={() => root.current?.focus({ preventScroll: true })}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); save(e.dataTransfer.files[0]); }}>
      <input ref={input} type="file" accept="image/*,application/pdf,.pdf" hidden onChange={(e) => { save(e.target.files?.[0]); e.target.value = ""; }} />
      {url ? <>
        <div ref={viewport} className="relative min-h-0 flex-1 overflow-auto overscroll-contain bg-muted/40"
          onScroll={measure}
          onWheel={(e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(z => Math.min(5, Math.max(1, z - e.deltaY * 0.002))); } }}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse" || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, left: e.currentTarget.scrollLeft, top: e.currentTarget.scrollTop };
          }}
          onPointerMove={(e) => { const d = drag.current; if (d) { e.currentTarget.scrollLeft = d.left - (e.clientX - d.x); e.currentTarget.scrollTop = d.top - (e.clientY - d.y); } }}
          onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
          <div className="mx-auto" style={{ width, minHeight: size.h, display: "flex", alignItems: "center" }}>
            {pdf ? <PdfPage url={url} page={page} width={width} onPages={setPages} onAspect={setAspect} />
              : <img src={url} alt="Geplakte afbeelding" draggable={false} onLoad={e => { const img = e.currentTarget; if (img.naturalHeight) setAspect(img.naturalWidth / img.naturalHeight); }} className="block h-auto w-full select-none" />}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-t p-2">
          <div role="group" aria-label="Documentweergave" className="flex items-center gap-1">
            <Button variant={fit === "width" ? "default" : "ghost"} className="h-11 px-3" aria-pressed={fit === "width"} onClick={() => { update({ fit: "width" }); setZoom(1); }}>Breedte vullen</Button>
            <Button variant={fit === "page" ? "default" : "ghost"} className="h-11 px-3" aria-pressed={fit === "page"} onClick={() => { update({ fit: "page" }); setZoom(1); }}>Hele pagina</Button>
          </div>
          <Button variant="secondary" size="icon" className="h-11 w-11" aria-label="Vorig deel" title="Vorig deel" disabled={scroll.top <= 1} onClick={() => part(-1)}><ChevronUp /></Button>
          <Button variant="secondary" size="icon" className="h-11 w-11" aria-label="Volgend deel" title="Volgend deel" disabled={scroll.top >= scroll.max - 1} onClick={() => part(1)}><ChevronDown /></Button>
          {pdf && <>
            <Button variant="secondary" size="icon" className="h-11 w-11" aria-label="Vorige pagina" disabled={page <= 1} onClick={() => go(page - 1)}><ChevronLeft /></Button>
            <span className="min-w-16 text-center text-sm font-semibold tabular-nums">{page} / {pages || "…"}</span>
            <Button variant="secondary" size="icon" className="h-11 w-11" aria-label="Volgende pagina" disabled={!pages || page >= pages} onClick={() => go(page + 1)}><ChevronRight /></Button>
          </>}
          <Button variant="secondary" size="icon" className="h-11 w-11" aria-label="Uitzoomen" disabled={zoom <= 1} onClick={() => { const z = Math.max(1, zoom - 0.5); setZoom(z);  }}><Minus /></Button>
          <span className="w-12 text-center text-sm font-semibold tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button variant="secondary" size="icon" className="h-11 w-11" aria-label="Inzoomen" disabled={zoom >= 5} onClick={() => setZoom(Math.min(5, zoom + 0.5))}><Plus /></Button>
          <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Zoom herstellen" onClick={() => { setZoom(1); viewport.current?.scrollTo({ top: 0, left: 0 }); }}><RotateCcw /></Button>
          <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Vervangen" title="Vervangen" onClick={() => input.current?.click()}><ImagePlus /></Button>
          <Button variant="ghost" size="icon" className="h-11 w-11 text-destructive" aria-label="Verwijderen" title="Verwijderen" onClick={remove}><Trash2 /></Button>
        </div>
      </> : <div className={`m-3 flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-4 text-center ${over ? "border-primary bg-primary/5" : "border-border"}`}>
        <ClipboardPaste className="h-10 w-10 text-primary" />
        <p className="text-lg font-bold">Plak een screenshot of open een PDF</p>
        <p className="text-sm text-muted-foreground">Druk op <b>Ctrl+V</b>, sleep een afbeelding of PDF hierheen of kies een bestand.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button className="h-11" onClick={pasteBtn}><ClipboardPaste />Plakken</Button>
          <Button variant="secondary" className="h-11" onClick={() => input.current?.click()}><ImagePlus />Bestand kiezen</Button>
        </div>
        <p className="text-xs text-muted-foreground">Blijft alleen op dit apparaat bewaard.</p>
      </div>}
    </div>
  );
}

/** PDF.js stays browser-only; render at displayed width, with a bounded pixel budget. */
function PdfPage({ url, page, width, onPages, onAspect }: { url: string; page: number; width: number; onPages: (n: number) => void; onAspect: (n: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [fout, setFout] = useState(false);
  useEffect(() => {
    let live = true;
    let loading: ReturnType<typeof import("pdfjs-dist")["getDocument"]> | undefined;
    setDoc(null); setFout(false);
    (async () => {
      const lib = await import("pdfjs-dist");
      const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
      if (!live) return;
      lib.GlobalWorkerOptions.workerSrc = worker.default;
      loading = lib.getDocument(url);
      const d = await loading.promise;
      if (live) { setDoc(d); onPages(d.numPages); }
    })().catch(() => { if (live) setFout(true); });
    return () => { live = false; void loading?.destroy(); };
  }, [url, onPages]);
  useEffect(() => {
    if (!doc || !canvas.current || width <= 1) return;
    let task: RenderTask | null = null, live = true;
    setFout(false);
    doc.getPage(Math.min(page, doc.numPages)).then(p => {
      const c = canvas.current;
      if (!live || !c) return;
      const base = p.getViewport({ scale: 1 });
      onAspect(base.width / base.height);
      const desired = width * Math.min(window.devicePixelRatio || 1, 2);
      const pixels = Math.min(desired, 4096, Math.sqrt(12_000_000 * base.width / base.height));
      const vp = p.getViewport({ scale: pixels / base.width });
      const context = c.getContext("2d");
      if (!context) { setFout(true); return; }
      c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      task = p.render({ canvasContext: context, viewport: vp });
      return task.promise;
    }).catch(error => { if (live && error?.name !== "RenderingCancelledException") setFout(true); });
    return () => { live = false; task?.cancel(); };
  }, [doc, page, width, onAspect]);
  if (fout) return <div className="flex w-full items-center justify-center p-4 text-center text-sm">Deze PDF kon niet worden geopend.</div>;
  return <div className="w-full">
    {!doc && <span className="block p-4 text-center text-sm text-muted-foreground">PDF laden…</span>}
    <canvas ref={canvas} aria-label={`PDF pagina ${page}`} className={doc ? "block h-auto w-full bg-card" : "hidden"} />
  </div>;
}
