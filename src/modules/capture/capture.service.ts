import axios, { AxiosRequestConfig } from "axios";
import { ProjectsRepository } from "../projects/projects.repository";
import { CaptureRepository } from "./capture.repository";

export class CaptureService {
  constructor(
    private projectsRepository: ProjectsRepository,
    private captureRepository: CaptureRepository,
  ) {}

  async forwardAndCapture(
    userId: string,
    projectId: string,
    method: string,
    path: string,
    headers: Record<string, unknown>,
    body: unknown,
  ) {
    const project = await this.projectsRepository.findByIdAndUser(
      projectId,
      userId,
    );

    if (!project) {
      throw new Error("PROJECT_NOT_FOUND");
    }

    const targetUrl = `${project.targetUrl}${path}`;
    const startTime = Date.now();

    // Convert incoming headers into valid Axios headers
    const forwardHeaders: Record<string, string> = {};

    for (const [key, value] of Object.entries(headers)) {
      if (typeof value === "string") {
        forwardHeaders[key] = value;
      } else if (Array.isArray(value)) {
        forwardHeaders[key] = value.join(", ");
      } else if (typeof value === "number" || typeof value === "boolean") {
        forwardHeaders[key] = String(value);
      }
    }

    delete forwardHeaders.host;
    delete forwardHeaders.authorization;
    delete forwardHeaders["content-length"];

    let statusCode: number;
    let responseBody: unknown;
    let responseHeaders: Record<string, unknown> = {};

    try {
      const config: AxiosRequestConfig = {
        method: method as AxiosRequestConfig["method"],
        url: targetUrl,
        headers: forwardHeaders,
        data: body,
        validateStatus: () => true,
        timeout: 15000,
      };

      const response = await axios(config);

      statusCode = response.status;
      responseBody = response.data;
      responseHeaders = response.headers as Record<string, unknown>;
    } catch (err) {
      statusCode = 502;
      responseBody = {
        error: "Failed to reach target backend",
      };
    }

    const responseTimeMs = Date.now() - startTime;

    await this.captureRepository.save({
      projectId,
      method,
      path,
      headers,
      body,
      statusCode,
      responseBody,
      responseTimeMs,
    });

    return {
      statusCode,
      responseBody,
      responseHeaders,
      responseTimeMs,
    };
  }
}
