import { useEffect, useRef, useState } from "react";
import { Check, Cloud, Download, Send, ShieldCheck, ThumbsUp, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { connectCloudGuest, downloadCsv, type CloudGuest, type GuestMessage } from "../wordcloud-connection";
import { cloudWords, csvCell, type Round, type StudentRound } from "../wordcloud";
import { ConfirmHost, confirmDialog } from "./ConfirmDialog";

export function WordCloudJoin() {
  const [code, setCode] = useState("");
  const [token, setToken] = useState("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [state, setState] = useState<StudentRound | null>(null);
  const [overview, setOverview] = useState<Round | null>(null);
  const [status, setStatus] = useState<"idle" | "connecting" | "connected" | "disconnected">("idle");
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState(false);
  const [sending, setSending] = useState(false);
  const guest = useRef<CloudGuest | null>(null);
  const alive = useRef(true);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const connectRef = useRef<(room: string, key: string, student: string) => Promise<void>>(async () => {});
  const onMessage = (msg: GuestMessage) => {
    if (!alive.current) return;
    if (msg.kind === "state") setState(msg.state);
    else if (msg.kind === "overview") setOverview(msg.round);
    else if (msg.kind === "result" || msg.kind === "error") {
      if (pending.current) clearTimeout(pending.current);
      setSending(false); setNotice(msg.message); setProblem(msg.kind === "error" || !msg.ok);
      if (msg.kind === "result" && msg.ok && msg.message === "Verstuurd!") setText("");
      if (msg.kind === "error" && msg.rejected) { setState(null); setOverview(null); guest.current?.destroy(); setStatus("disconnected"); }
    }
  };
  const connect = async (room: string, key: string, student: string) => {
    guest.current?.destroy(); setStatus("connecting"); setNotice(""); setState(null); setOverview(null);
    try {
      const connection = await connectCloudGuest(room, onMessage,
        () => { if (alive.current) { setStatus("connected"); guest.current?.send(key ? { kind: "teacher", token: key } : { kind: "join", name: student }); } },
        () => { if (alive.current) { setStatus("disconnected"); setState(null); setOverview(null); setSending(false); setNotice("Verbinding verbroken of ronde niet bereikbaar. Vraag je docent om een nieuwe QR-code."); setProblem(true); } });
      if (alive.current) guest.current = connection; else connection.destroy();
    } catch { setStatus("disconnected"); setNotice("Verbinden lukt niet op dit netwerk."); setProblem(true); }
  };
  connectRef.current = connect;
  useEffect(() => {
    alive.current = true;
    const [room, key] = location.hash.slice(1).split("/");
    if (room && /^[a-z2-9]{10}$/.test(room)) {
      setCode(room);
      if (key && /^[a-f0-9]{48}$/.test(key)) { setToken(key); void connectRef.current(room, key, ""); }
    }
    return () => { alive.current = false; guest.current?.destroy(); if (pending.current) clearTimeout(pending.current); };
  }, []);
  const send = (kind: "submit" | "vote", value: string) => {
    if (sending || status !== "connected") return;
    setSending(true); setNotice(""); guest.current?.send({ kind, text: value });
    pending.current = setTimeout(() => { setSending(false); setProblem(true); setNotice("Geen bevestiging ontvangen. Controleer de verbinding voordat je opnieuw verstuurt."); }, 8000);
  };
  const remove = async (word: string) => {
    if (await confirmDialog("Woord verwijderen?", { body: `‘${word}’ verdwijnt met alle bijbehorende stemmen van het bord.`, ok: "Verwijderen" })) guest.current?.send({ kind: "remove", text: word });
  };
  const field = "w-full rounded-lg border border-input bg-card px-4 py-3 text-base outline-none focus:ring-2 focus:ring-ring";
  const teacher = !!token;
  return <main className="sb-wolk-join fixed inset-0 overflow-y-auto bg-background text-foreground">
    <header className="border-b bg-primary px-5 py-4 text-primary-foreground"><div className="mx-auto flex max-w-xl items-center gap-3"><Cloud className="h-8 w-8" /><div><p className="text-sm opacity-80">Schoolbord</p><h1 className="text-xl font-bold">{teacher ? "Docentenoverzicht" : "Woordwolk"}</h1></div></div></header>
    <div className="mx-auto max-w-xl space-y-5 px-5 py-6">
      {notice && <p role={problem ? "alert" : "status"} className={`rounded-lg border p-3 ${problem ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-success/30 bg-success/10 text-foreground"}`}>{notice}</p>}
      {status === "connecting" && <p role="status" className="py-8 text-center text-muted-foreground">Verbinding maken…</p>}
      {!teacher && !state && status !== "connecting" && <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void connect(code.trim().toLowerCase(), "", name.trim()); }}>
        <label className="grid gap-2 font-semibold">Rondecode<input aria-label="Rondecode" value={code} onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z2-9]/g, "").slice(0, 10))} maxLength={10} autoCapitalize="none" autoCorrect="off" required pattern="[a-z2-9]{10}" className={`${field} font-mono`} /></label>
        <label className="grid gap-2 font-semibold">Je voornaam<input aria-label="Je voornaam" value={name} onChange={(e) => setName(e.target.value)} maxLength={32} autoComplete="given-name" required className={field} placeholder="Voornaam, eventueel achternaamletter" /></label>
        <p className="text-sm text-muted-foreground">Je docent controleert eerst je naam. Tijdens de woordronde ziet de klas alleen woorden; je docent kan zien wat jij instuurt.</p>
        <Button type="submit" className="min-h-12 w-full" disabled={code.length !== 10 || !name.trim()}><Send />Aanmelden</Button>
      </form>}
      {teacher && !overview && status !== "connecting" && <div className="space-y-3"><p className="text-muted-foreground">{status === "connected" ? "Privélink controleren…" : "Dit overzicht hoort bij één tijdelijke ronde."}</p>{status !== "connected" && <Button onClick={() => { void connect(code, token, ""); }}>Opnieuw verbinden</Button>}</div>}
      {!teacher && state && <>
        <h2 className="break-words text-2xl font-bold text-primary">{state.question}</h2>
        {status === "disconnected" ? <p className="text-destructive">Je bent niet meer verbonden met het bord.</p> : state.phase === "closed" ? <div className="flex items-center gap-3 border-y py-6 text-primary"><Check /><p>Deze ronde is gesloten.</p></div>
          : state.phase === "lobby" || !state.approved ? <div className="space-y-3 border-y py-6"><ShieldCheck className="h-10 w-10 text-primary" /><p className="text-xl font-semibold">{state.approved ? "Je naam is goedgekeurd" : "Je docent controleert je naam"}</p><p className="text-muted-foreground">{state.approved ? "Wacht tot de woordronde begint." : "Je kunt nog geen woorden insturen."}</p></div>
          : <>
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); send("submit", text); }}>
              <label className="grid gap-2 font-semibold">Jouw antwoord<input aria-label="Jouw antwoord" value={text} onChange={(e) => setText(e.target.value)} maxLength={48} className={field} placeholder="Eén, twee of drie woorden" required disabled={state.used >= state.limit} /></label>
              <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted-foreground">{state.used}/{state.limit} ingestuurd</span><Button type="submit" disabled={sending || !text.trim() || state.used >= state.limit}><Send />{sending ? "Versturen…" : "Versturen"}</Button></div>
            </form>
            {state.words.length > 0 && <section className="border-t pt-5"><h3 className="mb-3 font-semibold text-primary">Kies ook een woord</h3><div className="flex flex-wrap gap-2">{state.words.map((w) => <Button key={w.text} variant="secondary" disabled={sending || state.voted.includes(w.text)} className="h-auto min-h-11 max-w-full whitespace-normal break-words text-left" onClick={() => send("vote", w.text)}>{state.voted.includes(w.text) ? <Check /> : <ThumbsUp />}{w.text}<span className="text-xs text-muted-foreground">{w.count}</span></Button>)}</div></section>}
          </>}
      </>}
      {teacher && overview && <>
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck /><span>Privé · niet op het digibord openen</span></div>
        <h2 className="break-words text-2xl font-bold text-primary">{overview.question}</h2>
        <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm text-muted-foreground">{overview.phase === "lobby" ? "Namen controleren" : overview.phase === "closed" ? "Gesloten" : "Woordronde open"}</span><Button variant="secondary" disabled={!overview.submissions.length} onClick={() => {
          const csv = "\uFEFFNaam;Antwoord;Status\r\n" + overview.submissions.map((s) => [overview.people.find((p) => p.id === s.participant)?.name ?? "", s.text, s.blocked ? "tegengehouden" : s.removed ? "verwijderd" : "getoond"].map(csvCell).join(";")).join("\r\n");
          downloadCsv(csv, "schoolbord-prive-inzendingen.csv");
        }}><Download />Inzendingen</Button></div>
        <section><h3 className="mb-3 font-semibold">Leerlingen ({overview.people.length})</h3><div className="space-y-2">{overview.people.map((p) => <div key={p.id} className="flex items-center gap-2 rounded-lg border bg-card p-3"><div className="min-w-0 flex-1"><p className="break-words font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{p.approved ? `${overview.submissions.filter((s) => s.participant === p.id).length} antwoorden` : "Wacht op goedkeuring"}{!p.connected && " · niet verbonden"}</p></div>{overview.phase === "lobby" && <><Button variant="secondary" size="icon" aria-label={`${p.name} goedkeuren`} disabled={p.approved || status !== "connected"} onClick={() => guest.current?.send({ kind: "approve", id: p.id })}><Check /></Button><Button variant="ghost" size="icon" aria-label={`${p.name} afwijzen`} disabled={status !== "connected"} onClick={() => guest.current?.send({ kind: "reject", id: p.id })}><X /></Button></>}</div>)}</div></section>
        <section className="border-t pt-4"><h3 className="mb-3 font-semibold">Woorden en stemmen</h3>{cloudWords(overview).map((w) => <div key={w.text} className="border-b py-3"><div className="flex items-center gap-2"><p className="min-w-0 flex-1 break-words font-semibold text-primary">{w.text} <span className="text-muted-foreground">({w.count})</span></p><Button variant="ghost" size="icon" aria-label={`${w.text} verwijderen`} disabled={status !== "connected"} onClick={() => { void remove(w.text); }}><Trash2 /></Button></div><p className="break-words text-sm text-muted-foreground">{overview.submissions.filter((s) => s.text === w.text && !s.blocked && !s.removed).map((s) => overview.people.find((p) => p.id === s.participant)?.name).join(", ")}</p>{overview.votes.some((v) => v.word === w.text) && <p className="break-words text-xs text-muted-foreground">Gekozen door: {overview.votes.filter((v) => v.word === w.text).map((v) => overview.people.find((p) => p.id === v.participant)?.name).join(", ")}</p>}</div>)}</section>
        {overview.submissions.some((s) => s.blocked) && <section className="border-t pt-4"><h3 className="font-semibold text-destructive">Tegengehouden door taalfilter</h3>{overview.submissions.filter((s) => s.blocked).map((s) => <p key={s.id} className="mt-2 break-words text-sm">{overview.people.find((p) => p.id === s.participant)?.name}: {s.text}</p>)}</section>}
      </>}
      <p className="border-t pt-4 text-xs leading-relaxed text-muted-foreground">Tijdelijke ronde · geen account · geen opgeslagen antwoorden. Sluit deze pagina op een gedeeld apparaat. Namen zijn niet geverifieerd.</p>
    </div><ConfirmHost />
  </main>;
}