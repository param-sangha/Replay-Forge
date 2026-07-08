import { DiffReport } from "./comparison.types";

function flatten(
  obj: unknown,
  prefix = "",
  result: Record<string, unknown> = {},
): Record<string, unknown> {
  if (obj === null || typeof obj !== "object") {
    result[prefix || "root"] = obj;
    return result;
  }

  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      flatten(item, prefix ? `${prefix}[${index}]` : `[${index}]`, result);
    });
    return result;
  }

  for (const key of Object.keys(obj as Record<string, unknown>)) {
    const value = (obj as Record<string, unknown>)[key];
    const path = prefix ? `${prefix}.${key}` : key;
    flatten(value, path, result);
  }

  return result;
}

export function compareResponses(
  original: {
    statusCode: number;
    responseTimeMs: number;
    responseBody: unknown;
  },
  replayed: {
    statusCode: number;
    responseTimeMs: number;
    responseBody: unknown;
  },
): DiffReport {
  const originalFlat = flatten(original.responseBody);
  const replayedFlat = flatten(replayed.responseBody);

  const missingFields: string[] = [];
  const changedFields: {
    field: string;
    original: unknown;
    replayed: unknown;
  }[] = [];

  for (const key of Object.keys(originalFlat)) {
    if (!(key in replayedFlat)) {
      missingFields.push(key);
    } else if (
      JSON.stringify(originalFlat[key]) !== JSON.stringify(replayedFlat[key])
    ) {
      changedFields.push({
        field: key,
        original: originalFlat[key],
        replayed: replayedFlat[key],
      });
    }
  }

  const newFields = Object.keys(replayedFlat).filter(
    (key) => !(key in originalFlat),
  );

  return {
    statusCodeMatch: original.statusCode === replayed.statusCode,
    original: {
      statusCode: original.statusCode,
      responseTimeMs: original.responseTimeMs,
    },
    replayed: {
      statusCode: replayed.statusCode,
      responseTimeMs: replayed.responseTimeMs,
    },
    latencyDeltaMs: replayed.responseTimeMs - original.responseTimeMs,
    bodyDiff: { missingFields, newFields, changedFields },
  };
}
