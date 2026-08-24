import type { ProgressSnapshot } from "@0xlab/contracts";
import { EMPTY_PROGRESS, type ProgressRepository } from "@/domain/progress/progress";

export class MemoryProgressRepository implements ProgressRepository {
  private readonly snapshots = new Map<string, ProgressSnapshot>();

  async get(userId: string): Promise<ProgressSnapshot> {
    return this.snapshots.get(userId) ?? EMPTY_PROGRESS;
  }

  async save(userId: string, snapshot: ProgressSnapshot): Promise<void> {
    this.snapshots.set(userId, snapshot);
  }
}
