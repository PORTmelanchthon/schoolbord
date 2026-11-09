import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardPaste, ImagePlus, Minus, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { WidgetProps } from "../registry";
import { deleteFile, getFile, putFile } from "../files";

const MAX = 15_000_000;

export function Screenshot({ widget, data, update }: WidgetProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const pdf = data.kind === "pdf";
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [over, setOver] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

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
    try { await putFile(widget.id, blob); setZoom(1); setPos({ x: 0, y: 0 }); setPage(1); update({ has: true, kind: isPdf ? "pdf" : "img", v: Date.now() }); }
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

  const go = (n: number) => { setPage(Math.max(1, Math.min(pages || 1, n))); setZoom(1); setPos({ x: 0, y: 0 }); };

  const remove = async () => { await deleteFile(widget.id).catch(() => {}); update({ has: false }); };

  return (
    <div ref={root} tabIndex={0} className="sb-shot relative flex h-full min-h-0 flex-col outline-none"
      onPointerDown={() => root.current?.focus({ preventScroll: true })}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); save(e.dataTransfer.files[0]); }}>
      <input ref={input} type="file" accept="image/*,application/pdf,.pdf" hidden onChange={(e) => { save(e.target.files?.[0]); e.target.value = ""; }} />
      {url ? <>
        <div className="relative min-h-0 flex-1 touch-none overflow-hidden bg-muted/40"
          onWheel={(e) => setZoom((z) => Math.min(5, Math.max(1, z - e.deltaY * 0.002)))}
          onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }; }}
          onPointerMove={(e) => { const d = drag.current; if (d && zoom > 1) setPos({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y }); }}
          onPointerUp={() => { drag.current = null; }}>
          <div className="absolute inset-0" style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})`, cursor: zoom > 1 ? "grab" : "default" }}>
            {pdf ? <PdfPage url={url} page={page} onPages={setPages} />
              : <img src={url} alt="Geplakte afbeelding" draggable={false} className="h-full w-full select-none object-contain" />}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-t p-2">
          {pdf && <>
            <Button variant="secondary" size="icon" className="h-11 w-11" aria-label="Vorige pagina" disabled={page <= 1} onClick={() => go(page - 1)}><ChevronLeft /></Button>
            <span className="min-w-16 text-center text-sm font-semibold tabular-nums">{page} / {pages || "…"}</span>
            <Button variant="secondary" size="icon" className="h-11 w-11" aria-label="Volgende pagina" disabled={!pages || page >= pages} onClick={() => go(page + 1)}><ChevronRight /></Button>
          </>}
          <Button variant="secondary" size="icon" className="h-11 w-11" aria-label="Uitzoomen" disabled={zoom <= 1} onClick={() => { const z = Math.max(1, zoom - 0.5); setZoom(z); if (z === 1) setPos({ x: 0, y: 0 }); }}><Minus /></Button>
          <span className="w-12 text-center text-sm font-semibold tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button variant="secondary" size="icon" className="h-11 w-11" aria-label="Inzoomen" disabled={zoom >= 5} onClick={() => setZoom(Math.min(5, zoom + 0.5))}><Plus /></Button>
          <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Zoom herstellen" onClick={() => { setZoom(1); setPos({ x: 0, y: 0 }); }}><RotateCcw /></Button>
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

/** Renders one PDF page to a canvas (pdf.js loaded only in the browser). */
function PdfPage({ url, page, onPages }: { url: string; page: number; onPages: (n: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [doc, setDoc] = useState<any>(null);
  const [fout, setFout] = useState(false);
  useEffect(() => {
    let live = true; setDoc(null); setFout(false);
    (async () => {
      const lib = await import("pdfjs-dist");
      const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
      lib.GlobalWorkerOptions.workerSrc = worker.default;
      const d = await lib.getDocument(url).promise;
      if (live) { setDoc(d); onPages(d.numPages); }
    })().catch(() => live && setFout(true));
    return () => { live = false; };
  }, [url]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!doc || !canvas.current) return;
    let task: { cancel: () => void; promise: Promise<void> } | null = null, live = true;
    doc.getPage(Math.min(page, doc.numPages)).then((p: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
      if (!live || !canvas.current) return;
      const vp = p.getViewport({ scale: 2.5 });
      const c = canvas.current; c.width = vp.width; c.height = vp.height;
      task = p.render({ canvasContext: c.getContext("2d")!, viewport: vp });
      task!.promise.catch(() => {});
    });
    return () => { live = false; task?.cancel(); };
  }, [doc, page]);
  if (fout) return <div className="flex h-full items-center justify-center p-4 text-center text-sm">Deze PDF kon niet worden geopend.</div>;
  return <div className="flex h-full w-full items-center justify-center p-2">
    {!doc && <span className="text-sm text-muted-foreground">PDF laden…</span>}
    <canvas ref={canvas} aria-label={`PDF pagina ${page}`} className={doc ? "max-h-full max-w-full bg-white object-contain shadow" : "hidden"} />
  </div>;
}
