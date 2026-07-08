import { prisma } from "../../config/db";

interface CreatePendingReplayInput {
  requestId: string;
  targetUrl: string;
}

interface UpdateReplayResultInput {
  statusCode?: number;
  responseBody?: unknown;
  responseTimeMs?: number;
  diffReport?: unknown;
  status: string;
}

export class ReplayRepository {
  createPending(input: CreatePendingReplayInput) {
    return prisma.replayResult.create({
      data: {
        requestId: input.requestId,
        targetUrl: input.targetUrl,
        status: "pending",
      },
    });
  }

  update(id: string, input: UpdateReplayResultInput) {
    return prisma.replayResult.update({
      where: { id },
      data: {
        statusCode: input.statusCode,
        responseBody: input.responseBody as any,
        responseTimeMs: input.responseTimeMs,
        diffReport: input.diffReport as any,
        status: input.status,
      },
    });
  }

  findAllByRequest(requestId: string) {
    return prisma.replayResult.findMany({
      where: { requestId },
      orderBy: { createdAt: "desc" },
    });
  }
}
