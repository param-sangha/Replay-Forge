import { Router } from "express";
import { ReplayController } from "./replay.controller";
import { ReplayService } from "./replay.service";
import { ReplayRepository } from "./replay.repository";
import { requireAuth } from "../../middlewares/auth.middleware";

const repository = new ReplayRepository();
const service = new ReplayService(repository);
const controller = new ReplayController(service);

const router = Router();

router.use(requireAuth);

router.post("/:requestId", controller.enqueue);
router.get("/:requestId/results", controller.getResults);

export default router;
