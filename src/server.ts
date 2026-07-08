import app from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";
import "./modules/replay/replay.worker";

app.listen(env.port, () => {
  logger.info(`ReplayForge server running on port ${env.port}`);
  logger.info("Replay worker started");
});
