import type { z } from "zod";
import type { wordcloudSchemas, WordcloudFn } from "./wordcloud.schemas";
import type {
  createRoundServer, getBoardRoundServer, getStudentRoundServer, getTeacherOverviewServer,
  joinInfoServer, joinRoundServer, manageRoundServer, submitWordServer, voteWordServer,
} from "./wordcloud.server";

/**
 * Woordwolk-aanroepen gaan naar de Supabase Edge Function "wordcloud" in de EU (Frankfurt).
 * Browsers praten nooit rechtstreeks met de tabellen; alleen de functie (service role) doet dat.
 */
const BASE = (import.meta.env['VITE_SUPABASE_URL'] ?? "").replace(/\/+$/, "");
const KEY = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] ?? "";

type Out<F extends (...args: never[]) => unknown> = Awaited<ReturnType<F>>;

function remote<N extends WordcloudFn, R>(fn: N) {
  return async ({ data }: { data: z.input<(typeof wordcloudSchemas)[N]> }): Promise<R> => {
    const res = await fetch(`${BASE}/functions/v1/wordcloud`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY, "x-region": "eu-central-1" },
      body: JSON.stringify({ fn, data }),
    });
    if (!res.ok) throw new Error(`Woordwolk niet bereikbaar (${res.status})`);
    return (await res.json()) as R;
  };
}

export const createWordcloudRound = remote<"createRound", Out<typeof createRoundServer>>("createRound");
export const getBoardRound = remote<"getBoardRound", Out<typeof getBoardRoundServer>>("getBoardRound");
export const getTeacherOverview = remote<"getTeacherOverview", Out<typeof getTeacherOverviewServer>>("getTeacherOverview");
export const manageWordcloudRound = remote<"manageRound", Out<typeof manageRoundServer>>("manageRound");
export const joinWordcloudRound = remote<"joinRound", Out<typeof joinRoundServer>>("joinRound");
export const getStudentRound = remote<"getStudentRound", Out<typeof getStudentRoundServer>>("getStudentRound");
export const submitWordcloudWord = remote<"submitWord", Out<typeof submitWordServer>>("submitWord");
export const voteWordcloudWord = remote<"voteWord", Out<typeof voteWordServer>>("voteWord");
export const getWordcloudJoinInfo = remote<"joinInfo", Out<typeof joinInfoServer>>("joinInfo");
