import { supabaseClient } from '../lib/database/supabase_client.ts';
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Supabase Adapter (Cloud Sync Engine)
 * 
 * Capability:
 * - Distributed Sync: Synchronizes intelligence parameters across the device swarm.
 * - Hardware Independence: Real-time pull/push of the API Ledger.
 */
export class PixiSupabaseAdapter {
  private userTag = 'paras';

  /**
   * Pushes data to the global vault.
   */
  public async upsert(key: string, value: any): Promise<void> {
    const client = supabaseClient.getClient();
    if (!client) return;

    console.log(`💾 [STORAGE:SUPABASE] Syncing vault to cloud: ${key}`);

    try {
      const { error } = await client
        .from('storage') // Assuming a generic key-value storage table exists
        .upsert({ 
          user_tag: this.userTag, 
          key_id: key, 
          data: value,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_tag,key_id' });

      if (error) throw error;
      console.log(`💾 [STORAGE:SUPABASE] Cloud Sync SUCCESS for ${key}`);
    } catch (err) {
      console.error(`💾 [STORAGE:SUPABASE] Cloud Sync FAIL:`, err.message);
    }
  }

  /**
   * Fetches data from the global vault.
   */
  public async fetch(key: string): Promise<any> {
    const client = supabaseClient.getClient();
    if (!client) return null;

    console.log(`💾 [STORAGE:SUPABASE] Pulling vault from cloud: ${key}`);

    try {
      const { data, error } = await client
        .from('storage')
        .select('data')
        .eq('user_tag', this.userTag)
        .eq('key_id', key)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // Ignore Not Found
      return data?.data || null;
    } catch (err) {
      console.error(`💾 [STORAGE:SUPABASE] Cloud Fetch FAIL:`, err.message);
      return null;
    }
  }

  public isOnline(): boolean {
    return !!supabaseClient.getClient();
  }

  /**
   * Executes a raw SQL-style command. 
   * Note: In a secure v5 environment, this typically maps to a protected RPC call 
   * or a specialized relay table operation.
   */
  public async queryRaw(sql: string): Promise<any> {
    const client = supabaseClient.getClient();
    if (!client) return null;

    console.log(`💾 [STORAGE:SUPABASE] Executing RAW query relay...`);
    
    // For the specific 'neural_task_relay' use case in ApiController:
    if (sql.toLowerCase().includes('insert into public.neural_task_relay')) {
      // Extract data if possible, or just use the raw rpc if configured
      // For now, we allow the client to handle the complexity or relay to a secure function
       try {
         const { data, error } = await client.rpc('execute_neural_relay', { query_text: sql });
         if (error) throw error;
         return data;
       } catch (err) {
         console.warn(`💾 [STORAGE:SUPABASE] RPC Relay failed, system maintaining autonomy.`);
         return null;
       }
    }

    return null;
  }
}

export const supabaseAdapter = new PixiSupabaseAdapter();
export default supabaseAdapter;

