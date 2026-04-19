import { DatabaseSync } from "node:sqlite";

let dbInstance = null;

export function initializeDatabaseConnection(dbPath) {
  dbInstance = new DatabaseSync(dbPath);
  dbInstance.exec("PRAGMA foreign_keys = ON;");
  return dbInstance;
}

export function getDb() {
  if (!dbInstance) {
    throw new Error("Database connection has not been initialized");
  }

  return dbInstance;
}
