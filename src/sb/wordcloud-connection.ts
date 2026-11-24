import type { DataConnection, Peer } from "peerjs";
import { z } from "zod";
import { approveParticipant, newRound, joinRound, removeWord, startRound, studentRound, submitWord, voteWord, type Round, type StudentRound } from "./wordcloud";

/** STUN finds direct routes; TURN relays (encrypted) when school wifi and 4G/5G cannot reach each other. */
const PEER_OPTIONS = { debug: 0, config: { iceServers: [
  { urls: ["stun:stun.l.google.com:19302", "stun:global.stun.twilio.com:3478"] },
  { urls: ["turn:openrelay.metered.ca:80", "turn:openrelay.metered.ca:443", "turn:openrelay.metered.ca:443?transport=tcp"], username: "openrelayproject", credential: "openrelayproject" },
] } };
export const roomPeerId = (code: string) => `schoolbord-wolk-${code.toLowerCase()}`;
export function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return [...bytes].map((b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 30] ?? "a").join("");
}
export function privateToken() { return [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join(""); }
const command = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("join"), name: z.string().max(32) }),
  z.object({ kind: z.literal("teacher"), token: z.string().max(48) }),
  z.object({ kind: z.literal("submit"), text: z.string().max(48) }),
  z.object({ kind: z.literal("vote"), text: z.string().max(48) }),
  z.object({ kind: z.literal("approve"), id: z.string().max(128) }),
  z.object({ kind: z.literal("reject"), id: z.string().max(128) }),
  z.object({ kind: z.literal("remove"), text: z.string().max(48) }),
]);
export const studentSnapshotSchema = z.object({
  phase: z.enum(["lobby", "live", "closed"]), question: z.string().max(160), limit: z.number().int().min(1).max(3),
  words: z.array(z.object({ text: z.string().max(48), count: z.number().int().positive() })).max(180),
  participants: z.number(), answered: z.number(), approved: z.boolean(), used: z.number(), voted: z.array(z.string()).max(180),
});
export interface HostView { round: Round; code: string; token: string; ready: boolean; error: string; expiresAt: number; teacherConnected: boolean }
export interface CloudHost {
  approve: (id: string) => void; reject: (id: string) => void;
  start: () => void; close: () => void; destroy: () => void;
}
/** Only the signalling handshake uses PeerJS's public service. Answers are sent on WebRTC data channels. */
export async function createCloudHost(question: string, limit: number, filter: boolean, minutes: number, notify: (view: HostView) => void): Promise<CloudHost> {
  minutes = [15, 30, 60].includes(minutes) ? minutes : 30;
  const { Peer: PeerClass } = await import("peerjs");
  const code = randomCode(), token = privateToken();
  const round = newRound(question, limit, filter);
  const connections = new Map<string, { connection: DataConnection; teacher: boolean; joined: boolean }>();
  const peer = new PeerClass(roomPeerId(code), PEER_OPTIONS);
  let ready = false, error = "", destroyed = false;
  const expiresAt = Date.now() + minutes * 60000;
  const publish = () => {
    if (destroyed) return;
    for (const [id, entry] of connections) if (entry.connection.open && entry.joined) {
      entry.connection.send(entry.teacher ? { kind: "overview", round } : { kind: "state", state: studentRound(round, id) });
    }
    notify({ round: structuredClone(round), code, token, ready, error, expiresAt, teacherConnected: [...connections.values()].some((c) => c.teacher && c.connection.open) });
  };
  const close = () => { round.phase = "closed"; publish(); };
  const reject = (id: string) => {
    // Revocation also removes this student's votes and contributions.
    round.people = round.people.filter((p) => p.id !== id);
    round.submissions = round.submissions.filter((s) => s.participant !== id);
    round.votes = round.votes.filter((v) => v.participant !== id);
    const entry = connections.get(id);
    entry?.connection.send({ kind: "error", message: "Je aanmelding is afgewezen door de docent.", rejected: true });
    entry?.connection.close(); connections.delete(id); publish();
  };
  const expiry = setTimeout(close, minutes * 60000);
  peer.on("open", () => { ready = true; error = ""; publish(); });
  peer.on("error", () => { error = "Verbinden lukt niet. Controleer je netwerk en open een nieuwe ronde."; publish(); });
  peer.on("disconnected", () => { error = "De verbindingsdienst is niet bereikbaar. Bestaande deelnemers kunnen blijven meedoen."; publish(); });
  peer.on("connection", (connection) => {
    if (connections.size >= 65 || round.phase === "closed") { connection.on("open", () => { connection.send({ kind: "error", message: "Deze ronde is gesloten.", rejected: true }); connection.close(); }); return; }
    const entry = { connection, teacher: false, joined: false };
    connections.set(connection.peer, entry);
    const timeout = setTimeout(() => { if (!entry.joined) { connection.close(); connections.delete(connection.peer); } }, 15000);
    let last = 0;
    connection.on("data", (raw) => {
      const result = command.safeParse(raw);
      if (!result.success) return;
      const msg = result.data;
      if (Date.now() - last < 150) { connection.send({ kind: "result", ok: false, message: "Even wachten en opnieuw proberen." }); return; }
      last = Date.now();
      let problem: string | null = null;
      if (msg.kind === "teacher") {
        if (msg.token !== token) { connection.send({ kind: "error", message: "Ongeldige privélink.", rejected: true }); connection.close(); return; }
        entry.teacher = true; entry.joined = true; clearTimeout(timeout);
      } else if (msg.kind === "join" && !entry.teacher) {
        problem = joinRound(round, connection.peer, msg.name);
        if (!problem) { entry.joined = true; clearTimeout(timeout); const p = round.people.find((p) => p.id === connection.peer); if (p) p.connected = true; }
      } else if (!entry.joined) return;
      else if (msg.kind === "submit" && !entry.teacher) problem = submitWord(round, connection.peer, msg.text, crypto.randomUUID());
      else if (msg.kind === "vote" && !entry.teacher) problem = voteWord(round, connection.peer, msg.text);
      else if (msg.kind === "approve" && entry.teacher) approveParticipant(round, msg.id);
      else if (msg.kind === "reject" && entry.teacher) { reject(msg.id); return; }
      else if (msg.kind === "remove" && entry.teacher) removeWord(round, msg.text);
      else return;
      connection.send({ kind: "result", ok: !problem, message: problem ?? (msg.kind === "submit" ? "Verstuurd!" : msg.kind === "vote" ? "Gekozen!" : "Verbonden") });
      publish();
    });
    connection.on("close", () => {
      clearTimeout(timeout); if (connections.get(connection.peer) !== entry) return;
      connections.delete(connection.peer);
      const person = round.people.find((p) => p.id === connection.peer); if (person) person.connected = false;
      publish();
    });
    connection.on("error", () => { connection.close(); });
  });
  publish();
  return { approve: (id) => { approveParticipant(round, id); publish(); }, reject, start: () => { if (startRound(round)) publish(); }, close,
    destroy: () => { close(); destroyed = true; clearTimeout(expiry); for (const c of connections.values()) c.connection.close(); connections.clear(); peer.destroy(); round.people = []; round.submissions = []; round.votes = []; } };
}

