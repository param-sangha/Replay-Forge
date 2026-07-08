import { Queue } from "bullmq";
import { redisConnection } from "../../config/redis";
import { ReplayJobData } from "./replay.types";

export const replayQueue = new Queue<ReplayJobData>("replay-queue", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: true,
    removeOnFail: false,
  },
});
