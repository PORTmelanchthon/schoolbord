export interface ScoreTeam { id: string; naam: string; score: number }
export function scoreTeams(count = 2): ScoreTeam[] {
  return Array.from({ length: Math.min(4, Math.max(2, count)) }, (_, i) => ({ id: `team-${i}`, naam: `Team ${String.fromCharCode(65 + i)}`, score: 0 }));
}
export function changeScore(teams: ScoreTeam[], id: string, delta: number): ScoreTeam[] {
  return teams.map((team) => team.id === id ? { ...team, score: Math.max(0, Math.min(999, team.score + delta)) } : team);
}
export function winners(teams: ScoreTeam[]): ScoreTeam[] {
  const best = Math.max(0, ...teams.map((team) => team.score));
  return best === 0 ? [] : teams.filter((team) => team.score === best);
}