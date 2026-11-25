import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { useServerFn } from "@tanstack/react-start";
import { Check, Cloud, Copy, Download, Eraser, Play, QrCode, Square, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WidgetProps } from "../registry";
import { WordCloud } from "../components/WordCloud";
import { confirmDialog } from "../components/ConfirmDialog";
import { createWordcloudRound, getBoardRound, manageWordcloudRound } from "../wordcloud.functions";
import { downloadCsv, wordsToCsv, type BoardRoundState } from "../wordcloud";
import { useNow } from "../hooks";

interface ActiveSession { code: string; hostToken: string }

export function Woordwolk({ data, update }: WidgetProps) {
  const createFn = useServerFn(createWordcloudRound);
  const pollFn = useServerFn(getBoardRound);
  const manageFn = useServerFn(manageWordcloudRound);

  const [session, setSession] = useState<ActiveSession | null>(null);
  const [board, setBoard] = useState<BoardRoundState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [qr, setQr] = useState("");
  const [showQr, setShowQr] = useState(true);
  const [manageWords, setManageWords] = useState(false);
  const [copied, setCopied] = useState(false);
  const sessionRef = useRef<ActiveSession | null>(null);
  const manageFnRef = useRef(manageFn);
  manageFnRef.current = manageFn;
  const now = useNow(1000);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => () => {
    const active = sessionRef.current;
    if (active) {
      void manageFnRef.current({ data: { code: active.code, hostToken: active.hostToken, action: "clear" } }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    void QRCode.toDataURL(`${location.origin}/meedoen#${session.code}`, { margin: 2, width: 720 }).then((url) => {
      if (!cancelled) setQr(url);
    });
    return () => { cancelled = true; };
  }, [session]);

  const refresh = useCallback(async (active: ActiveSession) => {
    try {
      const res = await pollFn({ data: active });
      if (!sessionRef.current || sessionRef.current.code !== active.code) return;
      if (res.ok) { setBoard(res.board); setError(""); }
      else setError(res.error);
    } catch {
      if (sessionRef.current?.code === active.code) setError("Tijdelijk geen contact met de server. Opnieuw proberen…");
    }
  }, [pollFn]);

  useEffect(() => {
    if (!session || board?.phase !== "live") return;
    const timer = setInterval(() => { void refresh(session); }, 2000);
    return () => clearInterval(timer);
  }, [session, board?.phase, refresh]);

  const open = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const res = await createFn({
        data: {
          question: String(data.question ?? "").trim(),
          limit: Number(data.limit ?? 3),
          filter: data.filter !== false,
          minutes: Number(data.minutes ?? 30),
        },
      });
      setSession({ code: res.board.code, hostToken: res.hostToken });
      setBoard(res.board);
      setShowQr(true);
      setManageWords(false);
      setCopied(false);
    } catch {
      setError("De ronde kon niet worden gestart. Probeer opnieuw.");
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (action: "close" | "remove_word", word?: string) => {
    if (!session) return;
    try {
      const res = await manageFn({
        data: { code: session.code, hostToken: session.hostToken, action, ...(word !== undefined ? { word } : {}) },
      });
      if (res.ok && res.board) { setBoard(res.board); setError(""); }
      else if (!res.ok) setError(res.error);
    } catch {
      setError("Actie mislukt. Probeer opnieuw.");
    }
  };

  const clear = async () => {
    if (!await confirmDialog("Woordwolk wissen?", { body: "Alle namen, antwoorden en stemmen verdwijnen. De oude meedoelink werkt daarna niet meer.", ok: "Wis ronde" })) return;
    const active = session;
    sessionRef.current = null;
    setSession(null); setBoard(null); setQr(""); setCopied(false); setShowQr(true); setManageWords(false); setError("");
    if (active) void manageFn({ data: { code: active.code, hostToken: active.hostToken, action: "clear" } }).catch(() => {});
  };

  const copyTeacher = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(`${location.origin}/meedoen#${session.code}/${session.hostToken}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setError("Kopiëren lukt niet. Sta klembordtoegang toe en probeer opnieuw.");
    }
  };

  const field = "w-full rounded-lg border border-input bg-background p-3 text-base outline-none focus:ring-2 focus:ring-ring";
  if (!session || !board) return <div className="sb-wolk flex h-full min-h-0 flex-col gap-4 overflow-auto p-5">
    <div className="flex items-center gap-3 text-primary"><Cloud className="h-10 w-10" /><h2 className="text-2xl font-bold">Woordwolk</h2></div>
    <label className="grid gap-2 font-semibold">Vraag aan de klas<input aria-label="Vraag aan de klas" maxLength={160} value={String(data.question ?? "")} onChange={(e) => update({ question: e.target.value })} placeholder="Waar denk je aan bij…?" className={field} /></label>
    <div className="grid grid-cols-2 gap-3">
      <label className="grid gap-2">Antwoorden per leerling<select aria-label="Antwoorden per leerling" className={field} value={Number(data.limit ?? 3)} onChange={(e) => update({ limit: Number(e.target.value) })}>{[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
      <label className="grid gap-2">Ronde sluit na<select aria-label="Ronde sluit na" className={field} value={Number(data.minutes ?? 30)} onChange={(e) => update({ minutes: Number(e.target.value) })}>{[15, 30, 60].map((n) => <option key={n} value={n}>{n} minuten</option>)}</select></label>
    </div>
    <label className="flex items-center gap-3"><input type="checkbox" checked={data.filter !== false} onChange={(e) => update({ filter: e.target.checked })} className="h-5 w-5 accent-primary" />Basis-taalfilter</label>
    <p className="text-sm text-muted-foreground">Leerlingen doen direct mee via QR-code of pincode, op wifi, 4G en 5G. Na afloop of wissen verdwijnt alles direct.</p>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <Button className="mt-auto min-h-12 w-full" disabled={busy || !String(data.question ?? "").trim()} onClick={() => { void open(); }}><Play />{busy ? "Starten…" : "Start woordwolk"}</Button>
  </div>;

  const closed = board.phase === "closed";
  const joinHost = typeof location !== "undefined" ? `${location.host}/meedoen` : "schoolbord.melanchthon.xyz/meedoen";
  const hasWords = board.words.length > 0;

  return <div className="sb-wolk flex h-full min-h-0 flex-col">
    <header className="shrink-0 border-b p-3">
      <h2 className="break-words text-xl font-bold text-primary">{board.question}</h2>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-auto flex items-center gap-2 text-muted-foreground">
          <span className={`h-2 w-2 rounded-full ${closed ? "bg-muted-foreground" : "bg-success"}`} />
          {closed ? "Ronde gesloten" : `${board.participants} deelnemers · ${board.answered} ingestuurd`}
        </span>
        {!closed && <span className="text-muted-foreground">{Math.max(0, Math.ceil((board.expiresAt - now) / 60000))} min</span>}
        <Button variant={showQr && !closed ? "secondary" : "ghost"} size="icon" title={showQr ? "QR-code verbergen" : "QR-code tonen"} aria-label={showQr ? "QR-code verbergen" : "QR-code tonen"} onClick={() => setShowQr((v) => !v)} disabled={closed}><QrCode /></Button>
        <Button variant={manageWords ? "secondary" : "ghost"} size="icon" title="Woorden verwijderen" aria-label="Woorden verwijderen" disabled={!hasWords} onClick={() => setManageWords((v) => !v)}><Eraser /></Button>
        <Button variant="ghost" size="icon" title={copied ? "Privélink gekopieerd" : "Privélink voor docent kopiëren"} aria-label="Privélink voor docent kopiëren" onClick={() => { void copyTeacher(); }}>{copied ? <Check /> : <Copy />}</Button>
        <Button variant="ghost" size="icon" title="Woorden en aantallen exporteren" aria-label="Woorden en aantallen exporteren" disabled={!hasWords} onClick={() => downloadCsv(wordsToCsv(board.words), "schoolbord-woordwolk.csv")}><Download /></Button>
        <Button variant="ghost" size="icon" title="Ronde wissen" aria-label="Ronde wissen" onClick={() => { void clear(); }}><Trash2 /></Button>
      </div>
    </header>
    {error && <p role="alert" className="shrink-0 bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}
    <div className={`flex min-h-0 flex-1 ${hasWords && showQr && !closed ? "flex-col sm:flex-row" : "flex-col"}`}>
      {showQr && !closed && (
        <div className={`flex shrink-0 items-center justify-center gap-4 p-4 ${hasWords ? "border-b sm:border-b-0 sm:border-r sm:flex-col sm:w-[clamp(11rem,30%,19rem)]" : "flex-1 flex-wrap"}`}>
          {qr && <img src={qr} alt="QR-code voor leerlingen" className="aspect-square shrink-0 rounded-lg bg-card shadow-sm" style={{ width: hasWords ? "clamp(7rem, 26cqmin, 15rem)" : "clamp(9.5rem, 44cqmin, 24rem)" }} />}
          <div className={`min-w-0 ${hasWords ? "sm:text-center" : ""}`}>
            <p className="font-semibold text-primary" style={{ fontSize: hasWords ? "clamp(.875rem, 2.2cqmin, 1.15rem)" : "clamp(1rem, 3cqmin, 1.75rem)" }}>Pincode</p>
            <p className="sb-selectable font-mono font-bold tracking-[0.2em] text-foreground" style={{ fontSize: hasWords ? "clamp(1.75rem, 5cqmin, 2.75rem)" : "clamp(2.25rem, 8cqmin, 4.5rem)" }}>{board.code}</p>
            <p className="break-all text-muted-foreground" style={{ fontSize: hasWords ? "clamp(.75rem, 1.8cqmin, .95rem)" : "clamp(.875rem, 2.4cqmin, 1.35rem)" }}>{joinHost}</p>
          </div>
        </div>
      )}
      {(hasWords || !showQr || closed) && (
        <div className="relative min-h-0 flex-1">
          {hasWords ? <WordCloud words={board.words} /> : <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-muted-foreground"><Cloud className="h-16 w-16 text-primary/40" /><p>{closed ? "Geen woorden ingestuurd" : "De eerste woorden komen zo…"}</p></div>}
        </div>
      )}
    </div>
    {manageWords && hasWords && (
      <div className="shrink-0 border-t bg-muted/40 p-2">
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">Klik op een woord om het direct te verwijderen:</p>
        <div className="flex max-h-24 flex-wrap gap-1.5 overflow-auto">
          {board.words.map((w) => (
            <button key={w.text} type="button" onClick={() => { void runAction("remove_word", w.text); }}
              className="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-sm font-medium hover:border-destructive hover:text-destructive">
              <span>{w.text}</span><span className="text-xs text-muted-foreground">({w.count})</span><X className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>
      </div>
    )}
    <footer className="flex shrink-0 flex-wrap items-center gap-3 border-t p-3">
      <p className="mr-auto text-sm text-muted-foreground">{board.words.length} woorden · alleen woorden op het bord</p>
      {!closed
        ? <Button variant="secondary" onClick={() => { void runAction("close"); }}><Square />Sluit inzenden</Button>
        : <Button variant="secondary" onClick={() => { void clear(); }}><Trash2 />Wis ronde</Button>}
    </footer>
  </div>;
}