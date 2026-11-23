import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import type { HostView } from "@/sb/wordcloud-connection";

const transport = vi.hoisted(() => {
  class Events {
    callbacks = new Map<string, ((data?: unknown) => void)[]>();
    on(event: string, callback: (data?: unknown) => void) { this.callbacks.set(event, [...(this.callbacks.get(event) ?? []), callback]); return this; }
    emit(event: string, data?: unknown) { for (const callback of this.callbacks.get(event) ?? []) callback(data); }
  }
  class Connection extends Events {
    open = true; sent: unknown[] = [];
    constructor(public peer: string) { super(); }
    send(value: unknown) { this.sent.push(structuredClone(value)); }
    close() { this.open = false; this.emit("close"); }
  }
  class Peer extends Events {
    destroyed = false;
    constructor() { super(); peers.push(this); queueMicrotask(() => this.emit("open")); }
    destroy() { this.destroyed = true; }
  }
  const peers: Peer[] = [];
  return { Peer, Connection, peers };
});
vi.mock("peerjs", () => ({ Peer: transport.Peer }));
import { createCloudHost } from "@/sb/wordcloud-connection";

describe("Woordwolk private message boundary (test transport)", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("crypto", webcrypto); transport.peers.length = 0; });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  async function setup() {
    const views: HostView[] = [];
    const host = await createCloudHost("Water", 3, true, 30, (v) => views.push(v));
    await vi.advanceTimersByTimeAsync(1);
    const peer = transport.peers.at(-1), view = views.at(-1);
    if (!peer || !view) throw new Error("Host missing");
    const student = new transport.Connection("anna-id"); peer.emit("connection", student);
    student.emit("data", { kind: "join", name: "Anna" });
    await vi.advanceTimersByTimeAsync(200);
    return { host, peer, student, view, views };
  }
  it("never sends names or the teacher capability to a pupil", async () => {
    const { host, student, view } = await setup();
    host.approve("anna-id"); host.start();
    student.emit("data", { kind: "submit", text: "water" });
    const packet = JSON.stringify(student.sent);
    expect(packet).toContain("water"); expect(packet).not.toContain("Anna"); expect(packet).not.toContain(view.token);
    host.destroy();
  });
  it("does not let a pupil approve their own name", async () => {
    const { host, student, views } = await setup();
    student.emit("data", { kind: "approve", id: "anna-id" }); host.start();
    expect(views.at(-1)?.round.phase).toBe("lobby"); expect(views.at(-1)?.round.people[0]?.approved).toBe(false);
    host.destroy();
  });
  it("reveals the overview only with the correct private capability", async () => {
    const { host, peer, view } = await setup();
    const wrong = new transport.Connection("wrong"); peer.emit("connection", wrong); wrong.emit("data", { kind: "teacher", token: "0".repeat(48) });
    expect(wrong.open).toBe(false); expect(JSON.stringify(wrong.sent)).not.toContain("Anna");
    const teacher = new transport.Connection("teacher"); peer.emit("connection", teacher); teacher.emit("data", { kind: "teacher", token: view.token });
    expect(JSON.stringify(teacher.sent)).toContain("Anna");
    host.destroy();
  });
  it("stops input after 30 minutes and destroys the host on removal", async () => {
    const { host, peer, student, views } = await setup(); host.approve("anna-id"); host.start();
    await vi.advanceTimersByTimeAsync(30 * 60000);
    student.emit("data", { kind: "submit", text: "water" });
    expect(views.at(-1)?.round.phase).toBe("closed"); expect(views.at(-1)?.round.submissions).toHaveLength(0);
    host.destroy(); expect(peer.destroyed).toBe(true); expect(student.open).toBe(false);
  });
});