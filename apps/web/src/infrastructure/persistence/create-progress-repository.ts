import type { ProgressRepository } from "@/domain/progress/progress";
import { MemoryProgressRepository } from "./memory-progress-repository";

const serverless = process.env.VERCEL === "1" || process.env.PROGRESS_BACKEND === "memory";

let repository: ProgressRepository | undefined;

export function createProgressRepository(): ProgressRepository {
  if (repository) return repository;
  if (serverless) {
    repository = new MemoryProgressRepository();
    return repository;
  }
  const { SqliteProgressRepository } = require("./sqlite-progress-repository") as typeof import("./sqlite-progress-repository");
  repository = new SqliteProgressRepository();
  return repository;
}
