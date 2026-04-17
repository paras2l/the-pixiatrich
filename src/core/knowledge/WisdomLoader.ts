import { hydrateAgentWisdom } from '../contracts/agent_protocols.ts';
import { LogicBible_OS } from '../system/LogicBible_OS.ts';

/**
 * [PIXI V15] WISDOM LOADER
 * 
 * Capability:
 * - Aggregates all JSON and TypeScript-based Logic Bibles.
 * - Hydrates the AgentRegistry with reified specialist prompts.
 * - MASTER: Now provides the OS-level decision matrix for the swarm.
 */
export class WisdomLoader {
  public static async loadAll(): Promise<void> {
    console.log('📚 [PIXI:WISDOM] Initializing Wisdom Hydration...');

    try {
      // 1. Dynamic Import of Knowledge Bibles
      const trading = await this.safeImport('./LogicBible_Trading.json');
      const researcher = await this.safeImport('./LogicBible_Researcher.json');
      const coder = await this.safeImport('./LogicBible_Coder.json');

      const compositeWisdom = {
        specialists: {
          PIXI_TRADER: {
            name: 'PIXI_TRADER',
            system_prompt: trading?.prompts?.FUNDAMENTALS_ANALYST || 'Trading expert.',
            wisdom: trading
          },
          PIXI_RESEARCHER: {
            name: 'PIXI_RESEARCHER',
            system_prompt: researcher?.prompts?.RESEARCH_LEAD || 'Research expert.',
            wisdom: researcher
          },
          PIXI_CODER: {
            name: 'PIXI_CODER',
            system_prompt: coder?.prompts?.SYSTEM_ARCHITECT || 'Coding expert.',
            wisdom: coder
          },
          PIXI_OS_ENGINEER: {
              name: 'PIXI_OS_ENGINEER',
              system_prompt: 'System Administrator and OS Optimizer.',
              wisdom: LogicBible_OS.getSystemMetrics()
          }
        },
        coordination: {
          AGENT_SELECTION_MATRIX: {
            'market': 'TRADING_AGENT',
            'trade': 'TRADING_AGENT',
            'stock': 'TRADING_AGENT',
            'crypto': 'TRADING_AGENT',
            'code': 'CODER_AGENT',
            'implement': 'CODER_AGENT',
            'debug': 'CODER_AGENT',
            'research': 'RESEARCH_AGENT',
            'search': 'RESEARCH_AGENT',
            'system': 'OS_ENGINEER',
            'os': 'OS_ENGINEER',
            'metrics': 'OS_ENGINEER'
          }
        }
      };

      hydrateAgentWisdom(compositeWisdom);
      console.log('✨ [PIXI:WISDOM] Neural pathways reified. Universal Singularity active.');
    } catch (error) {
      console.error('❌ [PIXI:WISDOM] Hydration Failure:', error);
    }
  }

  private static async safeImport(path: string): Promise<any> {
    try {
      return await import(path);
    } catch (e) {
      console.warn(`⚠️ [PIXI:WISDOM] Missing Bible at ${path}. Using limited capability template.`);
      return {};
    }
  }
}
