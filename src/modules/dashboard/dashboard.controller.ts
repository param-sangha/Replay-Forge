import { Response, NextFunction } from "express";
import { DashboardService } from "./dashboard.service";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";

export class DashboardController {
  constructor(private service: DashboardService) {}

  getStats = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { projectId } = req.params;
      const stats = await this.service.getStats(req.user!.userId, projectId);
      res.status(200).json(stats);
    } catch (err) {
      next(err);
    }
  };

  getRecentCaptured = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { projectId } = req.params;
      const captured = await this.service.getRecentCaptured(
        req.user!.userId,
        projectId,
      );
      res.status(200).json(captured);
    } catch (err) {
      next(err);
    }
  };

  getRecentReplays = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { projectId } = req.params;
      const replays = await this.service.getRecentReplays(
        req.user!.userId,
        projectId,
      );
      res.status(200).json(replays);
    } catch (err) {
      next(err);
    }
  };
}
