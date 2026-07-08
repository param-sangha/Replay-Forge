import { Worker, Job } from "bullmq";
import axios from "axios";
import { redisConnection } from "../../config/redis";
import { prisma } from "../../config/db";
import { ReplayRepository } from "./replay.repository";
import { compareResponses } from "../comparison/comparison.service";
import { ReplayJobData } from "./replay.types";
import { logger } from "../../utils/logger";

const replayRepository = new ReplayRepository();

async function processReplayJob(job: Job<ReplayJobData>) {
  const { replayResultId, requestId, targetUrl } = job.data;

  const original = await prisma.capturedRequest.findUnique({
    where: { id: requestId },
  });
  if (!original) {
    throw new Error(`Captured request ${requestId} not found`);
  }

  const startTime = Date.now();
  let statusCode: number;
  let responseBody: unknown;

  try {
    const response = await axios({
      method: original.method,
      url: `${targetUrl}${original.path}`,
      headers: original.headers as Record<string, string>,
      data: original.body,
      validateStatus: () => true,
      timeout: 15000,
    });
    statusCode = response.status;
    responseBody = response.data;
  } catch (err) {
    statusCode = 502;
    responseBody = { error: "Failed to reach replay target" };
  }

  const responseTimeMs = Date.now() - startTime;

  const diffReport = compareResponses(
    {
      statusCode: original.statusCode,
      responseTimeMs: original.responseTimeMs,
      responseBody: original.responseBody,
    },
    { statusCode, responseTimeMs, responseBody },
  );

  await replayRepository.update(replayResultId, {
    statusCode,
    responseBody,
    responseTimeMs,
    diffReport,
    status: "completed",
  });

  logger.info(
    { replayResultId, statusCodeMatch: diffReport.statusCodeMatch },
    "Replay job completed",
  );
}

export const replayWorker = new Worker<ReplayJobData>(
  "replay-queue",
  processReplayJob,
  {
    connection: redisConnection as any,
    concurrency: 5,
  },
);

replayWorker.on("failed", async (job, err) => {
  if (job) {
    await replayRepository.update(job.data.replayResultId, {
      status: "failed",
    });
    logger.error(
      { jobId: job.id, err: err.message },
      "Replay job failed permanently",
    );
  }
});
