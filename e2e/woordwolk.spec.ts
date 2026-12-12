import { expect, test } from "@playwright/test";

// Test de woordwolk-backend (Supabase Edge Function, EU) van begin tot eind.
// Alleen voor de eigen versie; de Lovable-site gebruikt nog zijn eigen backend.
const FN = process.env["WORDCLOUD_URL"];
const KEY = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "";

test("woordwolk: ronde starten, meedoen, woord insturen, wissen", async ({ request }) => {
  test.skip(!FN, "WORDCLOUD_URL niet gezet");
  const call = async (fn: string, data: unknown) => {
    const res = await request.post(FN!, { headers: { apikey: KEY, "x-region": "eu-central-1" }, data: { fn, data } });
    expect(res.status()).toBe(200);
    return res.json();
  };
  const ronde = await call("createRound", { question: "Automatische test", limit: 1, filter: true, minutes: 1 });
  const { code } = ronde.board, host = ronde.hostToken;
  try {
    const leerling = await call("joinRound", { code, name: "Testbot" });
    expect(leerling.ok).toBe(true);
    expect((await call("manageRound", { code, hostToken: host, action: "start" })).ok).toBe(true);
    expect((await call("submitWord", { code, participantToken: leerling.participantToken, text: "zon" })).ok).toBe(true);
    const bord = await call("getBoardRound", { code, hostToken: host });
    expect(bord.board.words).toEqual([{ text: "zon", count: 1 }]);
  } finally {
    expect((await call("manageRound", { code, hostToken: host, action: "clear" })).ok).toBe(true);
  }
});
