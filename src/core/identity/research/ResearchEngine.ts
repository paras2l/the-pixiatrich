import { MemorySystem } from '../../memory/MemorySystem';

export interface ResearchSource {
  title: string;
  url?: string;
  excerpt?: string;
}

export interface ResearchResult {
  topic: string;
  summary: string;
  sources: ResearchSource[];
  localKnowledge: boolean;
  confidence: number;
}

/**
 * [PIXI] Research Engine
 * 
 * Conducts autonomous information gathering by synthesizing local knowledge
 * with external findings.
 */
export class ResearchEngine {
  private memory: MemorySystem;

  constructor(memory: MemorySystem) {
    this.memory = memory;
  }

  /**
   * Researches a topic by searching local memory and then external sources.
   */
  public async researchTopic(topic: string, maxSources: number = 5): Promise<ResearchResult> {
    const normalizedTopic = topic.trim();
    
    // 1. Check local knowledge first
    const local = await this.memory.get(`research_${normalizedTopic.toLowerCase().replace(/\s+/g, '_')}`);
    if (local) {
      return {
        topic: normalizedTopic,
        summary: (local as any).summary || String(local).slice(0, 500),
        sources: (local as any).sources || [],
        localKnowledge: true,
        confidence: 0.9
      };
    }

    // 2. Fetch external sources (Simulated fetch logic)
    const sources = await this.fetchExternalSources(normalizedTopic, maxSources);
    
    // 3. Synthesize summary
    const summary = this.synthesizeSummary(normalizedTopic, sources);
    
    // 4. Store in memory
    const result: ResearchResult = {
      topic: normalizedTopic,
      summary,
      sources,
      localKnowledge: false,
      confidence: Math.min(1.0, Math.max(0.35, 0.6 + sources.length * 0.05))
    };

    await this.storeResearch(result);

    return result;
  }

  private async fetchExternalSources(topic: string, maxSources: number): Promise<ResearchSource[]> {
    try {
      // In a real browser/electron environment, we would use fetch()
      // For this migration, we provide the logic structure
      const response = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(topic)}&format=json&no_redirect=1&no_html=1&t=PIXI`);
      if (response.ok) {
        const data = await response.json();
        const related = data.RelatedTopics || [];
        return related.slice(0, maxSources).map((item: any) => ({
          title: (item.Text || topic).split(' - ')[0],
          url: item.FirstURL,
          excerpt: item.Text
        }));
      }
    } catch (error) {
      console.error(`[RESEARCH] External fetch failed: ${error}`);
    }

    return [{
      title: topic,
      excerpt: `No live web results available for ${topic} at this moment.`
    }];
  }

  private synthesizeSummary(topic: string, sources: ResearchSource[]): string {
    if (sources.length === 0 || sources[0].excerpt?.includes('No live web results')) {
      return `I couldn't find comprehensive external data on ${topic} right now. I'll continue to monitor this topic.`;
    }
    
    const snippets = sources.map(s => s.excerpt).filter(Boolean);
    const mainSnippet = snippets[0] || '';
    const otherTitles = sources.slice(1).map(s => s.title).join(', ');
    
    return `Research Brief for ${topic}: Based on my initial findings, ${mainSnippet.slice(0, 300)}... Additional perspectives found in: ${otherTitles}.`;
  }

  private async storeResearch(result: ResearchResult): Promise<void> {
    await this.memory.rememberLongTerm(
      `research_${result.topic.toLowerCase().replace(/\s+/g, '_')}`,
      result,
      ['research', 'fact'],            // Arg 3: Tags (string[])
      0.75,                            // Arg 4: Importance (number)
      'ResearchEngine.storeResearch'   // Arg 5: Source (string)
    );
  }
}

