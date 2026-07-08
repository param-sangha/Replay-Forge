import { compareResponses } from "./comparison.service";

const original = {
  statusCode: 200,
  responseTimeMs: 120,
  responseBody: { id: 1, name: "John", tags: ["a", "b"] },
};

const replayed = {
  statusCode: 200,
  responseTimeMs: 340,
  responseBody: { id: 1, name: "Johnny", tags: ["a", "b"], newField: true },
};

const report = compareResponses(original, replayed);
console.log(JSON.stringify(report, null, 2));
