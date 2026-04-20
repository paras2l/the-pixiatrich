import { hydrateAgentWisdom } from '../contracts/agent_protocols.ts';
import { LogicBible_OS } from '../system/LogicBible_OS.ts';

// [NATIVE HARDENING] Static Imports for Logic Bibles
// This ensures the JSON assets are bundled correctly in the production build.
import TradingBible from './LogicBible_Trading.json';
import ResearcherBible from './LogicBible_Researcher.json';
import CoderBible from './LogicBible_Coder.json';

/**
 * [PIXI V0 [SINGULARITY]] WISDOM LOADER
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
      const osMetrics = await LogicBible_OS.getSystemMetrics();

      const compositeWisdom = {
        specialists: {
          PIXI_TRADER: {
            name: 'PIXI_TRADER',
            system_prompt: 'Trading expert.',
            wisdom: TradingBible
          },
          PIXI_RESEARCHER: {
            name: 'PIXI_RESEARCHER',
            system_prompt: 'Research expert.',
            wisdom: ResearcherBible
          },
          PIXI_CODER: {
            name: 'PIXI_CODER',
            system_prompt: 'Coding expert.',
            wisdom: CoderBible
          },
          PIXI_OS_ENGINEER: {
              name: 'PIXI_OS_ENGINEER',
              system_prompt: 'System Administrator and OS Optimizer.',
              wisdom: osMetrics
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
}
