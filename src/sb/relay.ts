/**
 * PeerJS-shaped relay over Lovable Cloud realtime broadcast (WebSocket on port 443).
 * Works across school wifi and 4G/5G; nothing is stored — messages only pass through.
 */
import type { RealtimeChannel } from "@supabase/supabase-js";

type Cb = (data?: unknown) => void;
class Events {
  private cbs = new Map<string, Cb[]>();
  on(event: string, cb: Cb) { this.cbs.set(event, [...(this.cbs.get(event) ?? []), cb]); return this; }
  protected emit(event: string, data?: unknown) { for (const cb of this.cbs.get(event) ?? []) cb(data); }
}
const SILENCE = 45000, PING = 15000;
const getClient = async () => (await import("@/integrations/supabase/client")).supabase;
const pairName = (host: string, guest: string) => `sbw-pair-${host}-${guest}`;

export class DataConnection extends Events {
  open = false;
  private last = Date.now();
  private timer: ReturnType<typeof setInterval> | null = null;
  constructor(public peer: string, private channel: RealtimeChannel, private side: "h" | "g", private onGone: () => void) {
    super();
    channel.on("broadcast", { event: side === "h" ? "g2h" : "h2g" }, ({ payload }) => {
      this.last = Date.now();
      const p = payload as { t?: string; d?: unknown };
      if (p.t === "welcome" && side === "g" && !this.open) this.markOpen();
      else if (p.t === "bye") this.finish();
      else if (p.t === "data" && this.open) this.emit("data", p.d);
    });
  }
  markOpen() {
    if (this.open) return;
    this.open = true; this.last = Date.now();
    this.timer = setInterval(() => { if (Date.now() - this.last > SILENCE) this.finish(); else this.raw("ping"); }, PING);
    this.emit("open");
  }
  raw(t: string, d?: unknown) { void this.channel.send({ type: "broadcast", event: this.side === "h" ? "h2g" : "g2h", payload: { t, d } }); }
  send(d: unknown) { if (this.open) this.raw("data", d); }
  close() { if (this.open) this.raw("bye"); this.finish(); }
  private finish() {
    const was = this.open || !!this.timer;
    this.open = false; if (this.timer) clearInterval(this.timer); this.timer = null;
    this.onGone();
    if (was) this.emit("close");
  }
}

export class Peer extends Events {
  private lobby: RealtimeChannel | null = null;
  private conns = new Map<string, DataConnection>();
  private destroyed = false;
  constructor(public id: string, _options?: unknown) { super(); }
  /** Host: listen for hellos on the public room channel. */
  async listen() {
    const sb = await getClient();
    if (this.destroyed) return;
    this.lobby = sb.channel(`sbw-room-${this.id}`, { config: { broadcast: { self: false } } });
    this.lobby.on("broadcast", { event: "hello" }, ({ payload }) => {
      const guest = (payload as { from?: unknown }).from;
      if (typeof guest !== "string" || !/^[a-z0-9-]{8,64}$/.test(guest) || this.destroyed) return;
      const existing = this.conns.get(guest);
      if (existing) { existing.raw("welcome"); return; }
      const ch = sb.channel(pairName(this.id, guest), { config: { broadcast: { self: false } } });
      const conn = new DataConnection(guest, ch, "h", () => { this.conns.delete(guest); void sb.removeChannel(ch); });
      this.conns.set(guest, conn);
      this.emit("connection", conn);
      ch.subscribe((status) => { if (status === "SUBSCRIBED") { conn.markOpen(); conn.raw("welcome"); } });
    });
    this.lobby.subscribe((status) => {
      if (status === "SUBSCRIBED") this.emit("open");
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") this.emit("error");
    });
  }
  /** Guest: open a private pair channel, then knock on the room until the host answers. */
  async dial(host: string): Promise<DataConnection> {
    const sb = await getClient();
    const room = sb.channel(`sbw-room-${host}`, { config: { broadcast: { self: false } } });
    const ch = sb.channel(pairName(host, this.id), { config: { broadcast: { self: false } } });
    let knock: ReturnType<typeof setInterval> | null = null;
    const stopKnock = () => { if (knock) clearInterval(knock); knock = null; void sb.removeChannel(room); };
    const conn = new DataConnection(host, ch, "g", () => { stopKnock(); void sb.removeChannel(ch); });
    conn.on("open", stopKnock);
    this.conns.set(host, conn);
    let pairReady = false, roomReady = false;
    const hello = () => { if (pairReady && roomReady && !conn.open) void room.send({ type: "broadcast", event: "hello", payload: { from: this.id } }); };
    ch.subscribe((s) => { if (s === "SUBSCRIBED") { pairReady = true; hello(); } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") this.emit("error"); });
    room.subscribe((s) => { if (s === "SUBSCRIBED") { roomReady = true; hello(); knock = setInterval(hello, 1500); } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") this.emit("error"); });
    return conn;
  }
  destroy() {
    this.destroyed = true;
    for (const c of [...this.conns.values()]) c.close();
    this.conns.clear();
    const lobby = this.lobby; this.lobby = null;
    if (lobby) void getClient().then((sb) => sb.removeChannel(lobby));
  }
}
