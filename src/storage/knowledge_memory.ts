// @ts-nocheck
/**
 * PIXI — Knowledge Memory Store (Step 9: Storage Layer)
 * 
 * Sources: huggingface/datasets + LogicBible_Learning.ts schema
 * 
 * Three-tier storage:
 *   HOT  → In-memory Map (< 1ms, current session)
 *   WARM → Supabase pgvector (semantic search, cross-session)
 *   COLD → Cloudflare R2 (archive, raw repo data, large files)
 * 
 * All writes go HOT first, flush to WARM async, archive to COLD on eviction.
 */

import { eventBus } from '../core/event_bus';
import { apiKeyManager } from '../core/api_key_manager';
import { inferenceRouter } from '../models/inference_router';

// ─────────────────────────────────────────────────────────────────────────────
// KNOWLEDGE CHUNK — The atom of PIXI's memory
// Source: huggingface/datasets schema + LogicBible_Learning.ts
// ─────────────────────────────────────────────────────────────────────────────

export interface KnowledgeChunk {
  id: string;                    // UUID
  content: string;               // The actual knowledge text
  summary?: string;              // 1-sentence summary (for quick lookup)
  source: string;                // Where it came from (repo name, URL, conversation)
  domain: 'trading' | 'tech' | 'agent' | 'personal' | 'market' | 'research' | 'general';
  tags: string[];                // e.g. ['RSI', 'crypto', 'risk-management']
  embedding?: number[];          // pgvector embedding (1536-dim for OpenAI, 768 for others)
  importance: number;            // 0-1 score, higher = keep longer
  accessCount: number;           // How many times retrieved
  createdAt: number;             // Unix timestamp
  lastAccessedAt: number;        // For LRU eviction
  tier: 'hot' | 'warm' | 'cold';
  conversationId?: string;       // Links to conversation context
  metadata?: Record<string, any>; // Optional metadata for agent swarm and advanced use cases
}

// ─────────────────────────────────────────────────────────────────────────────
// MINIMAL NEW SQL — Only tables NOT already in your Supabase.
// Tables already in SUPABASE_PHASE3_SCHEMA.sql and SUPABASE_PHASE9_SCHEMA.sql
// are used as-is. No duplicate tables.
//
// Existing tables we USE (no changes needed):
//   public.curiosity_runs   → knowledge storage (topic, insight, source_url)
//   public.notifications    → proactive alerts already stored there
//   public.gpu_job_queue    → media job tracking
//   public.Pixi_settings    → user preferences
// ─────────────────────────────────────────────────────────────────────────────

export const SUPABASE_SETUP_SQL = `
-- ================================================================
-- PIXI KNOWLEDGE LAYER — MINIMAL NEW TABLES ONLY
-- Run in Supabase SQL editor.
-- Everything else already exists in PHASE3 + PHASE9 schemas.
-- ================================================================

-- 1. Conversation memory (chat history across sessions)
create table if not exists public.conversation_memory (
  id            uuid primary key default gen_random_uuid(),
  session_id    text not null,
  user_tag      text not null default 'paras',
  role          text not null,   -- 'user' | 'assistant' | 'system'
  content       text not null,
  emotion       text,
  intent        text,
  created_at    timestamptz not null default now()
);

create index if not exists idx_conversation_memory_session
  on public.conversation_memory (session_id, created_at desc);

create index if not exists idx_conversation_memory_user
  on public.conversation_memory (user_tag, created_at desc);

-- 2. Market snapshots (trading signals history)
create table if not exists public.market_snapshots (
  id          uuid primary key default gen_random_uuid(),
  symbol      text not null,
  timeframe   text not null default '3m',
  price       float,
  rsi         float,
  macd_line   float,
  signal_line float,
  volume      float,
  sentiment   float,            -- -1 (bearish) to 1 (bullish)
  regime      text,             -- 'BULL' | 'BEAR' | 'SIDEWAYS'
  signal      text,             -- 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL'
  snapshot_at timestamptz not null default now()
);

create index if not exists idx_market_snapshots_symbol
  on public.market_snapshots (symbol, snapshot_at desc);

-- NOTE: Knowledge chunks use existing public.curiosity_runs table:
--   topic     → domain/tag
--   insight   → content
--   source_url→ source
--   user_tag  → 'PIXI'
--   delivered → false (not delivered to user, stored for retrieval)
`;


