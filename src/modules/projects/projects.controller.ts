import { Response, NextFunction } from "express";
import { ProjectsService } from "./projects.service";
import { createProjectSchema } from "./projects.validator";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";

export class ProjectsController {
  constructor(private service: ProjectsService) {}

  create = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const parsed = createProjectSchema.parse(req.body);
      const project = await this.service.create(req.user!.userId, parsed);
      res.status(201).json(project);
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
      const projects = await this.service.list(req.user!.userId);
      res.status(200).json(projects);
    } catch (err) {
      next(err);
    }
  };

  getById = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const project = await this.service.getById(
        req.user!.userId,
        req.params.id,
      );
      res.status(200).json(project);
    } catch (err) {
      next(err);
    }
  };
}