export interface CloudGuest { send: (data: unknown) => void; destroy: () => void }
export type GuestMessage = { kind: "state"; state: StudentRound } | { kind: "overview"; round: Round } | { kind: "result"; ok: boolean; message: string } | { kind: "error"; message: string; rejected?: boolean };
export async function connectCloudGuest(code: string, onMessage: (msg: GuestMessage) => void, onOpen: () => void, onDisconnect: () => void): Promise<CloudGuest> {
  const { Peer: PeerClass } = await import("peerjs");
  // Generate our own identifier: avoids cached/rate-limited public /id lookups.
  const peer: Peer = new PeerClass(`schoolbord-deelnemer-${crypto.randomUUID()}`, PEER_OPTIONS);
  let connection: DataConnection | null = null;
  let finished = false;
  const fail = () => { if (!finished) { finished = true; clearTimeout(timeout); onDisconnect(); connection?.close(); peer.destroy(); } };
  const timeout = setTimeout(fail, 20000);
  peer.on("open", () => {
    if (finished) return;
    connection = peer.connect(roomPeerId(code), { reliable: true });
    connection.on("open", () => { clearTimeout(timeout); onOpen(); });
    connection.on("data", (data) => {
      if (!data || typeof data !== "object" || !("kind" in data)) return;
      if (data.kind === "state" && "state" in data) { const s = studentSnapshotSchema.safeParse(data.state); if (s.success) onMessage({ kind: "state", state: s.data }); }
      else if (data.kind === "overview" || data.kind === "result" || data.kind === "error") onMessage(data as GuestMessage);
    });
    connection.on("close", fail); connection.on("error", fail);
  });
  peer.on("error", fail);
  return { send: (data) => { if (connection?.open && !finished) connection.send(data); }, destroy: () => { finished = true; clearTimeout(timeout); connection?.close(); peer.destroy(); } };
}

export function downloadCsv(contents: string, name: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}