// ─────────────────────────────────────────────────────────────────────────────
// KNOWLEDGE MEMORY STORE — The actual implementation
// ─────────────────────────────────────────────────────────────────────────────

export class KnowledgeMemoryStore {
  // HOT tier — in-memory, current session
  private hotMemory: Map<string, KnowledgeChunk> = new Map();
  private conversationBuffer: { role: string; content: string; ts: number }[] = [];
  private maxHotEntries = 500;  // After 500, evict LRU to warm

  // WARM tier — Supabase client (lazy init)
  private supabaseClient: any = null;
  private supabaseUrl: string = 'https://clcyjlonejqtluadlwgm.supabase.co';
  private supabaseKey: string = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsY3lqbG9uZWpxdGx1YWRsd2dtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwOTE3NDUsImV4cCI6MjA4OTY2Nzc0NX0.47Bw4WxJpoGAO2slS9DxrYivHa63Ar9sBuh-WHtsrY0';

  constructor() {
    this.setupListeners();
    this.initSupabase();
    this.initScavenger();
    console.log('🧠 [MEMORY] KnowledgeMemoryStore online — 3-tier storage active');
  }

  private initScavenger(): void {
    // Start the scavenger loop (checks every 6 hours)
    setInterval(() => {
        const workspace = GlobalWorkspace?.getInstance?.();
        if (workspace?.state?.attentionFocus === 'IDLE') {
            memoryScavenger.scavenge();
        }
    }, 6 * 60 * 60 * 1000); 
  }

  private async initSupabase(): Promise<void> {
    if (!this.supabaseUrl || !this.supabaseKey) {
      console.log('⚡ [MEMORY] No Supabase config — running HOT-only mode (session memory)');
      return;
    }
    try {
      // Dynamic import — only load if configured
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
      this.supabaseClient = createClient(this.supabaseUrl, this.supabaseKey);
      console.log('✅ [MEMORY] Supabase connected — long-term memory active');
    } catch (e: any) {
      console.warn('⚠️ [MEMORY] Supabase init failed:', e.message, '— HOT-only mode');
    }
  }

  private setupListeners(): void {
    // Listen for new knowledge to store
    eventBus.on('brain:knowledge:store', (chunk: Partial<KnowledgeChunk>) => {
      this.store(chunk);
    });

    // Listen for memory queries
    eventBus.on('brain:memory:query', async (data: { query: string; domain?: string; k?: number }) => {
      const results = await this.search(data.query, data.domain as any, data.k || 5);
      eventBus.emit('brain:memory:results', results);
    });

    // Record conversation turns
    eventBus.on('brain:conversation:turn', (turn: { role: string; content: string }) => {
      this.addToConversationBuffer(turn.role, turn.content);
    });

    // Handle incoming dynamic keys from UI
    eventBus.on('system:keys_updated', () => {
      if (!this.supabaseClient && this.supabaseUrl && this.supabaseKey) {
        this.initSupabase();
      }
    });
  }

