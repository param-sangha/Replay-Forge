export interface ProjectStats {
  totalCaptured: number;
  totalReplays: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  avgReplayLatencyMs: number;
}
