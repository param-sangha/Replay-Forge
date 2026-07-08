import { Response, NextFunction } from "express";
import { ReplayService } from "./replay.service";
import { enqueueReplaySchema } from "./replay.validator";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";

export class ReplayController {
  constructor(private service: ReplayService) {}

  enqueue = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { requestId } = req.params;
      const { targetUrl } = enqueueReplaySchema.parse(req.body);
      const pending = await this.service.enqueueReplay(requestId, targetUrl);
      res.status(202).json(pending);
    } catch (err) {
      next(err);
    }
  };

  getResults = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { requestId } = req.params;
      const results = await this.service.getResultsForRequest(requestId);
      res.status(200).json(results);
    } catch (err) {
      next(err);
    }
  };
}