  // ─── STORE — Save a new knowledge chunk ─────────────────────────────────────
  // Accept extra properties (like metadata) for agent use cases
  public async store(partial: Partial<KnowledgeChunk> & { [key: string]: any }): Promise<KnowledgeChunk> {
    const chunk: KnowledgeChunk = {
      id: crypto.randomUUID ? crypto.randomUUID() : `chunk_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      content: partial.content || '',
      summary: partial.summary,
      source: partial.source || 'PIXI',
      domain: partial.domain || 'general',
      tags: partial.tags || [],
      importance: partial.importance ?? 0.5,
      accessCount: 0,
      createdAt: Date.now(),
      lastAccessedAt: Date.now(),
      tier: 'hot',
      conversationId: partial.conversationId,
      metadata: partial.metadata || {}
    };

    // HOT storage (always)
    this.hotMemory.set(chunk.id, chunk);

    // Evict LRU if over limit
    if (this.hotMemory.size > this.maxHotEntries) {
      this.evictLRU();
    }

    // WARM storage async (non-blocking)
    if (this.supabaseClient) {
      this.flushToSupabase(chunk).catch(e => console.warn('[MEMORY] Supabase flush failed:', e.message));
    }

    console.log(`🧠 [MEMORY] Stored: "${chunk.content.slice(0, 60)}..." [${chunk.domain}]`);
    return chunk;
  }

  // ─── SEARCH — Find relevant knowledge ───────────────────────────────────────
  public async search(
    query: string,
    domain?: KnowledgeChunk['domain'],
    k: number = 5,
  ): Promise<KnowledgeChunk[]> {
    const queryLower = query.toLowerCase();

    // 1. HOT tier — keyword match (fast)
    const hotResults = Array.from(this.hotMemory.values())
      .filter(c => {
        if (domain && c.domain !== domain) return false;
        return (
          c.content.toLowerCase().includes(queryLower) ||
          c.tags.some(t => queryLower.includes(t.toLowerCase())) ||
          (c.summary?.toLowerCase().includes(queryLower))
        );
      })
      .sort((a, b) => {
        // score = (relevance * 0.5) + (importance * 0.3) + (recency * 0.2)
        // Recency uses exponential decay: recent memory → ~1.0, 24h old → ~0.5
        const hoursOld = (h: KnowledgeChunk) => (Date.now() - h.createdAt) / (1000 * 3600);
        const recencyScore = (h: KnowledgeChunk) => 1 / (1 + hoursOld(h));
        const relevanceScore = (h: KnowledgeChunk) => h.accessCount > 0 ? Math.min(1, h.accessCount / 10) : 0.5;
        const scoreOf = (h: KnowledgeChunk) =>
            (relevanceScore(h) * 0.5) + (h.importance * 0.3) + (recencyScore(h) * 0.2);
        return scoreOf(b) - scoreOf(a);
      })
      .slice(0, k);

    // Update access counts
    hotResults.forEach(c => {
      c.accessCount++;
      c.lastAccessedAt = Date.now();
    });

    if (hotResults.length >= k) return hotResults;

    // 2. WARM tier — Supabase full-text search (if connected)
    if (this.supabaseClient) {
      try {
        const warmResults = await this.searchSupabase(query, domain, k - hotResults.length);
        // Merge, deduplicate
        const hotIds = new Set(hotResults.map(r => r.id));
        const merged = [...hotResults, ...warmResults.filter(r => !hotIds.has(r.id))];
        return merged.slice(0, k);
      } catch (e: any) {
        console.warn('[MEMORY] Supabase search failed:', e.message);
      }
    }

    return hotResults;
  }

  /**
   * Fetches a dynamic system setting from Supabase (e.g., system prompts).
   */
  public async fetchSetting(key: string, defaultValue?: string): Promise<string | null> {
    if (!this.supabaseClient) return defaultValue || null;

    try {
      const { data, error } = await this.supabaseClient
        .from('Pixi_settings')
        .select('value')
        .eq('key', key)
        .single();

      if (error || !data) return defaultValue || null;
      return data.value;
    } catch (e) {
      return defaultValue || null;
    }
  }

  /**
   * Saves a dynamic system setting to Supabase.
   */
  public async saveSetting(key: string, value: string): Promise<void> {
    if (!this.supabaseClient) return;

    await this.supabaseClient
      .from('Pixi_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() });
  }

  // ─── CONVERSATION BUFFER ────────────────────────────────────────────────────
  public addToConversationBuffer(role: string, content: string): void {
    this.conversationBuffer.push({ role, content, ts: Date.now() });
    // Keep last 50 turns in buffer
    if (this.conversationBuffer.length > 50) {
      this.conversationBuffer = this.conversationBuffer.slice(-50);
    }
  }

  public getConversationContext(lastN: number = 10): { role: string; content: string }[] {
    return this.conversationBuffer.slice(-lastN).map(({ role, content }) => ({ role, content }));
  }

  // Past messages — does PIXI remember this? Check before web search
  public hasMemoryFor(query: string): { found: boolean; chunk?: KnowledgeChunk } {
    const q = query.toLowerCase();
    for (const chunk of this.hotMemory.values()) {
      if (chunk.content.toLowerCase().includes(q) || chunk.tags.some(t => q.includes(t.toLowerCase()))) {
        chunk.accessCount++;
        chunk.lastAccessedAt = Date.now();
        return { found: true, chunk };
      }
    }
    return { found: false };
  }

  // ─── SUPABASE HELPERS (use existing curiosity_runs table for knowledge) ───────
  // curiosity_runs schema: id, user_tag, topic, insight, source_url, delivered, created_at
  //   → we map: domain→topic, content→insight, source→source_url, user_tag='PIXI'
  private async flushToSupabase(chunk: KnowledgeChunk): Promise<void> {
    if (!this.supabaseClient) return;
    const { error } = await this.supabaseClient
      .from('curiosity_runs')
      .upsert({
        id: chunk.id,
        domain: chunk.domain,
        tags: chunk.tags,
        importance: chunk.importance,
        created_at: new Date(chunk.createdAt).toISOString(),
        last_accessed_at: new Date(chunk.lastAccessedAt).toISOString(),
        conversation_id: chunk.conversationId,
      });
    if (error) throw new Error(error.message);
  }

  private async searchSupabase(query: string, domain?: string, limit: number = 5): Promise<KnowledgeChunk[]> {
    const { data, error } = await this.supabaseClient
      .from('knowledge_chunks')
      .select('*')
      .textSearch('content', query.split(' ').join(' | '))
      .eq(domain ? 'domain' : 'id', domain || '')  // filter by domain if given
      .order('importance', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return (data || []).map((row: any) => ({
      ...row,
      createdAt: new Date(row.created_at).getTime(),
      lastAccessedAt: new Date(row.last_accessed_at).getTime(),
      accessCount: row.access_count,
      conversationId: row.conversation_id,
      tier: 'warm' as const,
    }));
  }

  // ─── EVICTION (LRU) ─────────────────────────────────────────────────────────
  private evictLRU(): void {
    const sorted = Array.from(this.hotMemory.entries())
      .sort(([, a], [, b]) => a.lastAccessedAt - b.lastAccessedAt);
    
    const toEvict = sorted.slice(0, 50);  // Evict oldest 50
    toEvict.forEach(([id]) => this.hotMemory.delete(id));
    console.log(`♻️ [MEMORY] Evicted ${toEvict.length} LRU chunks from HOT tier`);
  }

  // ─── CLOUDFLARE R2 COLD STORAGE ──────────────────────────────────────────────
  public async archiveToR2(key: string, data: any): Promise<void> {
    const r2Endpoint = apiKeyManager.getKey('R2_ENDPOINT');
    const r2Token = apiKeyManager.getKey('R2_TOKEN');
    const r2Bucket = apiKeyManager.getKey('R2_BUCKET') || 'PIXI-cold-storage';

    if (!r2Endpoint || !r2Token) {
      console.log('❄️ [R2] No R2 config — cold storage skipped');
      return;
    }

    try {
      const response = await fetch(`${r2Endpoint}/${r2Bucket}/${key}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${r2Token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (response.ok) console.log(`❄️ [R2] Archived: ${key}`);
    } catch (e: any) {
      console.warn('[R2] Archive failed:', e.message);
    }
  }

  // ─── STATUS ─────────────────────────────────────────────────────────────────
  public getStatus() {
    return {
      hotEntries: this.hotMemory.size,
      conversationTurns: this.conversationBuffer.length,
      supabaseConnected: !!this.supabaseClient,
      r2Configured: !!(apiKeyManager.getKey('R2_ENDPOINT') && apiKeyManager.getKey('R2_TOKEN')),
      domains: [...new Set(Array.from(this.hotMemory.values()).map(c => c.domain))],
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MEMORY SCAVENGER — Intelligence maintenance loop [STEP 17]
// ─────────────────────────────────────────────────────────────────────────────

export class MemoryScavenger {
    private store = knowledgeMemory;

    /**
     * Perform global memory maintenance
     */
    public async scavenge() {
        console.log('🧹 [SCAVENGER] Initiating memory maintenance cycle...');
        
        try {
            await this.purgeExpiredMemories();
            await this.applyImportanceDecay();
            await this.compressSemanticDups();
            await this.migrateToColdStorage();
            console.log('✅ [SCAVENGER] Maintenance cycle complete.');
        } catch (e: any) {
            console.warn('[SCAVENGER] Cycle interrupted:', e.message);
        }
    }

    private async purgeExpiredMemories() {
        const now = Date.now();
        let purged = 0;

        for (const chunk of this.store['hotMemory'].values()) {
            if (chunk.metadata?.expires_at && now > chunk.metadata.expires_at) {
                this.store['hotMemory'].delete(chunk.id);
                purged++;
                
                // Also purge from Supabase if connected
                if (this.store['supabaseClient']) {
                    this.store['supabaseClient']
                        .from('curiosity_runs')
                        .delete()
                        .eq('id', chunk.id)
                        .then(({ error }) => {
                            if (error) console.warn('[SCAVENGER:SUPABASE] Purge failed:', error.message);
                        });
                }
            }
        }
        if (purged > 0) console.log(`🧹 [SCAVENGER] Self-Realization: Purged ${purged} expired transient memories.`);
    }

    private async applyImportanceDecay() {
        const now = Date.now();
        const thirtyDays = 30 * 24 * 60 * 60 * 1000;
        
        let decaying = 0;
        for (const chunk of this.store['hotMemory'].values()) {
            const age = now - chunk.lastAccessedAt;
            if (age > thirtyDays) {
                // Exponential decay: reduce importance by 10% for every 30 days of inactivity
                chunk.importance *= 0.9;
                decaying++;
            }
        }
        if (decaying > 0) console.log(`📉 [SCAVENGER] Decayed importance for ${decaying} stale chunks.`);
    }

    private async compressSemanticDups() {
        const chunks = Array.from(this.store['hotMemory'].values());
        const domainGroups = new Map<string, KnowledgeChunk[]>();
        
        // Group by domain
        chunks.forEach(c => {
            const group = domainGroups.get(c.domain) || [];
            group.push(c);
            domainGroups.set(c.domain, group);
        });

        for (const [domain, group] of domainGroups.entries()) {
            if (group.length > 20) {
                console.log(`🗜️ [SCAVENGER] Compressing "${domain}" domain (${group.length} chunks)...`);
                
                // Identify low-importance candidates for compression
                const candidates = group.sort((a,b) => a.importance - b.importance).slice(0, 10);
                
                const summary = await this.summarizeMemoryGroup(candidates);
                
                // Store the new Meta-Chunk
                await this.store.store({
                    content: `[META-KNOWLEDGE: ${domain}] ${summary}`,
                    domain: domain as any,
                    importance: 0.8, // High importance for summaries
                    tags: ['summary', 'scavenger-compressed'],
                    source: 'memory-scavenger'
                });

                // Remove compressed primitives
                candidates.forEach(c => this.store['hotMemory'].delete(c.id));
            }
        }
    }

    private async summarizeMemoryGroup(chunks: KnowledgeChunk[]): Promise<string> {
        const text = chunks.map(c => `- ${c.content}`).join('\n');
        
        const resp = await inferenceRouter.route({
            prompt: `Compress these redundant memories into a single high-density semantic summary. 
            Retain all specific facts, prices, or technical details. Discard linguistic fluff.
            
            Memories:
            ${text}
            
            Summary (Markdown):`,
            priority: 'quality'
        });

        return resp.content;
    }

    private async migrateToColdStorage() {
        const chunks = Array.from(this.store['hotMemory'].values());
        const toCold = chunks.filter(c => c.importance < 0.2);
        
        for (const chunk of toCold) {
            await this.store.archiveToR2(`cold/${chunk.id}.json`, chunk);
            this.store['hotMemory'].delete(chunk.id);
        }
        
        if (toCold.length > 0) console.log(`❄️ [SCAVENGER] Migrated ${toCold.length} chunks to COLD storage.`);
    }
}

export const knowledgeMemory = new KnowledgeMemoryStore();
export const memoryScavenger = new MemoryScavenger();
export default knowledgeMemory;
// export { SUPABASE_SETUP_SQL };
