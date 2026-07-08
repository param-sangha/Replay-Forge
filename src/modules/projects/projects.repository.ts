import { prisma } from "../../config/db";
import { CreateProjectInput } from "./projects.types";

export class ProjectsRepository {
  create(userId: string, input: CreateProjectInput) {
    return prisma.project.create({
      data: {
        name: input.name,
        targetUrl: input.targetUrl,
        headers: input.headers ?? undefined,
        userId,
      },
    });
  }

  findAllByUser(userId: string) {
    return prisma.project.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  findByIdAndUser(id: string, userId: string) {
    return prisma.project.findFirst({
      where: { id, userId },
    });
  }
}
