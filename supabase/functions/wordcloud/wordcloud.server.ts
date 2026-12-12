// GEGENEREERD door scripts/sync-edge-function.mjs — niet hier bewerken.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
// Wordt gezet door de Supabase Edge Function (supabase/functions/wordcloud) met de service-role sleutel.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let supabaseAdmin: SupabaseClient<any, "public", any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function setAdminClient(client: SupabaseClient<any, "public", any>) { supabaseAdmin = client; }
import { canonicalWord, moderatedWords, inappropriate, isValidPinCode, normalizeWord, validateStudentName, validateWordSubmission, type BoardRoundState, type CloudPhase, type StudentRoundState, type TeacherOverviewState } from "./wordcloud.ts";

interface RoundRow {
  id: string; code: string; host_token: string; question: string; word_limit: number; filter_enabled: boolean; phase: string; expires_at: string;
  anonymous?: boolean; admission_open?: boolean; share_words?: boolean; question_number?: number; question_minutes?: number;
  question_ends_at?: string | null; hidden_words?: string[]; word_aliases?: unknown; spotlight?: string | null;
}
interface Sub { participant_id: string; text: string; blocked: boolean; removed: boolean }
function aliases(round: RoundRow): Record<string, string> {
  const value = round.word_aliases;
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}
function randomToken() { const bytes = new Uint8Array(24); crypto.getRandomValues(bytes); return [...bytes].map(b => b.toString(16).padStart(2, "0")).join(""); }
function randomPin() { const buf = new Uint32Array(1); crypto.getRandomValues(buf); return String(1000 + ((buf[0] ?? 0) % 9000)); }
export function safeEqual(a: string, b: string) { if (a.length !== b.length) return false; let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0; }
function deadline(round: RoundRow) { return Date.parse(round.question_ends_at ?? round.expires_at); }
function effectivePhase(round: RoundRow): CloudPhase {
  if (Date.parse(round.expires_at) <= Date.now()) return "closed";
  if (round.phase === "lobby") return "lobby";
  return round.phase === "live" && deadline(round) > Date.now() ? "live" : "closed";
}
async function fetchRoundByCode(code: string): Promise<RoundRow | null> {
  if (!isValidPinCode(code)) return null;
  const { data, error } = await supabaseAdmin.from("wordcloud_rounds").select("*").eq("code", code).maybeSingle();
  if (error) throw new Error("Ronde tijdelijk niet bereikbaar.");
  if (data && Date.parse(data.expires_at) <= Date.now()) { await supabaseAdmin.from("wordcloud_rounds").delete().eq("id", data.id); return null; }
  return data;
}
async function fetchRoundDetails(round: RoundRow) {
  const [p, s, v] = await Promise.all([
    supabaseAdmin.from("wordcloud_participants").select("id,name,created_at").eq("round_id", round.id).eq("removed", false).order("created_at"),
    supabaseAdmin.from("wordcloud_submissions").select("id,participant_id,text,blocked,removed").eq("round_id", round.id).eq("question_number", round.question_number ?? 1).order("created_at"),
    supabaseAdmin.from("wordcloud_votes").select("participant_id,word").eq("round_id", round.id).eq("question_number", round.question_number ?? 1),
  ]);
  if (p.error || s.error || v.error) throw new Error("Ronde tijdelijk niet bereikbaar.");
  const ids = new Set((p.data ?? []).map(person => person.id));
  return { people: p.data ?? [], submissions: (s.data ?? []).filter(sub => ids.has(sub.participant_id)), votes: (v.data ?? []).filter(vote => ids.has(vote.participant_id)) };
}
export function projectBoardState(round: RoundRow, peopleCount: number, submissions: Sub[], votes: { word: string }[]): BoardRoundState {
  const words = moderatedWords(submissions, votes, round.hidden_words, aliases(round));
  return { code: round.code, phase: effectivePhase(round), question: round.phase === "lobby" ? "" : round.question, limit: round.word_limit, expiresAt: deadline(round), words: words.visible, hiddenWords: words.hidden, participants: peopleCount, answered: new Set(submissions.filter(s => !s.blocked && !s.removed).map(s => s.participant_id)).size,
    anonymous: round.anonymous ?? false, admissionOpen: round.admission_open ?? true, shareWords: round.share_words ?? false, questionNumber: round.question_number ?? 1, spotlight: round.spotlight ?? null };
}
export function projectStudentState(round: RoundRow, participantId: string, peopleCount: number, submissions: Sub[], votes: { participant_id: string; word: string }[]): StudentRoundState {
  const board = projectBoardState(round, peopleCount, submissions, votes);
  const own = submissions.filter(s => s.participant_id === participantId && !s.blocked);
  return { phase: board.phase, question: board.question, limit: board.limit, expiresAt: board.expiresAt, questionNumber: board.questionNumber ?? 1, anonymous: board.anonymous ?? false, words: round.share_words ? board.words : [], participants: peopleCount, answered: board.answered, used: own.length, voted: [...votes.filter(v => v.participant_id === participantId).map(v => canonicalWord(v.word, aliases(round))), ...own.map(s => canonicalWord(s.text, aliases(round)))] };
}
async function boardState(round: RoundRow) {
  const d = await fetchRoundDetails(round);
  const board = projectBoardState(round, d.people.length, d.submissions, d.votes);
  if (board.phase === "lobby" && !round.anonymous) board.lobbyPeople = d.people.map(p => ({ id: p.id, name: p.name }));
  return board;
}
export async function createRoundServer(input: { question: string; limit: number; filter: boolean; minutes: number; anonymous?: boolean; shareWords?: boolean }) {
  const question = input.question.trim().slice(0, 160); if (!question) throw new Error("Vul eerst een vraag in.");
  const hostToken = randomToken();
  await supabaseAdmin.from("wordcloud_rounds").delete().lt("expires_at", new Date().toISOString());
  for (let attempt = 0; attempt < 12; attempt++) {
    const { data, error } = await supabaseAdmin.from("wordcloud_rounds").insert({ code: randomPin(), host_token: hostToken, question, word_limit: Math.max(1, Math.min(3, input.limit)), filter_enabled: input.filter, phase: "lobby", expires_at: new Date(Date.now() + 2 * 3600000).toISOString(), question_minutes: input.minutes, anonymous: input.anonymous ?? false, share_words: input.shareWords ?? false }).select("*").single();
    if (data) return { hostToken, board: projectBoardState(data, 0, [], []) };
    if (error?.code !== "23505") throw new Error("De ronde kon niet worden gestart.");
  }
  throw new Error("Probeer de ronde opnieuw te starten.");
}
export async function getBoardRoundServer(input: { code: string; hostToken: string }): Promise<{ ok: true; board: BoardRoundState } | { ok: false; error: string }> {
  const round = await fetchRoundByCode(input.code); if (!round || !safeEqual(round.host_token, input.hostToken)) return { ok: false, error: "Deze ronde is gewist of verlopen." };
  return { ok: true, board: await boardState(round) };
}
export async function getTeacherOverviewServer(input: { code: string; hostToken: string }): Promise<{ ok: true; overview: TeacherOverviewState } | { ok: false; error: string }> {
  const round = await fetchRoundByCode(input.code); if (!round || !safeEqual(round.host_token, input.hostToken)) return { ok: false, error: "Ongeldige privélink of de ronde is al gewist." };
  const d = await fetchRoundDetails(round); const names = new Map(d.people.map(p => [p.id, round.anonymous ? "" : p.name])); const words = moderatedWords(d.submissions, d.votes, round.hidden_words, aliases(round));
  return { ok: true, overview: { phase: effectivePhase(round), question: round.question, limit: round.word_limit, expiresAt: deadline(round), anonymous: round.anonymous ?? false, questionNumber: round.question_number ?? 1, aliases: aliases(round), words: words.visible, hiddenWords: words.hidden,
    people: round.anonymous ? [] : d.people.map(p => ({ id: p.id, name: p.name, count: d.submissions.filter(s => s.participant_id === p.id && !s.blocked).length })),
    submissions: round.anonymous ? [] : d.submissions.map(s => ({ id: s.id, participant: s.participant_id, name: names.get(s.participant_id) ?? "", text: s.text, blocked: s.blocked, removed: s.removed })),
    votes: round.anonymous ? [] : d.votes.map(v => ({ participant: v.participant_id, name: names.get(v.participant_id) ?? "", word: v.word })) } };
}
export type ManageAction = "close" | "clear" | "remove_word" | "remove_participant" | "start" | "close_admission" | "hide_word" | "restore_word" | "spotlight" | "merge_words" | "next_question";
export async function manageRoundServer(input: { code: string; hostToken: string; action: ManageAction; word?: string; participantId?: string; target?: string; question?: string; minutes?: number }): Promise<{ ok: true; board?: BoardRoundState } | { ok: false; error: string }> {
  const round = await fetchRoundByCode(input.code); if (!round || !safeEqual(round.host_token, input.hostToken)) return { ok: false, error: "Ronde niet gevonden." };
  if (input.action === "clear") { const r = await supabaseAdmin.from("wordcloud_rounds").delete().eq("id", round.id); return r.error ? { ok: false, error: "Wissen lukt niet." } : { ok: true }; }
  const patch: { phase?: string; admission_open?: boolean; question?: string; question_number?: number; question_minutes?: number; question_ends_at?: string; hidden_words?: string[]; word_aliases?: Record<string, string>; spotlight?: string | null } = {};
  const word = canonicalWord(input.word ?? "", aliases(round));
  if (input.action === "close") patch.phase = "closed";
  else if (input.action === "close_admission") patch.admission_open = false;
  else if (input.action === "start" || input.action === "next_question") {
    if (input.action === "start" && round.phase !== "lobby") return { ok: false, error: "De vraag is al gestart." };
    if (input.action === "next_question" && !input.question?.trim()) return { ok: false, error: "Vul een nieuwe vraag in." };
    patch.phase = "live"; patch.question_minutes = input.minutes ?? round.question_minutes ?? 30; patch.question_ends_at = new Date(Date.now() + patch.question_minutes * 60000).toISOString();
    if (input.action === "next_question") { patch.question = input.question?.trim() ?? round.question; patch.question_number = (round.question_number ?? 1) + 1; patch.hidden_words = []; patch.word_aliases = {}; patch.spotlight = null; }
  } else if (input.action === "remove_participant" && input.participantId) {
    const r = await supabaseAdmin.from("wordcloud_participants").update({ removed: true }).eq("round_id", round.id).eq("id", input.participantId); if (r.error) return { ok: false, error: "Verwijderen lukt niet." };
  } else if (["hide_word", "remove_word", "restore_word", "spotlight", "merge_words"].includes(input.action)) {
    const d = await fetchRoundDetails(round); const words = moderatedWords(d.submissions, d.votes, round.hidden_words, aliases(round));
    if (word && ![...words.visible, ...words.hidden].some(w => normalizeWord(w.text) === word)) return { ok: false, error: "Woord niet gevonden." };
    if (input.action === "restore_word") patch.hidden_words = (round.hidden_words ?? []).filter(w => w !== word);
    else if (input.action === "spotlight") patch.spotlight = word && round.spotlight !== word ? word : null;
    else if (input.action === "merge_words") {
      const target = canonicalWord(input.target ?? "", aliases(round));
      if (!target || word === target || !words.visible.some(w => normalizeWord(w.text) === target)) return { ok: false, error: "Kies een ander zichtbaar woord." };
      patch.word_aliases = { ...aliases(round), [word]: target }; patch.spotlight = null;
    } else { patch.hidden_words = [...new Set([...(round.hidden_words ?? []), word])]; if (round.spotlight === word) patch.spotlight = null; }
  }
  if (Object.keys(patch).length) { const r = await supabaseAdmin.from("wordcloud_rounds").update(patch).eq("id", round.id).eq("question_number", round.question_number ?? 1).select("*").single(); if (r.error || !r.data) return { ok: false, error: "Actie mislukt. Probeer opnieuw." }; Object.assign(round, r.data); }
  return { ok: true, board: await boardState(round) };
}
export async function joinInfoServer(code: string) {
  const round = await fetchRoundByCode(code);
  return round ? { ok: true as const, anonymous: round.anonymous ?? false, admissionOpen: round.admission_open !== false && effectivePhase(round) !== "closed" } : { ok: false as const, error: "Geen actieve ronde gevonden met deze pincode." };
}
export async function joinRoundServer(input: { code: string; name: string }): Promise<{ ok: true; participantToken: string; state: StudentRoundState } | { ok: false; error: string }> {
  const round = await fetchRoundByCode(input.code); if (!round) return { ok: false, error: "Geen actieve ronde gevonden met deze pincode." };
  if (round.admission_open === false || effectivePhase(round) === "closed") return { ok: false, error: "De docent heeft deelname gesloten." };
  const problem = round.anonymous ? null : validateStudentName(input.name); if (problem) return { ok: false, error: problem };
  const d = await fetchRoundDetails(round); if (d.people.length >= 60) return { ok: false, error: "Deze ronde is vol." };
  const token = randomToken(), name = round.anonymous ? "" : input.name.trim();
  const { data, error } = await supabaseAdmin.from("wordcloud_participants").insert({ round_id: round.id, participant_token: token, name, name_normalized: round.anonymous ? token : normalizeWord(name) }).select("id").single();
  if (error || !data) return { ok: false, error: error?.code === "23505" ? "Deze naam doet al mee. Voeg je eerste achternaamletter toe." : "Aanmelden lukt even niet." };
  return { ok: true, participantToken: token, state: { ...projectStudentState(round, data.id, d.people.length + 1, d.submissions, d.votes), ownName: name } };
}
async function resolveParticipant(code: string, participantToken: string) {
  const round = await fetchRoundByCode(code); if (!round) return { error: "Deze ronde is afgelopen of gewist." };
  const { data: person, error } = await supabaseAdmin.from("wordcloud_participants").select("id,name,removed").eq("round_id", round.id).eq("participant_token", participantToken).maybeSingle();
  if (error) throw new Error("Verbinding tijdelijk onderbroken.");
  if (person?.removed) return { error: "Je bent verwijderd door de docent." };
  if (!person) return { error: "Je deelname is niet meer actief." };
  return { round, person };
}
export async function getStudentRoundServer(input: { code: string; participantToken: string }): Promise<{ ok: true; state: StudentRoundState } | { ok: false; error: string }> {
  const r = await resolveParticipant(input.code, input.participantToken); if ("error" in r) return { ok: false, error: r.error };
  const d = await fetchRoundDetails(r.round); return { ok: true, state: { ...projectStudentState(r.round, r.person.id, d.people.length, d.submissions, d.votes), ownName: r.round.anonymous ? "" : r.person.name } };
}
export async function submitWordServer(input: { code: string; participantToken: string; text: string }): Promise<{ ok: boolean; message: string; state?: StudentRoundState }> {
  const r = await resolveParticipant(input.code, input.participantToken); if ("error" in r) return { ok: false, message: r.error };
  const { round, person } = r; const d = await fetchRoundDetails(round); const state = () => projectStudentState(round, person.id, d.people.length, d.submissions, d.votes);
  if (effectivePhase(round) !== "live") return { ok: false, message: "De woordronde is niet open.", state: state() };
  const checked = validateWordSubmission(input.text); if ("error" in checked) return { ok: false, message: checked.error, state: state() };
  const own = d.submissions.filter(s => s.participant_id === person.id);
  if (own.filter(s => !s.blocked).length >= round.word_limit) return { ok: false, message: "Je hebt het maximum ingestuurd.", state: state() };
  if (own.some(s => normalizeWord(s.text) === checked.normalized)) return { ok: false, message: "Dit heb je al ingestuurd.", state: state() };
  const blocked = round.filter_enabled && inappropriate(checked.normalized);
  const { data, error } = await supabaseAdmin.from("wordcloud_submissions").insert({ round_id: round.id, participant_id: person.id, question_number: round.question_number ?? 1, text: input.text.normalize("NFKC").trim().replace(/\s+/g, " "), blocked, removed: false }).select("id,participant_id,text,blocked,removed").single();
  if (error || !data) return { ok: false, message: "Niet verstuurd: controleer je antwoord en resterende aantal.", state: state() };
  d.submissions.push(data); return { ok: !blocked, message: blocked ? "Je antwoord is tegengehouden door het taalfilter." : "Verstuurd!", state: state() };
}
export async function voteWordServer(input: { code: string; participantToken: string; word: string }): Promise<{ ok: boolean; message: string; state?: StudentRoundState }> {
  const r = await resolveParticipant(input.code, input.participantToken); if ("error" in r) return { ok: false, message: r.error };
  const { round, person } = r; const d = await fetchRoundDetails(round); const state = () => projectStudentState(round, person.id, d.people.length, d.submissions, d.votes); const word = canonicalWord(input.word, aliases(round));
  if (!round.share_words || effectivePhase(round) !== "live") return { ok: false, message: "Kiezen is niet open.", state: state() };
  if (!moderatedWords(d.submissions, d.votes, round.hidden_words, aliases(round)).visible.some(w => normalizeWord(w.text) === word)) return { ok: false, message: "Dit woord staat niet meer op het bord.", state: state() };
  if (state().voted.includes(word)) return { ok: false, message: "Je hebt dit woord al gekozen.", state: state() };
  const { error } = await supabaseAdmin.from("wordcloud_votes").insert({ round_id: round.id, participant_id: person.id, question_number: round.question_number ?? 1, word });
  if (error) return { ok: false, message: "Kiezen lukt even niet.", state: state() };
  d.votes.push({ participant_id: person.id, word }); return { ok: true, message: "Gekozen!", state: state() };
}
