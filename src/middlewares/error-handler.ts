import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { logger } from "../utils/logger";

const errorStatusMap: Record<string, number> = {
  EMAIL_ALREADY_EXISTS: 409,
  INVALID_CREDENTIALS: 401,
  INVALID_REFRESH_TOKEN: 401,
  PROJECT_NOT_FOUND: 404,
};

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (err instanceof ZodError) {
    return res
      .status(400)
      .json({ error: "Validation failed", details: err.errors });
  }

  const status = errorStatusMap[err.message] || 500;
  if (status === 500) {
    logger.error({ err }, "Unhandled error");
  }

  res.status(status).json({ error: err.message || "Internal server error" });
}
