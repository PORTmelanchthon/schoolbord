import { useState } from "react";
import { Crown, Minus, Plus, RotateCcw, Trophy, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { changeScore, scoreTeams, winners, type ScoreTeam } from "../score";
import { usePassend } from "../passend";
import type { WidgetProps } from "../registry";

export function Score({ data, update }: WidgetProps) {
  const teams: ScoreTeam[] = Array.isArray(data.teams) && data.teams.length >= 2 ? data.teams.slice(0, 4) : scoreTeams();
  const [history, setHistory] = useState<ScoreTeam[][]>([]);
  const [celebrate, setCelebrate] = useState(false);
  const [reset, setReset] = useState(false);
  const win = winners(teams);
  const { ref, kolommen, rijen } = usePassend(teams.length, 0.9);
  const save = (next: ScoreTeam[]) => { setHistory((prev) => [...prev.slice(-49), teams]); update({ teams: next }); setCelebrate(false); };
  return <div className="relative flex h-full flex-col overflow-hidden">
    <div className="sc-balk">
      <div role="group" aria-label="Aantal teams" className="sc-teams">{[2, 3, 4].map((n) => <button type="button" key={n} aria-label={`${n} teams`} aria-pressed={teams.length === n} onClick={() => save(scoreTeams(n).map((t, i) => teams[i] ?? t))}>{n}</button>)}<span>teams</span></div>
      <div className="flex gap-1">
        <Button size="icon" variant="ghost" className="w-11" disabled={!history.length} title="Ongedaan maken" aria-label="Score ongedaan maken" onClick={() => { const previous = history[history.length - 1]; if (previous) { update({ teams: previous }); setHistory(history.slice(0, -1)); setCelebrate(false); } }}><Undo2 /></Button>
        <Button size="icon" variant="ghost" className="w-11" title="Scores wissen" aria-label="Scores wissen" onClick={() => setReset(true)}><RotateCcw /></Button>
        <Button size="icon" variant="ghost" className="w-11" title="Winnaar tonen" aria-label="Winnaar tonen" disabled={!win.length} onClick={() => setCelebrate(true)}><Trophy className="text-warning" /></Button>
      </div>
    </div>
    <div ref={ref} className="sc-raster" style={{ gridTemplateColumns: `repeat(${kolommen}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rijen}, minmax(0, 1fr))` }}>{teams.map((team, i) => {
      const voorop = win.length === 1 && win[0]?.id === team.id;
      return <div key={team.id} className={`sc-team sc-kleur-${i}`}><div className="sc-binnen">
        <div className="sc-naam"><input aria-label={`Naam team ${i + 1}`} maxLength={24} value={team.naam} onChange={(e) => update({ teams: teams.map((t) => t.id === team.id ? { ...t, naam: e.target.value } : t) })} />{voorop && <Crown aria-label="Staat voor" />}</div>
        <div key={team.score} className="sc-getal" style={{ "--len": Math.max(2, String(team.score).length) } as React.CSSProperties} aria-label={`Score ${team.naam}`} aria-live="polite">{team.score}</div>
        <div className="sc-knoppen">
          <button type="button" aria-label={`Minpunt ${team.naam}`} disabled={team.score === 0} onClick={() => save(changeScore(teams, team.id, -1))}><Minus /></button>
          <button type="button" className="sc-plus" aria-label={`Punt ${team.naam}`} onClick={() => save(changeScore(teams, team.id, 1))}><Plus /></button>
          {[2, 3].map((n) => <button type="button" className="sc-meer" key={n} aria-label={`${n} punten ${team.naam}`} onClick={() => save(changeScore(teams, team.id, n))}>+{n}</button>)}
        </div>
      </div></div>;
    })}</div>
    {reset && <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-card/95 p-5 text-center"><h3 className="text-xl font-bold">Alle scores op nul?</h3><div className="flex gap-2"><Button variant="secondary" onClick={() => setReset(false)}>Annuleren</Button><Button onClick={() => { save(teams.map((t) => ({ ...t, score: 0 }))); setReset(false); }}>Scores wissen</Button></div></div>}
    {celebrate && <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 overflow-hidden bg-card/95 p-5 text-center"><Button variant="ghost" size="icon" className="absolute right-2 top-2" aria-label="Winnaar sluiten" onClick={() => setCelebrate(false)}><X /></Button><Trophy className="sb-trophy text-warning" /><span className="text-sm font-semibold uppercase text-muted-foreground">{win.length === 1 ? "Winnaar" : "Gelijkspel"}</span><h2 className="sb-score-winner font-bold text-primary">{win.map((t) => t.naam).join(" & ")}</h2><span className="text-xl font-semibold">{win[0]?.score} punten</span>{Array.from({ length: 24 }, (_, i) => <span key={i} className={cn("sb-confetti pointer-events-none absolute top-0 h-3 w-2", i % 2 ? "bg-accent" : "bg-warning")} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 5) * 0.12}s` }} />)}</div>}
  </div>;
}