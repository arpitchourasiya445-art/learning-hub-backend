import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv, resolveDatabasePath } from "./env.js";

const __filename = fileURLToPath(import.meta.url);
const srcDir = path.dirname(__filename);
const backendDir = path.resolve(srcDir, "..", "..");

loadEnv(path.join(backendDir, ".env"));

export const appConfig = {
  port: Number(process.env.PORT || 3001),
  backendDir,
  dataDir: path.join(backendDir, "data"),
  dbPath: resolveDatabasePath(backendDir),
  auth: {
    secretKey: process.env.SECRET_KEY || "learninghub-node-secret",
    accessTokenExpireMinutes: Number(process.env.ACCESS_TOKEN_EXPIRE_MINUTES || 30),
  },
};
