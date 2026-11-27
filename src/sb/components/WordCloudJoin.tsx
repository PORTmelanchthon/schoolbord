import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Cloud, Download, Send, ShieldCheck, Square, ThumbsUp, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getStudentRound, getTeacherOverview, joinWordcloudRound, manageWordcloudRound,
  submitWordcloudWord, voteWordcloudWord, getWordcloudJoinInfo,
} from "../wordcloud.functions";
import { csvCell, downloadCsv, isValidPinCode, normalizeWord, remainingTime, type StudentRoundState, type TeacherOverviewState } from "../wordcloud";
import { ConfirmHost, confirmDialog } from "./ConfirmDialog";
import { useNow } from "../hooks";

const STORAGE_PREFIX = "sb-wolk-join:";

function readSavedToken(code: string): string {
  try { return sessionStorage.getItem(STORAGE_PREFIX + code) ?? ""; } catch { return ""; }
}
function saveToken(code: string, token: string) {
  try {
    if (token) sessionStorage.setItem(STORAGE_PREFIX + code, token);
    else sessionStorage.removeItem(STORAGE_PREFIX + code);
  } catch { /* ignore private mode */ }
}

export function WordCloudJoin() {
  const now = useNow(1000);
  const infoFn = useServerFn(getWordcloudJoinInfo);
  const [info, setInfo] = useState<{ anonymous: boolean; admissionOpen: boolean } | null>(null);
  const questionRef = useRef(0);
  const joinRef = useRef<HTMLDivElement>(null);
  const joinFn = useServerFn(joinWordcloudRound);
  const studentPollFn = useServerFn(getStudentRound);
  const submitFn = useServerFn(submitWordcloudWord);
  const voteFn = useServerFn(voteWordcloudWord);
  const overviewFn = useServerFn(getTeacherOverview);
  const manageFn = useServerFn(manageWordcloudRound);

  const [code, setCode] = useState("");
  const [teacherToken, setTeacherToken] = useState("");
  const [participantToken, setParticipantToken] = useState("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [state, setState] = useState<StudentRoundState | null>(null);
  const [overview, setOverview] = useState<TeacherOverviewState | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState(false);

  const loadStudent = useCallback(async (pin: string, token: string) => {
    try {
      const res = await studentPollFn({ data: { code: pin, participantToken: token } });
      if (res.ok) {
        setState(previous => ({ ...res.state, ownName: res.state.ownName ?? previous?.ownName ?? "" }));
        if (questionRef.current && questionRef.current !== res.state.questionNumber) { setNotice(""); setText(""); }
        questionRef.current = res.state.questionNumber ?? 1;
        setProblem(false);
      } else {
        saveToken(pin, "");
        setParticipantToken("");
        setState(null);
        setNotice(res.error);
        setProblem(true);
      }
    } catch { setNotice("Verbinding tijdelijk onderbroken. We proberen opnieuw…"); setProblem(true); }
  }, [studentPollFn]);

  const loadOverview = useCallback(async (pin: string, token: string) => {
    try {
      const res = await overviewFn({ data: { code: pin, hostToken: token } });
      if (res.ok) { setOverview(res.overview); setProblem(false); }
      else { setOverview(null); setNotice(res.error); setProblem(true); }
    } catch {
      setNotice("Geen verbinding met de server. Opnieuw proberen…");
      setProblem(true);
    }
  }, [overviewFn]);

  useEffect(() => {
    const hashParts = location.hash.slice(1).split("/");
    const queryPin = new URLSearchParams(location.search).get("code") ?? "";
    const room = hashParts[0] || queryPin;
    const key = hashParts[1] ?? "";
    if (isValidPinCode(room)) {
      setCode(room);
      if (/^[a-f0-9]{48}$/.test(key)) {
        setTeacherToken(key);
        void loadOverview(room, key);
      } else {
        const saved = readSavedToken(room);
        if (/^[a-f0-9]{48}$/.test(saved)) {
          setParticipantToken(saved);
          void loadStudent(room, saved);
        }
      }
    }
  }, [loadOverview, loadStudent]);

  useEffect(() => {
    if (!participantToken || !isValidPinCode(code)) return;
    const timer = setInterval(() => { void loadStudent(code, participantToken); }, 3000);
    return () => clearInterval(timer);
  }, [code, participantToken, state?.phase, loadStudent]);

  useEffect(() => {
    if (!teacherToken || !isValidPinCode(code)) return;
    const timer = setInterval(() => { void loadOverview(code, teacherToken); }, 3000);
    return () => clearInterval(timer);
  }, [code, teacherToken, loadOverview]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setNotice(""); setProblem(false);
    try {
      const res = await joinFn({ data: { code, name: name.trim() } });
      if (res.ok) {
        setParticipantToken(res.participantToken);
        saveToken(code, res.participantToken);
        setState(res.state);
        questionRef.current = res.state.questionNumber ?? 1;
        history.replaceState(null, "", `${location.pathname}#${code}`);
      } else {
        setNotice(res.error);
        setProblem(true);
      }
    } catch {
      setNotice("Verbinden lukt even niet. Controleer je internet en probeer opnieuw.");
      setProblem(true);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !participantToken || !text.trim()) return;
    setBusy(true); setNotice(""); setProblem(false);
    try {
      const res = await submitFn({ data: { code, participantToken, text } });
      if (res.state) { const next = res.state; setState(previous => ({ ...next, ownName: previous?.ownName ?? "" })); }
      setNotice(res.message);
      setProblem(!res.ok);
      if (res.ok) setText("");
    } catch {
      setNotice("Versturen lukt even niet. Probeer opnieuw.");
      setProblem(true);
    } finally {
      setBusy(false);
    }
  };

  const handleVote = async (word: string) => {
    if (busy || !participantToken) return;
    setBusy(true); setNotice(""); setProblem(false);
    try {
      const res = await voteFn({ data: { code, participantToken, word } });
      if (res.state) { const next = res.state; setState(previous => ({ ...next, ownName: previous?.ownName ?? "" })); }
      setNotice(res.message);
      setProblem(!res.ok);
    } catch {
      setNotice("Kiezen lukt even niet. Probeer opnieuw.");
      setProblem(true);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (word: string) => {
    if (!await confirmDialog("Woord verwijderen?", { body: `‘${word}’ verdwijnt met alle bijbehorende stemmen van het bord.`, ok: "Verwijderen" })) return;
    await manageFn({ data: { code, hostToken: teacherToken, action: "remove_word", word } });
    void loadOverview(code, teacherToken);
  };

  const removePerson = async (id: string, personName: string) => {
    if (!await confirmDialog("Leerling verwijderen?", { body: `${personName} en alle antwoorden van deze leerling verdwijnen uit deze ronde.`, ok: "Verwijderen" })) return;
    await manageFn({ data: { code, hostToken: teacherToken, action: "remove_participant", participantId: id } });
    void loadOverview(code, teacherToken);
  };

  const closeRound = async () => {
    await manageFn({ data: { code, hostToken: teacherToken, action: "close" } });
    void loadOverview(code, teacherToken);
  };

  useEffect(() => {
    if (!isValidPinCode(code) || teacherToken || participantToken) { setInfo(null); return; }
    let cancelled = false;
    const timer = setTimeout(() => { void infoFn({ data: { code } }).then(res => { if (cancelled) return; if (res.ok) setInfo({ anonymous: res.anonymous, admissionOpen: res.admissionOpen }); else { setInfo(null); setNotice(res.error); setProblem(true); } }).catch(() => { if (!cancelled) { setNotice("Ronde niet bereikbaar. Probeer opnieuw."); setProblem(true); } }); }, 200);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [code, infoFn, teacherToken, participantToken]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const resize = () => {
      const main = joinRef.current; if (!main) return;
      main.style.setProperty("--join-height", `${viewport?.height ?? window.innerHeight}px`);
      if (document.activeElement instanceof HTMLInputElement) document.activeElement.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    resize(); viewport?.addEventListener("resize", resize);
    const visible = () => { if (document.visibilityState === "visible" && participantToken) void loadStudent(code, participantToken); };
    document.addEventListener("visibilitychange", visible);
    return () => { viewport?.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", visible); };
  }, [code, participantToken, loadStudent]);
  const field = "w-full rounded-lg border border-input bg-card px-4 py-3 text-base outline-none focus:ring-2 focus:ring-ring";
  const teacher = !!teacherToken;

  return <main ref={joinRef} className="sb-wolk-join fixed inset-x-0 top-0 overflow-y-auto bg-background text-foreground">
    <header className="border-b bg-primary px-5 py-4 text-primary-foreground"><div className="mx-auto flex max-w-xl items-center gap-3"><Cloud className="h-8 w-8" /><div><p className="text-sm opacity-80">Schoolbord</p><h1 className="text-xl font-bold">{teacher ? "Docentenoverzicht" : "Woordwolk"}</h1></div></div></header>
    <div className="sb-wolk-join-content mx-auto w-full space-y-5 px-4 py-6">
      {notice && <p role={problem ? "alert" : "status"} className={`rounded-lg border p-3 ${problem ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-success/30 bg-success/10 text-foreground"}`}>{notice}</p>}
      {!teacher && !state && <form className="space-y-5" onSubmit={(e) => { void handleJoin(e); }}>
        <label className="grid gap-2 font-semibold">Pincode<input aria-label="Pincode" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))} maxLength={4} autoComplete="one-time-code" required pattern="[0-9]{4}" placeholder="4 cijfers" className={`${field} text-center font-mono text-2xl tracking-[0.3em]`} /></label>
        {info && !info.anonymous && <label className="grid gap-2 font-semibold">Je voornaam<input aria-label="Je voornaam" value={name} onChange={(e) => setName(e.target.value)} maxLength={32} autoComplete="given-name" required className={field} placeholder="Voornaam, evt. 1e letter achternaam" /></label>}
        <p className="text-muted-foreground">{info?.anonymous ? "Je doet anoniem mee." : "Op het digibord ziet de klas alleen woorden. Je docent kan zien wat jij instuurt."}</p>
        <Button type="submit" className="min-h-12 w-full" disabled={busy || code.length !== 4 || !info || !info.admissionOpen || (!info.anonymous && !name.trim())}><Send />{busy ? "Bezig…" : info && !info.admissionOpen ? "Deelname gesloten" : "Meedoen"}</Button>
      </form>}
      {teacher && !overview && <div className="space-y-3"><p className="text-muted-foreground">Overzicht laden…</p><Button variant="secondary" onClick={() => { void loadOverview(code, teacherToken); }}>Opnieuw laden</Button></div>}
      {!teacher && state && <>
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="sb-join-question min-w-0 break-words font-bold text-primary">{state.phase === "lobby" ? "Wacht tot je docent start…" : state.question}</h2>{state.phase === "live" && state.expiresAt && <span aria-label="Resterende tijd" className="font-mono font-bold text-primary">{remainingTime(state.expiresAt, now)}</span>}</div>{state.phase === "lobby" && <div className="border-y py-6"><Cloud className="mb-4 h-14 w-14 text-primary" /><p className="font-semibold">{state.ownName || "Je doet anoniem mee"}</p><p className="mt-2 text-muted-foreground">Je bent aangemeld.</p></div>}
        {state.phase === "closed" ? <div className="space-y-4 border-y py-6"><div className="flex items-center gap-3 text-primary"><Check /><p className="font-semibold">Deze ronde is gesloten.</p></div><Button variant="secondary" onClick={() => { saveToken(code, ""); setParticipantToken(""); setState(null); setCode(""); setNotice(""); }}>Meedoen aan een nieuwe ronde</Button></div>
          : state.phase === "live" ? <>
            <form className="space-y-3" onSubmit={(e) => { void handleSubmit(e); }}>
              <label className="grid gap-2 font-semibold">Jouw antwoord<input aria-label="Jouw antwoord" value={text} onChange={(e) => setText(e.target.value)} maxLength={48} className={field} placeholder="Eén, twee of drie woorden" required disabled={state.used >= state.limit || !!state.expiresAt && state.expiresAt <= now} /></label>
              <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted-foreground">{state.used}/{state.limit} ingestuurd</span><Button type="submit" disabled={busy || !text.trim() || state.used >= state.limit || !!state.expiresAt && state.expiresAt <= now}><Send />{busy ? "Versturen…" : "Versturen"}</Button></div>
            </form>
            {state.words.length > 0 && <section className="border-t pt-5"><h3 className="mb-3 font-semibold text-primary">Kies ook een woord</h3><div className="flex flex-wrap gap-2">{state.words.map((w) => <Button key={w.text} variant="secondary" disabled={busy || state.voted.includes(normalizeWord(w.text))} className="h-auto min-h-11 max-w-full whitespace-normal break-words text-left" onClick={() => { void handleVote(w.text); }}>{state.voted.includes(normalizeWord(w.text)) ? <Check /> : <ThumbsUp />}{w.text}<span className="text-xs text-muted-foreground">{w.count}</span></Button>)}</div></section>}
          </> : null}
      </>}
      {teacher && overview && <>
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck /><span>Privé · niet op het digibord openen</span></div>
        <h2 className="break-words text-2xl font-bold text-primary">{overview.question}</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">{overview.phase === "closed" ? "Gesloten" : "Woordronde open"}</span>
          <div className="flex gap-2">
            {overview.phase === "live" && <Button variant="secondary" onClick={() => { void closeRound(); }}><Square />Sluit</Button>}
            <Button variant="secondary" disabled={!overview.submissions.length} onClick={() => {
              const csv = "\uFEFFNaam;Antwoord;Status\r\n" + overview.submissions.map((s) => [s.name, s.text, s.blocked ? "tegengehouden" : s.removed ? "verwijderd" : "getoond"].map(csvCell).join(";")).join("\r\n");
              downloadCsv(csv, "schoolbord-prive-inzendingen.csv");
            }}><Download />Inzendingen</Button>
          </div>
        </div>
        {!overview.anonymous && <section className="border-y py-4"><h3 className="mb-2 font-semibold">Nog niets ingestuurd</h3><p className="break-words text-muted-foreground">{overview.people.filter(p => p.count === 0).map(p => p.name).join(", ") || "Iedereen heeft ingestuurd"}</p></section>}
        <section><h3 className="mb-3 font-semibold">Leerlingen ({overview.people.length})</h3><div className="space-y-2">{overview.people.map((p) => <div key={p.id} className="flex items-center gap-2 rounded-lg border bg-card p-3"><div className="min-w-0 flex-1"><p className="break-words font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{p.count} antwoorden</p></div><Button variant="ghost" size="icon" aria-label={`${p.name} verwijderen`} onClick={() => { void removePerson(p.id, p.name); }}><X /></Button></div>)}</div></section>
        <section className="border-t pt-4"><h3 className="mb-3 font-semibold">Woorden en stemmen</h3>{overview.words.map((w) => <div key={w.text} className="border-b py-3"><div className="flex items-center gap-2"><p className="min-w-0 flex-1 break-words font-semibold text-primary">{w.text} <span className="text-muted-foreground">({w.count})</span></p><Button variant="ghost" size="icon" aria-label={`${w.text} verwijderen`} onClick={() => { void remove(w.text); }}><Trash2 /></Button></div><p className="break-words text-sm text-muted-foreground">{overview.submissions.filter((s) => s.text === w.text && !s.blocked && !s.removed).map((s) => s.name).join(", ")}</p>{overview.votes.some((v) => v.word === w.text) && <p className="break-words text-xs text-muted-foreground">Gekozen door: {overview.votes.filter((v) => v.word === w.text).map((v) => v.name).join(", ")}</p>}</div>)}</section>
        {overview.submissions.some((s) => s.blocked) && <section className="border-t pt-4"><h3 className="font-semibold text-destructive">Tegengehouden door taalfilter</h3>{overview.submissions.filter((s) => s.blocked).map((s) => <p key={s.id} className="mt-2 break-words text-sm">{s.name}: {s.text}</p>)}</section>}
      </>}
      <p className="border-t pt-4 text-xs leading-relaxed text-muted-foreground">Tijdelijke ronde · geen account · gegevens verdwijnen bij wissen of verlopen. Sluit deze pagina op een gedeeld apparaat.</p>
    </div><ConfirmHost />
  </main>;
}