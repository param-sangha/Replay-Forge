import { Queue } from "bullmq";
import { redisConnection } from "../../config/redis";

export const replayQueue = new Queue("replay-queue", {
  connection: redisConnection as any,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: true,
    removeOnFail: false,
  },
});
