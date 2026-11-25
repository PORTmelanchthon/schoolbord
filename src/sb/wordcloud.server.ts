import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  computeCloudWords, inappropriate, isValidPinCode, normalizeWord,
  validateStudentName, validateWordSubmission,
  type BoardRoundState, type CloudPhase, type StudentRoundState, type TeacherOverviewState,
} from "./wordcloud";

const VALID_MINUTES = new Set([15, 30, 60]);
const MAX_PARTICIPANTS = 60;

function randomPin(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(1000 + ((buf[0] ?? 0) % 9000));
}

function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function purgeExpired() {
  await supabaseAdmin.from("wordcloud_rounds").delete().lt("expires_at", new Date().toISOString());
}

interface RoundRow {
  id: string; code: string; host_token: string; question: string;
  word_limit: number; filter_enabled: boolean; phase: string; expires_at: string;
}

function effectivePhase(round: RoundRow): CloudPhase {
  if (round.phase !== "live" || Date.parse(round.expires_at) <= Date.now()) return "closed";
  return "live";
}

async function fetchRoundByCode(code: string): Promise<RoundRow | null> {
  if (!isValidPinCode(code)) return null;
  const { data } = await supabaseAdmin.from("wordcloud_rounds").select("*").eq("code", code).maybeSingle();
  return data ?? null;
}

async function fetchRoundDetails(roundId: string) {
  const [pRes, sRes, vRes] = await Promise.all([
    supabaseAdmin.from("wordcloud_participants").select("id, name, created_at").eq("round_id", roundId).order("created_at", { ascending: true }),
    supabaseAdmin.from("wordcloud_submissions").select("id, participant_id, text, blocked, removed").eq("round_id", roundId),
    supabaseAdmin.from("wordcloud_votes").select("participant_id, word").eq("round_id", roundId),
  ]);
  return {
    people: pRes.data ?? [],
    submissions: sRes.data ?? [],
    votes: vRes.data ?? [],
  };
}

export function projectBoardState(
  round: RoundRow,
  peopleCount: number,
  submissions: { participant_id: string; text: string; blocked: boolean; removed: boolean }[],
  votes: { word: string }[],
): BoardRoundState {
  return {
    code: round.code,
    phase: effectivePhase(round),
    question: round.question,
    limit: round.word_limit,
    expiresAt: Date.parse(round.expires_at),
    words: computeCloudWords(submissions, votes),
    participants: peopleCount,
    answered: new Set(submissions.filter((s) => !s.removed).map((s) => s.participant_id)).size,
  };
}

export function projectStudentState(
  round: RoundRow,
  participantId: string,
  peopleCount: number,
  submissions: { participant_id: string; text: string; blocked: boolean; removed: boolean }[],
  votes: { participant_id: string; word: string }[],
): StudentRoundState {
  const ownSubs = submissions.filter((s) => s.participant_id === participantId);
  const ownVotes = votes.filter((v) => v.participant_id === participantId);
  return {
    phase: effectivePhase(round),
    question: round.question,
    limit: round.word_limit,
    words: computeCloudWords(submissions, votes),
    participants: peopleCount,
    answered: new Set(submissions.filter((s) => !s.removed).map((s) => s.participant_id)).size,
    used: ownSubs.length,
    voted: [...ownVotes.map((v) => v.word), ...ownSubs.map((s) => s.text)],
  };
}

export async function createRoundServer(input: { question: string; limit: number; filter: boolean; minutes: number }) {
  const question = input.question.trim().slice(0, 160);
  if (!question) throw new Error("Vul eerst een vraag in.");
  const limit = Math.max(1, Math.min(3, Math.floor(input.limit) || 3));
  const minutes = VALID_MINUTES.has(input.minutes) ? input.minutes : 30;
  const hostToken = randomToken();
  const expiresAt = new Date(Date.now() + minutes * 60000).toISOString();

  await purgeExpired();

  for (let attempt = 0; attempt < 12; attempt++) {
    const code = randomPin();
    const { data, error } = await supabaseAdmin
      .from("wordcloud_rounds")
      .insert({ code, host_token: hostToken, question, word_limit: limit, filter_enabled: input.filter, phase: "live", expires_at: expiresAt })
      .select("*")
      .single();
    if (data) {
      return { hostToken, board: projectBoardState(data, 0, [], []) };
    }
    if (error?.code !== "23505") throw new Error("De ronde kon niet worden gestart.");
  }
  throw new Error("Er zijn tijdelijk te veel actieve rondes. Probeer opnieuw.");
}

