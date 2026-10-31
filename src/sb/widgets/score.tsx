import { useState } from "react";
import { Minus, Plus, RotateCcw, Trophy, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { changeScore, scoreTeams, winners, type ScoreTeam } from "../score";
import type { WidgetProps } from "../registry";

export function Score({ data, update }: WidgetProps) {
  const teams: ScoreTeam[] = Array.isArray(data.teams) && data.teams.length >= 2 ? data.teams.slice(0, 4) : scoreTeams();
  const [history, setHistory] = useState<ScoreTeam[][]>([]);
  const [celebrate, setCelebrate] = useState(false);
  const [reset, setReset] = useState(false);
  const win = winners(teams);
  const save = (next: ScoreTeam[]) => { setHistory((prev) => [...prev.slice(-49), teams]); update({ teams: next }); setCelebrate(false); };
  return <div className="relative flex h-full flex-col overflow-hidden">
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
      <div role="group" aria-label="Aantal teams" className="flex gap-1">{[2, 3, 4].map((n) => <Button key={n} variant={teams.length === n ? "default" : "ghost"} size="sm" aria-pressed={teams.length === n} onClick={() => save(scoreTeams(n).map((t, i) => teams[i] ?? t))}>{n} teams</Button>)}</div>
      <div className="flex gap-1"><Button size="icon" variant="ghost" disabled={!history.length} title="Ongedaan maken" aria-label="Score ongedaan maken" onClick={() => { const previous = history[history.length - 1]; if (previous) { update({ teams: previous }); setHistory(history.slice(0, -1)); setCelebrate(false); } }}><Undo2 /></Button><Button size="icon" variant="ghost" title="Scores wissen" aria-label="Scores wissen" onClick={() => setReset(true)}><RotateCcw /></Button></div>
    </div>
    <div className={cn("sb-score-grid min-h-0 flex-1", teams.length > 2 && "sb-score-multi")}>{teams.map((team, i) => <div key={team.id} className={cn("sb-score-team", `sb-team-${i}`)}>
      <input aria-label={`Naam team ${i + 1}`} maxLength={24} value={team.naam} onChange={(e) => update({ teams: teams.map((t) => t.id === team.id ? { ...t, naam: e.target.value } : t) })} className="sb-score-name w-full min-w-0 bg-transparent text-center font-semibold outline-none" />
      <div className="sb-score-number font-mono font-bold tabular-nums" aria-label={`Score ${team.naam}`} aria-live="polite">{team.score}</div>
      <div className="flex w-full items-center justify-center gap-2"><Button className="sb-score-step" variant="secondary" aria-label={`Minpunt ${team.naam}`} disabled={team.score === 0} onClick={() => save(changeScore(teams, team.id, -1))}><Minus /></Button><Button className="sb-score-step sb-score-plus" aria-label={`Punt ${team.naam}`} onClick={() => save(changeScore(teams, team.id, 1))}><Plus /></Button></div>
      <div className="mt-2 flex gap-2">{[2, 3].map((n) => <Button size="sm" variant="ghost" key={n} aria-label={`${n} punten ${team.naam}`} onClick={() => save(changeScore(teams, team.id, n))}>+{n}</Button>)}</div>
    </div>)}</div>
    <div className="flex shrink-0 justify-center border-t p-2"><Button variant="ghost" disabled={!win.length} onClick={() => setCelebrate(true)}><Trophy className="text-warning" />Winnaar</Button></div>
    {reset && <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-card/95 p-5 text-center"><h3 className="text-xl font-bold">Alle scores op nul?</h3><div className="flex gap-2"><Button variant="secondary" onClick={() => setReset(false)}>Annuleren</Button><Button onClick={() => { save(teams.map((t) => ({ ...t, score: 0 }))); setReset(false); }}>Scores wissen</Button></div></div>}
    {celebrate && <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 overflow-hidden bg-card/95 p-5 text-center"><Button variant="ghost" size="icon" className="absolute right-2 top-2" aria-label="Winnaar sluiten" onClick={() => setCelebrate(false)}><X /></Button><Trophy className="sb-trophy text-warning" /><span className="text-sm font-semibold uppercase text-muted-foreground">{win.length === 1 ? "Winnaar" : "Gelijkspel"}</span><h2 className="sb-score-winner font-bold text-primary">{win.map((t) => t.naam).join(" & ")}</h2><span className="text-xl font-semibold">{win[0]?.score} punten</span>{Array.from({ length: 24 }, (_, i) => <span key={i} className={cn("sb-confetti pointer-events-none absolute top-0 h-3 w-2", i % 2 ? "bg-accent" : "bg-warning")} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 5) * 0.12}s` }} />)}</div>}
  </div>;
}