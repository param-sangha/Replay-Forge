import { ReplayRepository } from "./replay.repository";
import { replayQueue } from "./replay.queue";

export class ReplayService {
  constructor(private repository: ReplayRepository) {}

  async enqueueReplay(requestId: string, targetUrl: string) {
    const pending = await this.repository.createPending({
      requestId,
      targetUrl,
    });

    await replayQueue.add("replay", {
      replayResultId: pending.id,
      requestId,
      targetUrl,
    } satisfies Record<string, unknown>);

    return pending;
  }

  getResultsForRequest(requestId: string) {
    return this.repository.findAllByRequest(requestId);
  }
}
