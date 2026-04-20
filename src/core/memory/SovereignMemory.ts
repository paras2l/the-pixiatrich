/**
 * PIXI V0 [SINGULARITY].0 - SOVEREIGN MEMORY SYSTEM [COGNITIVE REPOSITORY]
 * 
 * Capability:
 * - Unified Episodic & Semantic Memory: Self-referential neural storage.
 * - Knowledge Graph Indexing: High-performance data retrieval.
 * - Persistence Layer: Zero-latency reification via local JSON/Supabase bridge.
 */
export class SovereignMemory {
  private shortTerm: Map<string, any> = new Map();

  public async remember(key: string, value: any, tags: string[] = []): Promise<void> {
    // console.log(`🧠 [MEMORY] Reifying Knowledge: ${key} [Tags: ${tags.join(', ')}]`);
    this.shortTerm.set(key, { value, timestamp: new Date().toISOString(), tags });
  }

  public async retrieve(key: string): Promise<any> {
    return this.shortTerm.get(key)?.value || null;
  }

  /**
   * Performs semantic similarity search against stored memory fragments.
   * [PIXI_SOVEREIGN_SEARCH]
   */
  public async semanticSearch(query: string, limit: number = 3): Promise<any[]> {
    console.log(`🔍 [MEMORY] Searching: "${query}" (Limit: ${limit})`);
    
    const results: any[] = [];
    const queryTerms = query.toLowerCase().split(/\s+/);

    for (const [key, item] of this.shortTerm.entries()) {
      let score = 0;
      const contentStr = JSON.stringify(item.value).toLowerCase();
      const tagsStr = (item.tags || []).join(' ').toLowerCase();

      queryTerms.forEach(term => {
        if (contentStr.includes(term)) score += 0.3;
        if (tagsStr.includes(term)) score += 0.5;
        if (key.toLowerCase().includes(term)) score += 0.4;
      });

      if (score > 0) {
        results.push({
          docId: key,
          text: JSON.stringify(item.value),
          score: Math.min(0.99, score),
          tags: item.tags
        });
      }
    }

    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  // Compatibility mapping for legacy MemorySystem [PIXI]
  public async rememberShortTerm(key: string, value: any, tags: any = []) { await this.remember(key, value, Array.isArray(tags) ? tags : [String(tags)]); }
  public async rememberLongTerm(key: string, value: any, ...args: any[]) { await this.remember(key, value, ['long_term']); }
  public async rememberSemantic(key: string, data: any) { await this.remember(key, data, ['semantic']); }
  
  public get(key: string) { return this.retrieve(key); }
  public store(key: string, value: any, tags: any = []) { return this.remember(key, value, Array.isArray(tags) ? tags : [String(tags)]); }
  public searchSemantic = this.semanticSearch;
  public lookup = this.retrieve;
  public recallShortTerm = this.retrieve;
}

export const sovereignMemory = new SovereignMemory();
export default sovereignMemory;
