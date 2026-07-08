import { Response, NextFunction } from "express";
import { CaptureService } from "./capture.service";
import { CaptureRepository } from "./capture.repository";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";

export class CaptureController {
  constructor(
    private service: CaptureService,
    private repository: CaptureRepository,
  ) {}

  handle = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { projectId } = req.params;
      const path = "/" + (req.params[0] || "");

      const result = await this.service.forwardAndCapture(
        req.user!.userId,
        projectId,
        req.method,
        path,
        req.headers as Record<string, unknown>,
        req.body,
      );

      res.status(result.statusCode).json(result.responseBody);
    } catch (err) {
      next(err);
    }
  };

  list = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { projectId } = req.params;
      const requests = await this.repository.findAllByProject(projectId);
      res.status(200).json(requests);
    } catch (err) {
      next(err);
    }
  };
}
