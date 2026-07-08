export interface CaptureResult {
  statusCode: number;
  responseBody: unknown;
  responseHeaders: Record<string, string>;
  responseTimeMs: number;
}
