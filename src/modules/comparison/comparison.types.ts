export interface DiffReport {
  statusCodeMatch: boolean;
  original: { statusCode: number; responseTimeMs: number };
  replayed: { statusCode: number; responseTimeMs: number };
  latencyDeltaMs: number;
  bodyDiff: {
    missingFields: string[];
    newFields: string[];
    changedFields: { field: string; original: unknown; replayed: unknown }[];
  };
}
