import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, Cloud, Copy, Download, Play, QrCode, ShieldCheck, Square, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WidgetProps } from "../registry";
import { WordCloud } from "../components/WordCloud";
import { confirmDialog } from "../components/ConfirmDialog";
import { createCloudHost, downloadCsv, type CloudHost, type HostView } from "../wordcloud-connection";
import { publicRound, wordCsv } from "../wordcloud";
import { useNow } from "../hooks";

export function Woordwolk({ data, update }: WidgetProps) {
  const host = useRef<CloudHost | null>(null);
  const alive = useRef(true);
  const [view, setView] = useState<HostView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [qr, setQr] = useState("");
  const [showQr, setShowQr] = useState(true);
  const [copied, setCopied] = useState(false);
  const now = useNow(1000);
  useEffect(() => { alive.current = true; return () => { alive.current = false; host.current?.destroy(); host.current = null; }; }, []);
  useEffect(() => {
    if (!view?.ready) return;
    let cancelled = false;
    void QRCode.toDataURL(`${location.origin}/meedoen#${view.code}`, { margin: 2, width: 720 }).then((url) => { if (!cancelled) setQr(url); });
    return () => { cancelled = true; };
  }, [view?.code, view?.ready]);
  const open = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const session = await createCloudHost(String(data.question ?? ""), Number(data.limit ?? 3), data.filter !== false, Number(data.minutes ?? 30), (next) => { if (alive.current) setView(next); });
      if (!alive.current) session.destroy(); else host.current = session;
    } catch { setError("De ronde kon niet worden geopend. Probeer opnieuw."); }
    finally { if (alive.current) setBusy(false); }
  };
  const clear = async () => {
    if (!await confirmDialog("Woordwolk wissen?", { body: "Alle namen, antwoorden en stemmen verdwijnen. De oude meedoelink werkt daarna niet meer.", ok: "Wis ronde" })) return;
    host.current?.destroy(); host.current = null; setView(null); setQr(""); setCopied(false); setShowQr(true);
  };
  const copyTeacher = async () => {
    if (!view) return;
    try { await navigator.clipboard.writeText(`${location.origin}/meedoen#${view.code}/${view.token}`); setCopied(true); }
    catch { setError("Kopiëren lukt niet. Sta klembordtoegang toe en probeer opnieuw."); }
  };
  const field = "w-full rounded-lg border border-input bg-background p-3 text-base outline-none focus:ring-2 focus:ring-ring";
  if (!view) return <div className="sb-wolk flex h-full min-h-0 flex-col gap-4 overflow-auto p-5">
    <div className="flex items-center gap-3 text-primary"><Cloud className="h-10 w-10" /><h2 className="text-2xl font-bold">Woordwolk</h2></div>
    <label className="grid gap-2 font-semibold">Vraag aan de klas<input aria-label="Vraag aan de klas" maxLength={160} value={String(data.question ?? "")} onChange={(e) => update({ question: e.target.value })} placeholder="Waar denk je aan bij…?" className={field} /></label>
    <div className="grid grid-cols-2 gap-3">
      <label className="grid gap-2">Antwoorden per leerling<select aria-label="Antwoorden per leerling" className={field} value={Number(data.limit ?? 3)} onChange={(e) => update({ limit: Number(e.target.value) })}>{[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
      <label className="grid gap-2">Ronde sluit na<select aria-label="Ronde sluit na" className={field} value={Number(data.minutes ?? 30)} onChange={(e) => update({ minutes: Number(e.target.value) })}>{[15, 30, 60].map((n) => <option key={n} value={n}>{n} minuten</option>)}</select></label>
    </div>
    <label className="flex items-center gap-3"><input type="checkbox" checked={data.filter !== false} onChange={(e) => update({ filter: e.target.checked })} className="h-5 w-5 accent-primary" />Basis-taalfilter</label>
    <p className="text-sm text-muted-foreground">Namen zijn zelf opgegeven. Antwoorden blijven alleen tijdens deze ronde in het geheugen; herladen of verwijderen wist de ronde.</p>
    <p className="text-sm text-muted-foreground">De externe PeerJS-verbindingsdienst helpt apparaten elkaar te vinden. Sommige schoolnetwerken blokkeren rechtstreeks meedoen.</p>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <Button className="mt-auto min-h-12 w-full" disabled={busy || !String(data.question ?? "").trim()} onClick={() => { void open(); }}><QrCode />{busy ? "Verbinden…" : "Namenronde openen"}</Button>
  </div>;
  const round = view.round, summary = publicRound(round);
  const lobby = round.phase === "lobby", closed = round.phase === "closed";
  return <div className="sb-wolk flex h-full min-h-0 flex-col">
    <header className="shrink-0 border-b p-3">
      <h2 className="break-words text-xl font-bold text-primary">{round.question}</h2>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-auto flex items-center gap-2 text-muted-foreground"><span className={`h-2 w-2 rounded-full ${closed ? "bg-muted-foreground" : "bg-success"}`} />{lobby ? "Namen controleren" : closed ? "Ronde gesloten" : `${summary.answered}/${summary.participants} ingestuurd`}</span>
        {!closed && <span className="text-muted-foreground">{Math.max(0, Math.ceil((view.expiresAt - now) / 60000))} min</span>}
        <Button variant="ghost" size="icon" title={lobby ? showQr ? "QR-code verbergen" : "QR-code tonen" : "Namenronde gesloten"} aria-label={showQr ? "QR-code verbergen" : "QR-code tonen"} onClick={() => setShowQr(!showQr)} disabled={!lobby}><QrCode /></Button>
        <Button variant="ghost" size="icon" title="Woorden en aantallen exporteren" aria-label="Woorden en aantallen exporteren" disabled={!summary.words.length} onClick={() => downloadCsv(wordCsv(round), "schoolbord-woordwolk.csv")}><Download /></Button>
        <Button variant="ghost" size="icon" title="Ronde wissen" aria-label="Ronde wissen" onClick={() => { void clear(); }}><Trash2 /></Button>
      </div>
    </header>
    {view.error || error ? <p role="alert" className="shrink-0 bg-destructive/10 p-3 text-sm text-destructive">{view.error || error}</p> : null}
    {!view.ready ? <div className="flex flex-1 items-center justify-center p-4 text-muted-foreground">Verbinding openen…</div> : <>
      {lobby ? <div className="min-h-0 flex-1 overflow-auto p-4">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-4">
          {showQr && qr && <img src={qr} alt="QR-code voor leerlingen" className="aspect-square shrink-0 rounded-lg bg-card" style={{ width: "clamp(9rem, 45cqmin, 30rem)" }} />}
          <div className="min-w-0"><p className="font-semibold text-primary" style={{ fontSize: "clamp(1rem, 3cqmin, 2rem)" }}>Meedoen aan deze ronde</p><p className="sb-selectable break-all font-mono" style={{ fontSize: "clamp(1.125rem, 4.5cqmin, 3rem)" }}>{view.code}</p><p className="text-muted-foreground" style={{ fontSize: "clamp(.875rem, 2.5cqmin, 1.5rem)" }}>schoolbord.melanchthon.xyz/meedoen</p></div>
        </div>
        <div className="mb-4 border-y py-3">
          <Button variant="secondary" onClick={() => { void copyTeacher(); }}><Copy />{copied ? "Privélink gekopieerd" : "Privélink voor docent kopiëren"}</Button>
          <p className="mt-2 text-sm text-muted-foreground">Open de privélink op je eigen apparaat; deel hem niet met leerlingen.</p>
          <p className={`mt-1 flex items-center gap-2 text-sm ${view.teacherConnected ? "text-success" : "text-muted-foreground"}`}><ShieldCheck />{view.teacherConnected ? "Docentenoverzicht verbonden" : "Koppel je eigen apparaat vóór Start"}</p>
        </div>
        <div className="space-y-2">{round.people.map((p) => <div key={p.id} className="flex items-center gap-2 rounded-lg border bg-card p-2">
          <span className="min-w-0 flex-1 break-words font-semibold">{p.name}<span className="ml-2 text-xs font-normal text-muted-foreground">{!p.connected ? "niet verbonden" : p.approved ? "goedgekeurd" : "wacht"}</span></span>
          <Button variant={p.approved ? "secondary" : "default"} size="icon" aria-label={`${p.name} goedkeuren`} title="Naam goedkeuren" disabled={p.approved} onClick={() => host.current?.approve(p.id)}><Check /></Button>
          <Button variant="ghost" size="icon" aria-label={`${p.name} afwijzen`} title="Naam afwijzen" onClick={() => host.current?.reject(p.id)}><X /></Button>
        </div>)}</div>
        {!round.people.length && <p className="py-6 text-center text-muted-foreground">Wachten op de klas…</p>}
      </div> : <div className="relative min-h-0 flex-1">
        {summary.words.length ? <WordCloud words={summary.words} /> : <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground"><Cloud className="h-16 w-16 text-primary/40" /><p>{closed ? "Geen woorden ingestuurd" : "De eerste woorden komen zo…"}</p></div>}
      </div>}
      <footer className="flex shrink-0 flex-wrap items-center gap-3 border-t p-3">
        <p className="mr-auto text-sm text-muted-foreground">{lobby ? `${round.people.filter((p) => p.approved).length} namen goedgekeurd` : `${summary.words.length} woorden · alleen woorden op het bord`}</p>
        {lobby ? <Button disabled={!view.teacherConnected || !round.people.some((p) => p.approved)} onClick={() => { setShowQr(false); host.current?.start(); }}><Play />Start woordronde</Button>
          : !closed ? <Button variant="secondary" onClick={() => host.current?.close()}><Square />Sluit inzenden</Button>
          : <Button variant="secondary" onClick={() => { void clear(); }}><Trash2 />Wis ronde</Button>}
      </footer>
    </>}
  </div>;
}