export async function getBoardRoundServer(input: { code: string; hostToken: string }): Promise<{ ok: true; board: BoardRoundState } | { ok: false; error: string }> {
  const round = await fetchRoundByCode(input.code);
  if (!round || !safeEqual(round.host_token, input.hostToken)) return { ok: false, error: "Deze ronde is gewist of verlopen." };
  const details = await fetchRoundDetails(round.id);
  return { ok: true, board: projectBoardState(round, details.people.length, details.submissions, details.votes) };
}

export async function getTeacherOverviewServer(input: { code: string; hostToken: string }): Promise<{ ok: true; overview: TeacherOverviewState } | { ok: false; error: string }> {
  const round = await fetchRoundByCode(input.code);
  if (!round || !safeEqual(round.host_token, input.hostToken)) return { ok: false, error: "Ongeldige privélink of de ronde is al gewist." };
  const details = await fetchRoundDetails(round.id);
  const names = new Map(details.people.map((p) => [p.id, p.name]));
  const counts = new Map<string, number>();
  for (const s of details.submissions) counts.set(s.participant_id, (counts.get(s.participant_id) ?? 0) + 1);
  return {
    ok: true,
    overview: {
      phase: effectivePhase(round),
      question: round.question,
      limit: round.word_limit,
      expiresAt: Date.parse(round.expires_at),
      words: computeCloudWords(details.submissions, details.votes),
      people: details.people.map((p) => ({ id: p.id, name: p.name, count: counts.get(p.id) ?? 0 })),
      submissions: details.submissions.map((s) => ({
        id: s.id, participant: s.participant_id, name: names.get(s.participant_id) ?? "",
        text: s.text, blocked: s.blocked, removed: s.removed,
      })),
      votes: details.votes.map((v) => ({ participant: v.participant_id, name: names.get(v.participant_id) ?? "", word: v.word })),
    },
  };
}

export async function manageRoundServer(input: {
  code: string; hostToken: string; action: "close" | "clear" | "remove_word" | "remove_participant";
  word?: string; participantId?: string;
}): Promise<{ ok: true; board?: BoardRoundState } | { ok: false; error: string }> {
  const round = await fetchRoundByCode(input.code);
  if (!round || !safeEqual(round.host_token, input.hostToken)) return { ok: false, error: "Ronde niet gevonden." };
  if (input.action === "clear") {
    await supabaseAdmin.from("wordcloud_rounds").delete().eq("id", round.id);
    return { ok: true };
  }
  if (input.action === "close") {
    await supabaseAdmin.from("wordcloud_rounds").update({ phase: "closed" }).eq("id", round.id);
    round.phase = "closed";
  } else if (input.action === "remove_word" && input.word) {
    await Promise.all([
      supabaseAdmin.from("wordcloud_submissions").update({ removed: true }).eq("round_id", round.id).eq("text", input.word),
      supabaseAdmin.from("wordcloud_votes").delete().eq("round_id", round.id).eq("word", input.word),
    ]);
  } else if (input.action === "remove_participant" && input.participantId) {
    await supabaseAdmin.from("wordcloud_participants").delete().eq("round_id", round.id).eq("id", input.participantId);
  }
  const details = await fetchRoundDetails(round.id);
  return { ok: true, board: projectBoardState(round, details.people.length, details.submissions, details.votes) };
}

export async function joinRoundServer(input: { code: string; name: string }): Promise<{ ok: true; participantToken: string; state: StudentRoundState } | { ok: false; error: string }> {
  const round = await fetchRoundByCode(input.code);
  if (!round) return { ok: false, error: "Geen actieve ronde gevonden met deze pincode." };
  if (effectivePhase(round) !== "live") return { ok: false, error: "Deze ronde is al gesloten." };
  const nameProblem = validateStudentName(input.name);
  if (nameProblem) return { ok: false, error: nameProblem };

  const details = await fetchRoundDetails(round.id);
  if (details.people.length >= MAX_PARTICIPANTS) return { ok: false, error: "Deze ronde is vol." };

  const cleanName = input.name.trim();
  const normalized = normalizeWord(cleanName);
  const participantToken = randomToken();

  const { data, error } = await supabaseAdmin
    .from("wordcloud_participants")
    .insert({ round_id: round.id, participant_token: participantToken, name: cleanName, name_normalized: normalized })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") return { ok: false, error: "Deze naam doet al mee. Voeg de eerste letter van je achternaam toe." };
    return { ok: false, error: "Aanmelden lukt even niet. Probeer opnieuw." };
  }

  return {
    ok: true,
    participantToken,
    state: projectStudentState(round, data.id, details.people.length + 1, details.submissions, details.votes),
  };
}

