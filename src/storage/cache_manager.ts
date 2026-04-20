// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Cache Manager (Storage Tier)
 * 
 * Capability:
 * - Hybrid Quick-Recall: Manages ultra-fast local memory for mission-hot data.
 * - Eviction Logic: Automatically clears old cache entries to maintain zero-latency retrieval.
 */
export class PixiCacheManager {
  private cache: Map<string, { data: any, t: number }> = new Map();
  private maxItems: number = 500;

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    eventBus.on('storage:cache:put', (data) => {
      this.set(data.key, data.value);
    });
  }

  public set(key: string, value: any): void {
    if (this.cache.size >= this.maxItems) {
      this.evictOldest();
    }
    this.cache.set(key, { data: value, t: Date.now() });
    console.log(`💾 [STORAGE:CACHE] Cached: ${key}`);
  }

  public get(key: string): any {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    // Refresh timestamp on access (LRU simulation)
    entry.t = Date.now();
    return entry.data;
  }

  private evictOldest(): void {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [key, val] of this.cache.entries()) {
      if (val.t < oldestTime) {
        oldestTime = val.t;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
      console.log(`💾 [STORAGE:CACHE] Evicted: ${oldestKey}`);
    }
  }
}

export const cacheManager = new PixiCacheManager();
export default cacheManager;

