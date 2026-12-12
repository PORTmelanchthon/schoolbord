// GEGENEREERD door scripts/sync-edge-function.mjs — niet hier bewerken.
/** Browser-safe rules. Session contents never enter board persistence. */
export type Phase = "lobby" | "live" | "closed";
export interface Participant { id: string; name: string; approved: boolean; connected: boolean }
export interface Submission { id: string; participant: string; text: string; blocked: boolean; removed: boolean }
export interface Vote { participant: string; word: string }
export interface CloudWord { text: string; count: number }
export type CloudPhase = Phase;
export interface BoardRoundState {
  code: string; phase: CloudPhase; question: string; limit: number;
  expiresAt: number; words: CloudWord[]; participants: number; answered: number;
  anonymous?: boolean; admissionOpen?: boolean; shareWords?: boolean; questionNumber?: number;
  hiddenWords?: CloudWord[]; spotlight?: string | null; lobbyPeople?: { id: string; name: string }[];
}
export interface StudentRoundState {
  phase: CloudPhase; question: string; limit: number; words: CloudWord[];
  participants: number; answered: number; used: number; voted: string[];
  expiresAt?: number; questionNumber?: number; ownName?: string; anonymous?: boolean;
}
export interface TeacherOverviewState {
  phase: CloudPhase; question: string; limit: number; expiresAt: number; words: CloudWord[];
  anonymous?: boolean; hiddenWords?: CloudWord[]; questionNumber?: number; aliases?: Record<string, string>;
  people: { id: string; name: string; count: number }[];
  submissions: { id: string; participant: string; name: string; text: string; blocked: boolean; removed: boolean }[];
  votes: { participant: string; name: string; word: string }[];
}
export interface Round {
  phase: Phase; question: string; limit: number; filter: boolean;
  people: Participant[]; submissions: Submission[]; votes: Vote[];
}
export interface PublicRound {
  phase: Phase; question: string; limit: number; words: CloudWord[]; participants: number; answered: number;
}
export interface StudentRound extends PublicRound { approved: boolean; used: number; voted: string[] }
export const normalizeWord = (value: string) => value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("nl-NL");
export const isValidPinCode = (value: string) => /^\d{4}$/.test(value);
export function validateStudentName(name: unknown): string | null {
  if (typeof name !== "string" || !name.trim() || name.trim().length > 32 || /[\r\n\p{Cc}]/u.test(name) || inappropriate(name)) {
    return "Kies een geschikte voornaam (maximaal 32 tekens).";
  }
  return null;
}
export function validateWordSubmission(text: unknown): { normalized: string } | { error: string } {
  if (typeof text !== "string") return { error: "Typ één tot drie woorden." };
  const normalized = normalizeWord(text);
  if (!normalized || normalized.length > 48 || normalized.split(" ").length > 3 || /[\p{Cc}<>]/u.test(normalized)) {
    return { error: "Typ één tot drie woorden, maximaal 48 tekens." };
  }
  return { normalized };
}
export function computeCloudWords(
  submissions: { text: string; blocked: boolean; removed: boolean }[],
  votes: { word: string }[],
): CloudWord[] {
  const counts = new Map<string, { text: string; count: number }>();
  for (const s of submissions) if (!s.blocked && !s.removed) {
    const key = normalizeWord(s.text), previous = counts.get(key);
    counts.set(key, { text: previous?.text ?? s.text, count: (previous?.count ?? 0) + 1 });
  }
  for (const v of votes) { const previous = counts.get(normalizeWord(v.word)); if (previous) previous.count++; }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.text.localeCompare(b.text, "nl"));
}
const blockedTokens = new Set(["kut", "kanker", "kankerlijer", "tering", "tyfus", "hoer", "neuk", "fuck", "shit", "bitch", "lul", "slet", "mongool", "nigger", "nigga"]);
/** Basic filter, not a guarantee: the teacher can still remove any contribution. */
export function inappropriate(value: string) {
  const plain = normalizeWord(value).replace(/[0134578@]/g, (c) => ({ "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "@": "a" })[c] ?? c);
  const compact = plain.replace(/[^\p{L}]/gu, "").replace(/(.)\1+/gu, "$1");
  const blocked = [...blockedTokens].map((token) => token.replace(/(.)\1+/gu, "$1"));
  const parts = plain.split(/\s+/).map((part) => part.replace(/[^\p{L}]/gu, "").replace(/(.)\1+/gu, "$1"));
  return blocked.includes(compact)
    || parts.some((part) => blocked.includes(part))
    || plain.split(/[^\p{L}]+/u).some((token) => blocked.includes(token.replace(/(.)\1+/gu, "$1")));

}
export function newRound(question: string, limit = 3, filter = true): Round {
  return { phase: "lobby", question: question.trim().slice(0, 160), limit: Math.max(1, Math.min(3, Math.floor(limit) || 3)), filter, people: [], submissions: [], votes: [] };
}
export function joinRound(round: Round, id: string, name: unknown): string | null {
  if (round.people.some((p) => p.id === id)) return null;
  if (round.phase !== "lobby") return "De namenronde is gesloten.";
  if (round.people.length >= 60) return "Deze ronde is vol.";
  if (typeof name !== "string" || !name.trim() || name.trim().length > 32 || /[\r\n\p{Cc}]/u.test(name) || inappropriate(name)) return "Kies een geschikte voornaam (maximaal 32 tekens).";
  if (round.people.some((p) => normalizeWord(p.name) === normalizeWord(name))) return "Deze naam is al aangemeld. Voeg je eerste achternaamletter toe.";
  round.people.push({ id, name: name.trim(), approved: false, connected: true });
  return null;
}
export function approveParticipant(round: Round, id: string) {
  if (round.phase !== "lobby") return;
  const person = round.people.find((p) => p.id === id);
  if (person) person.approved = true;
}
export function startRound(round: Round) {
  if (round.phase !== "lobby" || !round.people.some((p) => p.approved)) return false;
  round.phase = "live";
  return true;
}
export function submitWord(round: Round, participant: string, text: unknown, id: string): string | null {
  if (round.phase !== "live") return "De woordronde is niet open.";
  if (!round.people.some((p) => p.id === participant && p.approved)) return "Wacht op goedkeuring van je docent.";
  if (round.submissions.filter((s) => s.participant === participant && !s.blocked).length >= round.limit) return "Je hebt het maximum ingestuurd.";
  if (typeof text !== "string") return "Typ één tot drie woorden.";
  const normalized = normalizeWord(text);
  if (!normalized || normalized.length > 48 || normalized.split(" ").length > 3 || /[\p{Cc}<>]/u.test(normalized)) return "Typ één tot drie woorden, maximaal 48 tekens.";
  if (round.submissions.some((s) => s.participant === participant && normalizeWord(s.text) === normalized)) return "Dit heb je al ingestuurd.";
  const blocked = round.filter && inappropriate(normalized);
  round.submissions.push({ id, participant, text: text.normalize("NFKC").trim().replace(/\s+/g, " "), blocked, removed: false });
  return blocked ? "Je antwoord is tegengehouden door het taalfilter." : null;
}
export function cloudWords(round: Round): CloudWord[] {
  return computeCloudWords(round.submissions, round.votes);
}
export function voteWord(round: Round, participant: string, word: unknown): string | null {
  if (round.phase !== "live" || !round.people.some((p) => p.id === participant && p.approved)) return "De ronde is niet open voor jou.";
  if (typeof word !== "string" || !cloudWords(round).some((w) => w.text === word)) return "Dit woord staat niet meer op het bord.";
  if (round.votes.some((v) => v.participant === participant && v.word === word) || round.submissions.some((s) => s.participant === participant && s.text === word)) return "Je hebt dit woord al gekozen.";
  round.votes.push({ participant, word });
  return null;
}
export function removeWord(round: Round, text: string) {
  for (const s of round.submissions) if (s.text === text) s.removed = true;
  round.votes = round.votes.filter((v) => v.word !== text);
}
export function publicRound(round: Round): PublicRound {
  return { phase: round.phase, question: round.question, limit: round.limit, words: cloudWords(round), participants: round.people.filter((p) => p.approved).length, answered: new Set(round.submissions.map((s) => s.participant)).size };
}
export function studentRound(round: Round, id: string): StudentRound {
  return { ...publicRound(round), approved: round.people.some((p) => p.id === id && p.approved), used: round.submissions.filter((s) => s.participant === id && !s.blocked).length, voted: [...round.votes.filter((v) => v.participant === id).map((v) => v.word), ...round.submissions.filter((s) => s.participant === id).map((s) => s.text)] };
}
export function csvCell(value: string | number) {
  const text = String(value);
  return `"${(/^[=+@\-\t\r]/.test(text) ? "'" : "") + text.replace(/"/g, '""')}"`;
}
export function wordCsv(round: Round) {
  return "\uFEFFWoord;Aantal\r\n" + cloudWords(round).map((w) => `${csvCell(w.text)};${w.count}`).join("\r\n");
}
export function wordsToCsv(words: CloudWord[]) {
  return "\uFEFFWoord;Aantal\r\n" + words.map((w) => `${csvCell(w.text)};${w.count}`).join("\r\n");
}
export function downloadCsv(contents: string, name: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** Canonical keys preserve the first visible spelling, including acronyms. */
export function canonicalWord(text: string, aliases: Record<string, string> = {}): string {
  let key = normalizeWord(text); const seen = new Set<string>();
  while (aliases[key] && !seen.has(key)) { seen.add(key); key = normalizeWord(aliases[key] ?? key); }
  return key;
}
export function moderatedWords(submissions: { text: string; blocked: boolean; removed: boolean }[], votes: { word: string }[], hidden: string[] = [], aliases: Record<string, string> = {}) {
  const labels = new Map<string, string>();
  for (const s of submissions) if (!s.blocked && !s.removed && canonicalWord(s.text, aliases) === normalizeWord(s.text)) labels.set(normalizeWord(s.text), labels.get(normalizeWord(s.text)) ?? s.text);
  const words = computeCloudWords(submissions.map(s => ({ ...s, text: labels.get(canonicalWord(s.text, aliases)) ?? canonicalWord(s.text, aliases) })), votes.map(v => ({ word: labels.get(canonicalWord(v.word, aliases)) ?? canonicalWord(v.word, aliases) })));
  return { visible: words.filter(w => !hidden.includes(normalizeWord(w.text))), hidden: words.filter(w => hidden.includes(normalizeWord(w.text))) };
}
export function remainingTime(deadline: number, now: number): string {
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
export async function downloadCloudPng(element: HTMLElement) {
  const svg = element.querySelector("svg");
  if (!svg) throw new Error("Wacht tot de woorden zichtbaar zijn.");
  const copy = svg.cloneNode(true) as SVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const originalText = svg.querySelectorAll("text"), copiedText = copy.querySelectorAll("text");
  copiedText.forEach((text, i) => { const original = originalText[i]; if (original) { text.setAttribute("fill", getComputedStyle(original).fill); text.setAttribute("font-family", "sans-serif"); } text.removeAttribute("class"); text.removeAttribute("tabindex"); });
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml" }));
  try {
    const image = new Image(); image.src = url; await image.decode();
    const canvas = document.createElement("canvas"); canvas.width = 2400; canvas.height = Math.round(2400 * (svg.clientHeight / Math.max(1, svg.clientWidth)));
    const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Opslaan lukt niet.");
    ctx.fillStyle = getComputedStyle(element).getPropertyValue("--card").trim() || getComputedStyle(element).backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const link = document.createElement("a"); link.download = "schoolbord-woordwolk.png"; link.href = canvas.toDataURL("image/png"); link.click();
  } finally { URL.revokeObjectURL(url); }
}
