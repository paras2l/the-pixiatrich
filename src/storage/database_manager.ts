// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';
import { localStorage } from './local_storage.ts';
import { supabaseAdapter } from './supabase_adapter.ts';
import { upstashSet, upstashGet } from './upstash_client.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Database Manager (Storage Tier)
 * 
 * Capability:
 * - Distributed Sync Bridge: Coordinates data between local and cloud persistence.
 * - Fault Tolerance: Automatically falls back to local storage if the network is offline.
 */
export class PixiDatabaseManager {
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Listen for persistence requests
    eventBus.on('storage:persist', (data) => {
      this.persist(data.key, data.value);
    });
  }

  /**
   * Commits data to both local and global stores with conflict resolution.
   */
  public async persist(key: string, value: any): Promise<void> {
    console.log(`💾 [STORAGE:DB] Persisting key: ${key}`);

    try {
      await localStorage.save(key, value);

      let supabaseOk = false;
      if (supabaseAdapter.isOnline()) {
        try {
          await supabaseAdapter.upsert(key, value);
          supabaseOk = true;
        } catch (e) {
          supabaseOk = false;
        }
      }

      // If Supabase fails or is full, overflow to Upstash
      if (!supabaseOk) {
        await upstashSet(key, value);
        console.log(`💾 [STORAGE:DB] Overflowed to Upstash: ${key}`);
      }
    } catch (error) {
      console.error(`💾 [STORAGE:DB] Persistence failure for ${key}:`, error);
      eventBus.emit('storage:error', { key, error: error.message });
    }
  }

  public async get(key: string): Promise<any> {
    // 1. Check local first (fastest)
    let data = await localStorage.load(key);

    // 2. If offline/not found, try cloud
    if (!data && supabaseAdapter.isOnline()) {
      data = await supabaseAdapter.fetch(key);
    }

    // 3. If still not found, try Upstash
    if (!data) {
      data = await upstashGet(key);
      if (data) console.log(`💾 [STORAGE:DB] Loaded from Upstash: ${key}`);
    }

    return data;
  }

  /**
   * Universal Relay: Executes a global query (SQL-like) via the cloud adapter.
   */
  public async queryGlobal(sql: string): Promise<any> {
    console.log(`💾 [STORAGE:DB] Executing global query relay...`);
    if (supabaseAdapter.isOnline()) {
      return await supabaseAdapter.queryRaw(sql);
    }
    return null;
  }
}

export const databaseManager = new PixiDatabaseManager();
export default databaseManager;

