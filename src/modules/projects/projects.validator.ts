import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().min(1, "Project name is required"),
  targetUrl: z.string().url("targetUrl must be a valid URL"),
  headers: z.record(z.string()).optional(),
});
