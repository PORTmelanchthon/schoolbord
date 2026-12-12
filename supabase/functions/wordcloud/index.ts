// Supabase Edge Function "wordcloud" — vervangt de oude TanStack server-functies.
// De logica staat in src/sb/; `npm run sync:edge` kopieert die naar deze map.
import { createClient } from "npm:@supabase/supabase-js@2";
import { wordcloudSchemas, type WordcloudFn } from "./wordcloud.schemas.ts";
import * as server from "./wordcloud.server.ts";

server.setAdminClient(createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
}));

const ALLOWED = (Deno.env.get("ALLOWED_ORIGINS") ?? "*").split(",").map(s => s.trim());
function cors(origin: string | null) {
  const allow = ALLOWED.includes("*") ? "*" : origin && ALLOWED.includes(origin) ? origin : ALLOWED[0] ?? "";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info, x-region",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

// deno-lint-ignore no-explicit-any
const handlers: Record<WordcloudFn, (data: any) => Promise<unknown>> = {
  createRound: d => server.createRoundServer(d),
  getBoardRound: d => server.getBoardRoundServer(d),
  getTeacherOverview: d => server.getTeacherOverviewServer(d),
  manageRound: d => server.manageRoundServer(d),
  joinRound: d => server.joinRoundServer(d),
  getStudentRound: d => server.getStudentRoundServer(d),
  submitWord: d => server.submitWordServer(d),
  voteWord: d => server.voteWordServer(d),
  joinInfo: d => server.joinInfoServer(d.code),
};

Deno.serve(async req => {
  const headers = { ...cors(req.headers.get("origin")), "Content-Type": "application/json" };
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Alleen POST" }), { status: 405, headers });
  try {
    const body = await req.json() as { fn?: string; data?: unknown };
    const fn = body.fn as WordcloudFn;
    if (!fn || !(fn in handlers)) return new Response(JSON.stringify({ error: "Onbekende actie" }), { status: 400, headers });
    const parsed = wordcloudSchemas[fn].safeParse(body.data);
    if (!parsed.success) return new Response(JSON.stringify({ error: "Ongeldige invoer" }), { status: 400, headers });
    return new Response(JSON.stringify(await handlers[fn](parsed.data)), { headers });
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: "Tijdelijk niet bereikbaar" }), { status: 500, headers });
  }
});
