// GEGENEREERD door scripts/sync-edge-function.mjs — niet hier bewerken.
import { z } from "npm:zod@3";

/** Invoervalidatie voor de woordwolk; gedeeld door browser en Edge Function. */
const pinSchema = z.string().regex(/^\d{4}$/);
const tokenSchema = z.string().regex(/^[a-f0-9]{48}$/);

export const wordcloudSchemas = {
  createRound: z.object({ question: z.string().min(1).max(160), limit: z.number().int().min(1).max(3), filter: z.boolean(), minutes: z.number().int().min(1).max(60), anonymous: z.boolean().default(false), shareWords: z.boolean().default(false) }),
  getBoardRound: z.object({ code: pinSchema, hostToken: tokenSchema }),
  getTeacherOverview: z.object({ code: pinSchema, hostToken: tokenSchema }),
  manageRound: z.object({
    code: pinSchema,
    hostToken: tokenSchema,
    action: z.enum(["close", "clear", "remove_word", "remove_participant", "start", "close_admission", "hide_word", "restore_word", "spotlight", "merge_words", "next_question"]),
    word: z.string().max(48).optional(),
    participantId: z.string().uuid().optional(),
    target: z.string().max(48).optional(), question: z.string().min(1).max(160).optional(), minutes: z.number().int().min(1).max(60).optional(),
  }),
  joinRound: z.object({ code: pinSchema, name: z.string().max(32) }),
  getStudentRound: z.object({ code: pinSchema, participantToken: tokenSchema }),
  submitWord: z.object({ code: pinSchema, participantToken: tokenSchema, text: z.string().min(1).max(48) }),
  voteWord: z.object({ code: pinSchema, participantToken: tokenSchema, word: z.string().min(1).max(48) }),
  joinInfo: z.object({ code: pinSchema }),
};
export type WordcloudFn = keyof typeof wordcloudSchemas;
