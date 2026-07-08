import { z } from "zod";

export const enqueueReplaySchema = z.object({
  targetUrl: z.string().url(),
});
