import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

export function loadEnv(envPath) {
  if (!existsSync(envPath)) return;

  const content = readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();

    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

export function resolveDatabasePath(baseDir) {
  const explicitPath = process.env.DB_PATH || process.env.SQLITE_PATH;
  if (explicitPath) {
    return path.resolve(baseDir, explicitPath);
  }

  const databaseUrl = process.env.DATABASE_URL || "";
  if (databaseUrl.startsWith("sqlite:///")) {
    return path.resolve(baseDir, databaseUrl.replace("sqlite:///", ""));
  }

  return path.join(baseDir, "learninghub.db");
}
