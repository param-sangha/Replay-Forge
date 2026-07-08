export interface CreateProjectInput {
  name: string;
  targetUrl: string;
  headers?: Record<string, string>;
}
