import { Router } from "express";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";
import { DashboardRepository } from "./dashboard.repository";
import { ProjectsRepository } from "../projects/projects.repository";
import { requireAuth } from "../../middlewares/auth.middleware";

const repository = new DashboardRepository();
const projectsRepository = new ProjectsRepository();
const service = new DashboardService(repository, projectsRepository);
const controller = new DashboardController(service);

const router = Router();

router.use(requireAuth);

router.get("/:projectId/stats", controller.getStats);
router.get("/:projectId/captured", controller.getRecentCaptured);
router.get("/:projectId/replays", controller.getRecentReplays);

export default router;
