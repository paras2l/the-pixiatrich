import { ToolRegistry } from './tool_registry.ts';

export class WebSearchTool {
  name = 'web_search';
  description = 'Search internet for human-like answers without API';

  async execute(query: string): Promise<{humanized: string}> {
    // DuckDuckGo lite search
    const res = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`);
    const data = await res.json();
    return {
      humanized: data.Abstract || data.RelatedTopics?.[0]?.Text || 'Found some info online!'
    };
  }
}

// Auto-register on import
const webSearch = new WebSearchTool();

