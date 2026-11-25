import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const pinSchema = z.string().regex(/^\d{4}$/);
const tokenSchema = z.string().regex(/^[a-f0-9]{48}$/);

export const createWordcloudRound = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ question: z.string().min(1).max(160), limit: z.number().int().min(1).max(3), filter: z.boolean(), minutes: z.number().int() }).parse(data),
  )
  .handler(async ({ data }) => {
    const { createRoundServer } = await import("./wordcloud.server");
    return createRoundServer(data);
  });

export const getBoardRound = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ code: pinSchema, hostToken: tokenSchema }).parse(data))
  .handler(async ({ data }) => {
    const { getBoardRoundServer } = await import("./wordcloud.server");
    return getBoardRoundServer(data);
  });

export const getTeacherOverview = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ code: pinSchema, hostToken: tokenSchema }).parse(data))
  .handler(async ({ data }) => {
    const { getTeacherOverviewServer } = await import("./wordcloud.server");
    return getTeacherOverviewServer(data);
  });

export const manageWordcloudRound = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({
      code: pinSchema,
      hostToken: tokenSchema,
      action: z.enum(["close", "clear", "remove_word", "remove_participant"]),
      word: z.string().max(48).optional(),
      participantId: z.string().uuid().optional(),
    }).parse(data),
  )
  .handler(async ({ data }) => {
    const { manageRoundServer } = await import("./wordcloud.server");
    return manageRoundServer({
      code: data.code,
      hostToken: data.hostToken,
      action: data.action,
      ...(data.word !== undefined ? { word: data.word } : {}),
      ...(data.participantId !== undefined ? { participantId: data.participantId } : {}),
    });
  });

export const joinWordcloudRound = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ code: pinSchema, name: z.string().min(1).max(32) }).parse(data))
  .handler(async ({ data }) => {
    const { joinRoundServer } = await import("./wordcloud.server");
    return joinRoundServer(data);
  });

export const getStudentRound = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ code: pinSchema, participantToken: tokenSchema }).parse(data))
  .handler(async ({ data }) => {
    const { getStudentRoundServer } = await import("./wordcloud.server");
    return getStudentRoundServer(data);
  });

export const submitWordcloudWord = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ code: pinSchema, participantToken: tokenSchema, text: z.string().min(1).max(48) }).parse(data))
  .handler(async ({ data }) => {
    const { submitWordServer } = await import("./wordcloud.server");
    return submitWordServer(data);
  });

export const voteWordcloudWord = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ code: pinSchema, participantToken: tokenSchema, word: z.string().min(1).max(48) }).parse(data))
  .handler(async ({ data }) => {
    const { voteWordServer } = await import("./wordcloud.server");
    return voteWordServer(data);
  });