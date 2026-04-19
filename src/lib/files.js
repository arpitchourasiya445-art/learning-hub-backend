import { readFileSync } from "node:fs";
import path from "node:path";

export function readJsonFile(baseDir, relativePath) {
  const fullPath = path.join(baseDir, relativePath);
  return JSON.parse(readFileSync(fullPath, "utf8"));
}
