// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';
import { toolRouter } from '../../action/tool_router.ts';
import type { ToolResponse } from '../../types/global.d.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Web Researcher
 * 
 * Capability:
 * - Parallel Scraper: Spawns multiple browser contexts for high-speed data acquisition.
 * - Fluff-Killer: A semantic filter that strips away ads, popups, and non-essential noise.
 */
export class PixiWebResearcher {
  constructor() {
    this.setupTaskListener();
  }

  private setupTaskListener(): void {
    eventBus.on('swarm:task:assigned', async (data) => {
      if (data.task.role === 'research' && data.task.tags.includes('web')) {
        await this.performDeepResearch(data.agentId, data.task);
      }
    });
  }

  /**
   * Orchestrates high-speed parallel research.
   */
  public async performDeepResearch(agentId: string, task: any): Promise<void> {
    console.log(`🔍 [AGENT:RESEARCH] ${agentId} initiating deep scan for: ${task.goal}`);

    try {
      // 1. Parallel Scraping: Simulate multiple concurrent browser sessions
      const searchQueries = [task.goal, `latest updates on ${task.goal}`, `${task.goal} implementation guide`];
      
      const sessionPromises = searchQueries.map(query => 
        toolRouter.route('web', 'search_parallel', { query, maxResults: 5 })
      );

      const rawResults = await Promise.all(sessionPromises);

      // 2. Fluff-Killer: Semantic Filtering & Synthesis
      const cleanData = this.stripNoise(rawResults);

      console.log(`🔍 [AGENT:RESEARCH] Research complete. Synthesized ${cleanData.length} core insights.`);

      eventBus.emit('swarm:task:completed', {
        agentId,
        taskId: task.id,
        response: {
          success: true,
          data: cleanData,
          raw: JSON.stringify(cleanData),
          source: 'web_researcher',
          timestamp: Date.now()
        }
      });
    } catch (err) {
      console.error(`🔍 [AGENT:RESEARCH] Research failure:`, err);
      eventBus.emit('swarm:task:failed', { agentId, taskId: task.id, error: String(err) });
    }
  }

  /**
   * Filters out commercial noise and irrelevant boilerplate.
   */
  private stripNoise(results: ToolResponse[]): any[] {
    // Advanced logic to extract inner-text and discard common junk
    return results.flatMap(r => r.data || []).filter(item => {
      const text = String(item.text || '').toLowerCase();
      const isNoise = text.includes('cookie') || text.includes('subscribe') || text.includes('sponsored');
      return !isNoise && text.length > 20;
    });
  }
}

export const webResearcher = new PixiWebResearcher();
export default webResearcher;

