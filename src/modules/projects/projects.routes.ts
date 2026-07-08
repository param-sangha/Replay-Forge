import { Router } from "express";
import { ProjectsController } from "./projects.controller";
import { ProjectsService } from "./projects.service";
import { ProjectsRepository } from "./projects.repository";
import { requireAuth } from "../../middlewares/auth.middleware";

const repository = new ProjectsRepository();
const service = new ProjectsService(repository);
const controller = new ProjectsController(service);

const router = Router();

router.use(requireAuth);

router.post("/", controller.create);
router.get("/", controller.list);
router.get("/:id", controller.getById);

export default router;
