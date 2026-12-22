import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, Cloud, Copy, Download, Eye, EyeOff, ImageDown, Play, QrCode, Square, Star, Trash2, Users, X, Merge } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WidgetProps } from "../registry";
import { WordCloud } from "../components/WordCloud";
import { confirmDialog } from "../components/ConfirmDialog";
import { createWordcloudRound, getBoardRound, getTeacherOverview, manageWordcloudRound } from "../wordcloud.functions";
import { canonicalWord, downloadCloudPng, downloadCsv, normalizeWord, remainingTime, wordsToCsv, type BoardRoundState, type TeacherOverviewState } from "../wordcloud";
import { useNow } from "../hooks";
import { bewaarRonde, leesRonde, type Ronde } from "../wolkronde";
type ActiveSession = Ronde;
type Action = "close" | "start" | "close_admission" | "remove_participant" | "hide_word" | "restore_word" | "spotlight" | "merge_words" | "next_question";
export function Woordwolk({ widget, data, update }: WidgetProps) {
  const createFn = createWordcloudRound, pollFn = getBoardRound, manageFn = manageWordcloudRound, overviewFn = getTeacherOverview;
  const [session, setSession] = useState<ActiveSession | null>(() => leesRonde(widget.id)), [board, setBoard] = useState<BoardRoundState | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [qr, setQr] = useState(""), [showQr, setShowQr] = useState(true);
  const [selected, setSelected] = useState(""), [showHidden, setShowHidden] = useState(false), [overview, setOverview] = useState<TeacherOverviewState | null>(null), [mergeTarget, setMergeTarget] = useState("");
  const [next, setNext] = useState(false), [nextQuestion, setNextQuestion] = useState(""), [copied, setCopied] = useState(false);
  const sessionRef = useRef<ActiveSession | null>(session), cloudRef = useRef<HTMLDivElement>(null);
  const now = useNow(1000);
  // De ronde loopt door bij inklappen, van klas wisselen en verversen; wolkronde.ts ruimt op als het widget echt weg is.
  useEffect(() => { sessionRef.current = session; }, [session]);
  useEffect(() => { if (!session) return; let cancelled = false; void QRCode.toDataURL(`${location.origin}${import.meta.env.BASE_URL}meedoen#${session.code}`, { margin: 2, width: 900 }).then(url => { if (!cancelled) setQr(url); }); return () => { cancelled = true; }; }, [session]);
  const refresh = useCallback(async (active: ActiveSession) => { try { const res = await pollFn({ data: active }); if (sessionRef.current?.code !== active.code) return; if (res.ok) { setBoard(res.board); setError(""); } else setError(res.error); } catch { setError("Tijdelijk geen contact. Opnieuw proberen…"); } }, [pollFn]);
  useEffect(() => { if (!session) return; let running = false; const poll = async () => { if (running) return; running = true; await refresh(session); running = false; }; void poll(); const timer = setInterval(() => { void poll(); }, 2000); return () => clearInterval(timer); }, [session, refresh]);
  const open = async () => { if (busy) return; setBusy(true); setError(""); try { const res = await createFn({ data: { question: String(data.question ?? "").trim(), limit: Number(data.limit ?? 3), filter: data.filter !== false, minutes: Number(data.minutes ?? 5), anonymous: data.anonymous === true, shareWords: data.shareWords === true } }); const active = { code: res.board.code, hostToken: res.hostToken }; sessionRef.current = active; bewaarRonde(widget.id, active); setSession(active); setBoard(res.board); setShowQr(true); } catch { setError("De ronde kon niet worden gestart. Probeer opnieuw."); } finally { setBusy(false); } };
  const action = async (kind: Action, extra: { word?: string; target?: string; participantId?: string; question?: string; minutes?: number } = {}) => {
    if (!session || busy) return; setBusy(true); setError("");
    try { const res = await manageFn({ data: { ...session, action: kind, ...extra } }); if (res.ok && res.board) { setBoard(res.board); setSelected(""); setOverview(null); setNext(false); } else if (!res.ok) setError(res.error); } catch { setError("Actie mislukt. Probeer opnieuw."); } finally { setBusy(false); }
  };
  const stopRonde = () => { sessionRef.current = null; bewaarRonde(widget.id, null); setSession(null); setBoard(null); };
  const clear = async () => { if (!await confirmDialog("Woordwolk wissen?", { body: "Alle namen, antwoorden en stemmen verdwijnen.", ok: "Wis ronde" })) return; if (!session) return; try { const res = await manageFn({ data: { ...session, action: "clear" } }); if (!res.ok) { setError(res.error); return; } stopRonde(); setSelected(""); setOverview(null); } catch { setError("Wissen lukt niet. Probeer opnieuw."); } };
  const privateOverview = async () => { if (!session) return; try { const res = await overviewFn({ data: session }); if (res.ok) setOverview(res.overview); else setError(res.error); } catch { setError("Privéoverzicht niet bereikbaar."); } };
  const copyTeacher = async () => { if (!session) return; try { await navigator.clipboard.writeText(`${location.origin}${import.meta.env.BASE_URL}meedoen#${session.code}/${session.hostToken}`); setCopied(true); setTimeout(() => setCopied(false), 3000); } catch { setError("Kopiëren lukt niet."); } };
  const png = async () => { if (!cloudRef.current) return; try { await downloadCloudPng(cloudRef.current); } catch { setError("Afbeelding opslaan lukt niet. Probeer opnieuw."); } };
  const field = "w-full rounded-lg border border-input bg-background p-3 text-base outline-none focus:ring-2 focus:ring-ring";
  const icon = (label: string, child: React.ReactNode, fn: () => void, disabled = false) => <Button variant="ghost" size="icon" aria-label={label} title={label} disabled={busy || disabled} onClick={fn}>{child}</Button>;
  if (session && !board) return <div className="sb-wolk flex h-full flex-col items-center justify-center gap-4 p-4 text-center">
    <p role="status" className="text-lg font-semibold">{error || `Ronde ${session.code} wordt opgehaald…`}</p>
    {error && <Button variant="secondary" onClick={() => { stopRonde(); setError(""); }}>Nieuwe ronde</Button>}
  </div>;
  if (!session || !board) return <div className="sb-wolk sb-wolk-setup flex h-full min-h-0 flex-col">
    <div className="min-h-0 flex-1 space-y-4 overflow-auto p-4">
      <div className="flex items-center gap-3 text-primary"><Cloud className="h-9 w-9" /><h2 className="text-2xl font-bold">Woordwolk</h2></div>
      <label className="grid gap-2 font-semibold">Vraag aan de klas<input aria-label="Vraag aan de klas" maxLength={160} value={String(data.question ?? "")} onChange={e => update({ question: e.target.value })} placeholder="Waar denk je aan bij…?" className={field} /></label>
      <div className="grid grid-cols-2 gap-3"><label className="grid gap-2">Antwoorden per leerling<select aria-label="Antwoorden per leerling" className={field} value={Number(data.limit ?? 3)} onChange={e => update({ limit: Number(e.target.value) })}>{[1,2,3].map(n => <option key={n} value={n}>{n}</option>)}</select></label><label className="grid gap-2">Tijd per vraag<select aria-label="Tijd per vraag" className={field} value={Number(data.minutes ?? 5)} onChange={e => update({ minutes: Number(e.target.value) })}>{[1,2,3,5,10,15,30,60].map(n => <option key={n} value={n}>{n} min</option>)}</select></label></div>
      <label className="flex items-center gap-3"><input type="checkbox" checked={data.anonymous === true} onChange={e => update({ anonymous: e.target.checked })} className="h-5 w-5 accent-primary" />Anoniem (geen namen vragen)</label>
      <label className="flex items-center gap-3"><input type="checkbox" checked={data.shareWords === true} onChange={e => update({ shareWords: e.target.checked })} className="h-5 w-5 accent-primary" />Leerlingen zien elkaars woorden</label>
      <label className="flex items-center gap-3"><input type="checkbox" checked={data.filter !== false} onChange={e => update({ filter: e.target.checked })} className="h-5 w-5 accent-primary" />Taalfilter</label>
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div><footer className="shrink-0 border-t p-3"><Button className="min-h-14 w-full" disabled={busy || !String(data.question ?? "").trim()} onClick={() => { void open(); }}><Play />{busy ? "Starten…" : "Start woordwolk"}</Button></footer>
  </div>;
  const lobby = board.phase === "lobby", closed = board.phase === "closed", hasWords = board.words.length > 0;
  const link = typeof location !== "undefined" ? `${location.host}${import.meta.env.BASE_URL}meedoen` : "schoolbord.melanchthon.xyz/meedoen";
  return <div className="sb-wolk flex h-full min-h-0 flex-col">
    <header className="shrink-0 border-b p-3"><h2 className="break-words text-xl font-bold text-primary">{lobby ? "Wachtkamer" : board.question}</h2><div className="mt-2 flex flex-wrap items-center gap-1"><span className="mr-auto text-sm text-muted-foreground">{board.participants} deelnemers{!lobby && ` · ${board.answered} ingestuurd`}</span>{!lobby && <span className="font-mono text-primary">{closed ? "Gesloten" : remainingTime(board.expiresAt, now)}</span>}
      {!lobby && icon(showQr ? "QR-code verbergen" : "QR-code tonen", <QrCode />, () => setShowQr(v => !v))}
      {icon("Privélink voor docent kopiëren", copied ? <Check /> : <Copy />, () => { void copyTeacher(); })}
      {!lobby && icon("Opslaan als afbeelding", <ImageDown />, () => { void png(); }, !hasWords)}
      {!lobby && icon("Woorden exporteren", <Download />, () => downloadCsv(wordsToCsv(board.words), "schoolbord-woordwolk.csv"), !hasWords)}
      {icon("Ronde wissen", <Trash2 />, () => { void clear(); })}
    </div></header>
    {error && <p role="alert" className="shrink-0 bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}
    <div className={`sb-wolk-stage relative flex min-h-0 flex-1 ${lobby || !hasWords ? "sb-wolk-lobby" : "sb-wolk-live"}`}>
      {(lobby || (showQr && !closed)) && <div className={`sb-wolk-qr ${lobby || !hasWords ? "sb-wolk-qr-large" : "sb-wolk-qr-small"}`}>
        {qr && <img src={qr} alt="QR-code voor leerlingen" className="aspect-square rounded-lg bg-card" />}<div className="min-w-0 text-center"><p className="text-sm text-muted-foreground">Pincode</p><p className="sb-wolk-pin font-mono font-bold text-primary">{board.code}</p><a href={`${import.meta.env.BASE_URL}meedoen#${board.code}`} target="_blank" rel="noreferrer" className="sb-wolk-link text-primary underline">{link}</a></div>
      </div>}
      {lobby && <div className="sb-wolk-people min-h-0 flex-1 overflow-auto p-3">{!board.anonymous && <div className="flex flex-wrap content-start gap-2">{board.lobbyPeople?.map(p => <div key={p.id} className="flex items-center gap-2 rounded-lg border bg-secondary px-3 py-1"><span className="break-words font-semibold">{p.name}</span>{icon(`${p.name} verwijderen`, <X />, () => { void action("remove_participant", { participantId: p.id }); })}</div>)}</div>}{board.participants === 0 && <p className="text-center text-muted-foreground">Wachten op de klas…</p>}{board.anonymous && <p className="text-center text-muted-foreground">Anonieme deelname · {board.participants} leerlingen</p>}</div>}
      {!lobby && <div ref={cloudRef} className="relative min-h-0 flex-1 bg-card">{hasWords ? <WordCloud words={board.words} spotlight={board.spotlight ?? null} onSelect={word => { setSelected(word); setOverview(null); setMergeTarget(""); }} onMerge={(word, target) => { void action("merge_words", { word, target }); }} /> : <div className="flex h-full items-center justify-center p-4 text-muted-foreground">{closed ? "Geen woorden ingestuurd" : "De eerste woorden komen zo…"}</div>}</div>}
      {selected && <div role="dialog" aria-label="Woordacties" className="absolute inset-x-3 bottom-3 z-20 max-h-full space-y-2 overflow-auto rounded-lg border bg-popover p-3 text-popover-foreground shadow-xl"><div className="flex items-center"><strong className="min-w-0 flex-1 break-words">{selected}</strong>{icon("Woordmenu sluiten", <X />, () => { setSelected(""); setOverview(null); })}</div><div className="flex flex-wrap gap-2"><Button variant="secondary" disabled={busy} onClick={() => { void action("hide_word", { word: selected }); }}><EyeOff />Verbergen</Button><Button variant="secondary" disabled={busy} onClick={() => { void action("spotlight", { word: selected }); }}><Star />Uitlichten</Button>{!board.anonymous && <Button variant="secondary" onClick={() => { void privateOverview(); }}><Users />Wie stuurde dit?</Button>}</div><div className="flex gap-2"><select aria-label="Samenvoegen met" className={field} value={mergeTarget} onChange={e => setMergeTarget(e.target.value)}><option value="">Samenvoegen met…</option>{board.words.filter(w => w.text !== selected).map(w => <option key={w.text}>{w.text}</option>)}</select><Button variant="secondary" aria-label="Woorden samenvoegen" title="Woorden samenvoegen" disabled={!mergeTarget || busy} onClick={() => { void action("merge_words", { word: selected, target: mergeTarget }); }}><Merge /></Button></div>{overview && <p className="text-sm">{overview.submissions.filter(s => canonicalWord(s.text, overview.aliases) === normalizeWord(selected) && !s.blocked && !s.removed).map(s => s.name).join(", ") || "Geen directe inzenders"}</p>}</div>}
    </div>
    {!lobby && !!board.hiddenWords?.length && <div className="shrink-0 border-t px-3 py-1"><Button variant="ghost" onClick={() => setShowHidden(v => !v)}><EyeOff />Verborgen ({board.hiddenWords.length})</Button>{showHidden && <div className="flex max-h-24 flex-wrap gap-2 overflow-auto py-2">{board.hiddenWords.map(w => <Button key={w.text} variant="secondary" onClick={() => { void action("restore_word", { word: w.text }); }}><Eye />{w.text} ({w.count})</Button>)}</div>}</div>}
    {next && <form className="flex shrink-0 gap-2 border-t p-3" onSubmit={e => { e.preventDefault(); void action("next_question", { question: nextQuestion, minutes: Number(data.minutes ?? 5) }); }}><input aria-label="Nieuwe vraag" autoFocus className={field} maxLength={160} value={nextQuestion} onChange={e => setNextQuestion(e.target.value)} placeholder="Nieuwe vraag" /><Button type="submit" disabled={!nextQuestion.trim() || busy}><Play /></Button><Button type="button" variant="ghost" aria-label="Annuleren" onClick={() => setNext(false)}><X /></Button></form>}
    <footer className="sb-wolk-footer flex shrink-0 flex-wrap gap-2 border-t p-3">
      {lobby ? <><Button variant="secondary" disabled={!board.admissionOpen || busy} onClick={() => { void action("close_admission"); }}>{board.admissionOpen ? "Deelname sluiten" : "Deelname gesloten"}</Button><Button className="ml-auto" disabled={busy} onClick={() => { void action("start"); }}><Play />Start vraag</Button></> : <>{board.spotlight && <Button variant="ghost" onClick={() => { void action("spotlight"); }}><X />Uitlichten stoppen</Button>}{!closed && <Button variant="secondary" disabled={busy} onClick={() => { void action("close"); }}><Square />Sluit inzenden</Button>}<Button className="ml-auto" disabled={busy} onClick={() => { setNext(v => !v); setNextQuestion(""); }}><Play />Volgende vraag</Button></>}
    </footer>
  </div>;
}