async function resolveParticipant(code: string, participantToken: string) {
  const round = await fetchRoundByCode(code);
  if (!round) return { error: "Deze ronde is afgelopen of gewist." as const };
  const { data: person } = await supabaseAdmin
    .from("wordcloud_participants")
    .select("id")
    .eq("round_id", round.id)
    .eq("participant_token", participantToken)
    .maybeSingle();
  if (!person) return { error: "Je deelname is niet meer actief." as const };
  return { round, person };
}

export async function getStudentRoundServer(input: { code: string; participantToken: string }): Promise<{ ok: true; state: StudentRoundState } | { ok: false; error: string }> {
  const resolved = await resolveParticipant(input.code, input.participantToken);
  if ("error" in resolved) return { ok: false, error: resolved.error };
  const details = await fetchRoundDetails(resolved.round.id);
  return { ok: true, state: projectStudentState(resolved.round, resolved.person.id, details.people.length, details.submissions, details.votes) };
}

export async function submitWordServer(input: { code: string; participantToken: string; text: string }): Promise<{ ok: boolean; message: string; state?: StudentRoundState }> {
  const resolved = await resolveParticipant(input.code, input.participantToken);
  if ("error" in resolved) return { ok: false, message: resolved.error };
  const { round, person } = resolved;
  const details = await fetchRoundDetails(round.id);
  const makeState = (subs = details.submissions) => projectStudentState(round, person.id, details.people.length, subs, details.votes);

  if (effectivePhase(round) !== "live") return { ok: false, message: "De woordronde is gesloten.", state: makeState() };
  const ownSubs = details.submissions.filter((s) => s.participant_id === person.id);
  if (ownSubs.length >= round.word_limit) return { ok: false, message: "Je hebt het maximum ingestuurd.", state: makeState() };

  const checked = validateWordSubmission(input.text);
  if ("error" in checked) return { ok: false, message: checked.error, state: makeState() };
  if (ownSubs.some((s) => s.text === checked.normalized)) return { ok: false, message: "Dit heb je al ingestuurd.", state: makeState() };

  const blocked = round.filter_enabled && inappropriate(checked.normalized);
  const { data: inserted, error } = await supabaseAdmin
    .from("wordcloud_submissions")
    .insert({ round_id: round.id, participant_id: person.id, text: checked.normalized, blocked, removed: false })
    .select("id, participant_id, text, blocked, removed")
    .single();

  if (error || !inserted) return { ok: false, message: error?.code === "23505" ? "Dit heb je al ingestuurd." : "Versturen lukt even niet. Probeer opnieuw.", state: makeState() };
  const nextSubs = [...details.submissions, inserted];
  return { ok: !blocked, message: blocked ? "Je antwoord is tegengehouden door het taalfilter." : "Verstuurd!", state: makeState(nextSubs) };
}

export async function voteWordServer(input: { code: string; participantToken: string; word: string }): Promise<{ ok: boolean; message: string; state?: StudentRoundState }> {
  const resolved = await resolveParticipant(input.code, input.participantToken);
  if ("error" in resolved) return { ok: false, message: resolved.error };
  const { round, person } = resolved;
  const details = await fetchRoundDetails(round.id);
  const makeState = (votes = details.votes) => projectStudentState(round, person.id, details.people.length, details.submissions, votes);

  if (effectivePhase(round) !== "live") return { ok: false, message: "De woordronde is gesloten.", state: makeState() };
  const visible = computeCloudWords(details.submissions, details.votes);
  if (!visible.some((w) => w.text === input.word)) return { ok: false, message: "Dit woord staat niet meer op het bord.", state: makeState() };
  const already = details.votes.some((v) => v.participant_id === person.id && v.word === input.word)
    || details.submissions.some((s) => s.participant_id === person.id && s.text === input.word);
  if (already) return { ok: false, message: "Je hebt dit woord al gekozen.", state: makeState() };

  const { error } = await supabaseAdmin.from("wordcloud_votes").insert({ round_id: round.id, participant_id: person.id, word: input.word });
  if (error) return { ok: false, message: "Kiezen lukt even niet. Probeer opnieuw.", state: makeState() };
  const nextVotes = [...details.votes, { participant_id: person.id, word: input.word }];
  return { ok: true, message: "Gekozen!", state: makeState(nextVotes) };
}