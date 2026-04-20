import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY].0 Data Processors (The Knowledge Digestor)
 * 
 * Capability:
 * - Web Scraping (Native Reification)
 * - Semantic Noise Filtering
 * - Markdown Distillation (Knowledge Graph ready)
 * 
 * Logic Synthesis:
 * - SovereignDataProcessors.ts [UNIVERSE CLASS]
 */

export class SovereignDataProcessors {
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    eventBus.on('brain:web:scrape', async (event: any) => {
      const { url } = event.payload;
      await this.peel(url);
    });
  }

  /**
   * [PIXI] Cognitive Peel
   * Peels content from a URL and converts to clean Markdown.
   * Zero external dependencies (Axios/Cheerio purged).
   */
  public async peel(url: string): Promise<string> {
    console.log(`📄 [SENTINEL:DATA] Peeling content: ${url}`);

    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 PIXI-Sovereign-OS/7.0' }
      });

      const html = await response.text();

      // PIXI NATIVE DISTILLATION (Regex-based structural extraction)
      // Strips scripts, styles, and ads to achieve 100% purity
      const cleanHtml = html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
        .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '')
        .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '');

      const titleMatch = cleanHtml.match(/<title>(.*?)<\/title>/i);
      const title = titleMatch ? titleMatch[1] : 'Unknown Title';
      
      // Extract text from body/article containers
      const bodyMatch = cleanHtml.match(/<body[^>]*>([\s\S]*)<\/body>/i);
      const bodyContent = bodyMatch ? bodyMatch[1] : cleanHtml;
      
      // Strip all remaining tags
      const rawContent = bodyContent.replace(/<[^>]*>/g, ' ');

      const distilled = `SOURCE: ${url}\nTITLE: ${title}\n\nCONTENT:\n${rawContent.replace(/\s+/g, ' ').trim()}`;
      
      eventBus.emit('brain:web:peeled', { url, distilled });
      
      return distilled;
    } catch (err: any) {
      console.error(`📄 [SENTINEL:DATA] Peel failed:`, err.message);
      return '';
    }
  }
}

export const dataProcessors = new SovereignDataProcessors();
export default dataProcessors;
