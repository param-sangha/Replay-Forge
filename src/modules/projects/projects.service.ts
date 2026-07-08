import { ProjectsRepository } from "./projects.repository";
import { CreateProjectInput } from "./projects.types";

export class ProjectsService {
  constructor(private repository: ProjectsRepository) {}

  create(userId: string, input: CreateProjectInput) {
    return this.repository.create(userId, input);
  }

  list(userId: string) {
    return this.repository.findAllByUser(userId);
  }

  async getById(userId: string, projectId: string) {
    const project = await this.repository.findByIdAndUser(projectId, userId);
    if (!project) {
      throw new Error("PROJECT_NOT_FOUND");
    }
    return project;
  }
}
