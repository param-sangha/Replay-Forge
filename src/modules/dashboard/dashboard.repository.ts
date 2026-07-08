import { prisma } from "../../config/db";

export class DashboardRepository {
  countCapturedRequests(projectId: string) {
    return prisma.capturedRequest.count({ where: { projectId } });
  }

  async getReplayStats(projectId: string) {
    const results = await prisma.replayResult.findMany({
      where: { request: { projectId } },
      select: { status: true, responseTimeMs: true },
    });

    return results;
  }

  getRecentCaptured(projectId: string, limit: number) {
    return prisma.capturedRequest.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  getRecentReplays(projectId: string, limit: number) {
    return prisma.replayResult.findMany({
      where: { request: { projectId } },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { request: true },
    });
  }
}
