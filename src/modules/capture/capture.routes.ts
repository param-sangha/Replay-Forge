import { Router } from "express";
import { CaptureController } from "./capture.controller";
import { CaptureService } from "./capture.service";
import { CaptureRepository } from "./capture.repository";
import { ProjectsRepository } from "../projects/projects.repository";
import { requireAuth } from "../../middlewares/auth.middleware";

const captureRepository = new CaptureRepository();
const projectsRepository = new ProjectsRepository();
const service = new CaptureService(projectsRepository, captureRepository);
const controller = new CaptureController(service, captureRepository);

const router = Router();

router.use(requireAuth);

router.get("/:projectId/requests", controller.list);
router.all("/:projectId/*", controller.handle);

export default router;
