import { prisma } from "../../config/db";

interface SaveCaptureInput {
  projectId: string;
  method: string;
  path: string;
  headers: Record<string, unknown>;
  body: unknown;
  statusCode: number;
  responseBody: unknown;
  responseTimeMs: number;
}

export class CaptureRepository {
  save(input: SaveCaptureInput) {
    return prisma.capturedRequest.create({
      data: {
        projectId: input.projectId,
        method: input.method,
        path: input.path,
        headers: input.headers as any,
        body: input.body as any,
        statusCode: input.statusCode,
        responseBody: input.responseBody as any,
        responseTimeMs: input.responseTimeMs,
      },
    });
  }

  findAllByProject(projectId: string) {
    return prisma.capturedRequest.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });
  }

  findById(id: string) {
    return prisma.capturedRequest.findUnique({ where: { id } });
  }
}
