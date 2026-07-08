import { DashboardRepository } from "./dashboard.repository";
import { ProjectsRepository } from "../projects/projects.repository";
import { ProjectStats } from "./dashboard.types";

export class DashboardService {
  constructor(
    private repository: DashboardRepository,
    private projectsRepository: ProjectsRepository,
  ) {}

  private async assertOwnership(userId: string, projectId: string) {
    const project = await this.projectsRepository.findByIdAndUser(
      projectId,
      userId,
    );
    if (!project) {
      throw new Error("PROJECT_NOT_FOUND");
    }
  }

  async getStats(userId: string, projectId: string): Promise<ProjectStats> {
    await this.assertOwnership(userId, projectId);

    const totalCaptured =
      await this.repository.countCapturedRequests(projectId);
    const replayResults = await this.repository.getReplayStats(projectId);

    const completed = replayResults.filter((r) => r.status === "completed");
    const failed = replayResults.filter((r) => r.status === "failed");

    const avgReplayLatencyMs =
      completed.length > 0
        ? Math.round(
            completed.reduce((sum, r) => sum + (r.responseTimeMs || 0), 0) /
              completed.length,
          )
        : 0;

    return {
      totalCaptured,
      totalReplays: replayResults.length,
      successCount: completed.length,
      failureCount: failed.length,
      successRate:
        replayResults.length > 0
          ? Math.round((completed.length / replayResults.length) * 100)
          : 0,
      avgReplayLatencyMs,
    };
  }

  async getRecentCaptured(userId: string, projectId: string, limit = 20) {
    await this.assertOwnership(userId, projectId);
    return this.repository.getRecentCaptured(projectId, limit);
  }

  async getRecentReplays(userId: string, projectId: string, limit = 20) {
    await this.assertOwnership(userId, projectId);
    return this.repository.getRecentReplays(projectId, limit);
  }
}
