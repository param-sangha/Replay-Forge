import express from "express";
import helmet from "helmet";
import cors from "cors";
import pinoHttp from "pino-http";
import { logger } from "./utils/logger";
import { errorHandler } from "./middlewares/error-handler";
import authRoutes from "./modules/auth/auth.routes";
import projectRoutes from "./modules/projects/projects.routes";
import captureRoutes from "./modules/capture/capture.routes";
import replayRoutes from "./modules/replay/replay.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger }));

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/auth", authRoutes);
app.use("/projects", projectRoutes);
app.use("/capture", captureRoutes);
app.use("/replay", replayRoutes);
app.use("/dashboard", dashboardRoutes);

app.use(errorHandler);

export default app;
