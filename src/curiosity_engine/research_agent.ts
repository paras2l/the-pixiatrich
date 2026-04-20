// Autonomous research agent for the Curiosity Engine [PIXI]
// SOVEREIGN PIXI Logic PIXI.curiosity_engine.research_agent

import { ResearchQuestion } from './question_generator';
import { SovereignMemory } from "../core/memory/SovereignMemory";

export interface ResearchHit {
  hitId: string;
  questionId: string;
  source: string;
  url: string;
  title: string;
  snippet: string;
  credibility: number;
  publishedAt?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface ResearchBatch {
  generatedAt: string;
  questionId: string;
  question: string;
  hits: ResearchHit[];
  blockedSources?: string[];
  metadata?: Record<string, any>;
}

/**
 * SourceVerifier [PIXI]
 * Domain allowlist and credibility policy for autonomous research.
 */
export class SourceVerifier {
  public minCredibility = 0.52;
  public trustedDomains = [
    'wikipedia.org', 'arxiv.org', 'nature.com', 'science.org',
    'mit.edu', 'stanford.edu', 'openai.com', 'ieee.org',
    'acm.org', 'reuters.com', 'bloomberg.com', 'ft.com',
    'imf.org', 'worldbank.org', 'sec.gov', 'nasa.gov', 'who.int'
  ];

  public isAllowedUrl(url: string): boolean {
    const lowered = url.toLowerCase();
    return this.trustedDomains.some(domain => lowered.includes(domain));
  }

  public scoreUrl(url: string): number {
    const lowered = url.toLowerCase();
    let score = 0.42;
    for (const domain of this.trustedDomains) {
      if (lowered.includes(domain)) {
        score = Math.max(score, 0.74);
        break;
      }
    }
    if (lowered.startsWith('https://')) score += 0.06;
    if (['/research', '/paper', '/article', '/news'].some(m => lowered.includes(m))) score += 0.04;
    return Math.min(0.98, score);
  }

  public accept(url: string): boolean {
    return this.isAllowedUrl(url) && this.scoreUrl(url) >= this.minCredibility;
  }
}

/**
 * ResearchAgent [PIXI]
 * 
 * Capability:
 * - Runs bounded autonomous web research for generated questions.
 * - Integrates real external providers (DDG, Wikipedia, Arxiv, HN).
 * - Enforces strict source verification and credibility scoring.
 * - SOVEREIGN PIXI Logic PIXI.curiosity_engine.research_agent.
 */
export class ResearchAgent {
  private memory: SovereignMemory;
  private verifier: SourceVerifier;

  constructor(memory: SovereignMemory, verifier?: SourceVerifier) {
    this.memory = memory;
    this.verifier = verifier || new SourceVerifier();
    console.log('🔍 [RESEARCH] Agent mobilized with provider ensemble.');
  }

  /**
   * Gather information for a single question.
   */
  public async gather(question: ResearchQuestion, options: { maxHits?: number; timeout?: number } = {}): Promise<ResearchBatch> {
    const maxHits = options.maxHits || 12;
    const timeout = options.timeout || 8000;
    const blocked: string[] = [];
    const hits: ResearchHit[] = [];

    const providers = [
      this.fromDuckDuckGo.bind(this),
      this.fromWikipedia.bind(this),
      this.fromArxiv.bind(this),
      this.fromHackerNews.bind(this)
    ];

    for (const provider of providers) {
      try {
        const rows = await provider(question, timeout);
        for (const row of rows) {
          if (this.verifier.accept(row.url)) {
            hits.push(row);
          } else {
            blocked.push(row.url);
          }
        }
      } catch (err) {
        blocked.push(`provider_error:${provider.name}:${err}`);
      }

      if (hits.length >= maxHits) break;
    }

    const dedupedHits = this.deduplicate(hits).slice(0, maxHits);

    const batch: ResearchBatch = {
      generatedAt: new Date().toISOString(),
      questionId: question.questionId,
      question: question.question,
      hits: dedupedHits,
      blockedSources: blocked.slice(0, 50),
      metadata: {
        domain: question.domain,
        intent: question.intent,
        requestedHits: maxHits,
        returnedHits: dedupedHits.length,
        blockedCount: blocked.length
      }
    };

    await this.persist(batch);
    return batch;
  }

  public async gatherMany(questions: ResearchQuestion[], options: { maxQuestions?: number; hitsPerQuestion?: number } = {}): Promise<ResearchBatch[]> {
    const maxQuestions = options.maxQuestions || 8;
    const hitsPerQuestion = options.hitsPerQuestion || 10;
    const batches: ResearchBatch[] = [];
    const limitedQuestions = questions.slice(0, maxQuestions);
    
    // Step-wise concurrency to respect endpoint limits
    for (let i = 0; i < limitedQuestions.length; i += 2) {
      const chunk = limitedQuestions.slice(i, i + 2);
      const results = await Promise.all(chunk.map(q => this.gather(q, { maxHits: hitsPerQuestion })));
      batches.push(...results);
    }
    
    return batches;
  }

  private async fromDuckDuckGo(question: ResearchQuestion, timeout: number): Promise<ResearchHit[]> {
    const query = encodeURIComponent(question.question);
    const url = `https://api.duckduckgo.com/?q=${query}&format=json&no_html=1&skip_disambig=1`;
    const payload = await this.getJson(url, timeout);

    const hits: ResearchHit[] = [];
    if (payload.AbstractURL && payload.AbstractText) {
      hits.push(this.mkHit({
        questionId: question.questionId,
        source: 'duckduckgo',
        url: payload.AbstractURL,
        title: payload.Heading || 'DuckDuckGo Abstract',
        snippet: payload.AbstractText
      }));
    }

    const related = (payload.RelatedTopics || []).slice(0, 8);
    for (const item of related) {
      if (item.FirstURL && item.Text) {
        hits.push(this.mkHit({
          questionId: question.questionId,
          source: 'duckduckgo_related',
          url: item.FirstURL,
          title: item.Text.split(' - ')[0],
          snippet: item.Text,
          credibility: 0.58
        }));
      }
    }

    return hits;
  }

  private async fromWikipedia(question: ResearchQuestion, timeout: number): Promise<ResearchHit[]> {
    const query = encodeURIComponent(question.question.substring(0, 180));
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${query}&format=json&origin=*`;
    const payload = await this.getJson(url, timeout);
    
    const results = payload?.query?.search || [];
    return results.slice(0, 6).map((item: any) => {
      const title = item.title || 'Wikipedia result';
      const snippet = (item.snippet || '').replace(/<span class="searchmatch">/g, '').replace(/<\/span>/g, '');
      return this.mkHit({
        questionId: question.questionId,
        source: 'wikipedia',
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
        title,
        snippet
      });
    });
  }

  private async fromArxiv(question: ResearchQuestion, timeout: number): Promise<ResearchHit[]> {
    const query = encodeURIComponent(question.question.substring(0, 160));
    const url = `https://export.arxiv.org/api/query?search_query=all:${query}&start=0&max_results=6`;
    const text = await this.getText(url, timeout);
    
    const hits: ResearchHit[] = [];
    // Simple regex-based parsing for Arxiv XML to avoid heavy dependencies
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
    let match;
    while ((match = entryRegex.exec(text)) !== null) {
      const entryText = match[1];
      const title = (entryText.match(/<title>([\s\S]*?)<\/title>/) || [])[1]?.trim() || 'arXiv Paper';
      const summary = (entryText.match(/<summary>([\s\S]*?)<\/summary>/) || [])[1]?.trim() || '';
      const published = (entryText.match(/<published>([\s\S]*?)<\/published>/) || [])[1]?.trim() || '';
      const linkMatch = entryText.match(/<link[^>]*href="([^"]*)"[^>]*\/>/) || entryText.match(/<link[^>]*href="([^"]*)"[^>]*>/);
      const link = linkMatch ? linkMatch[1] : '';

      if (link) {
        const hit = this.mkHit({
          questionId: question.questionId,
          source: 'arxiv',
          url: link,
          title,
          snippet: summary,
          publishedAt: published
        });
        hit.credibility = Math.max(hit.credibility, 0.88);
        hits.push(hit);
      }
    }
    return hits;
  }

  private async fromHackerNews(question: ResearchQuestion, timeout: number): Promise<ResearchHit[]> {
    const query = encodeURIComponent(question.question.substring(0, 140));
    const url = `https://hn.algolia.com/api/v1/search?query=${query}&tags=story`;
    const payload = await this.getJson(url, timeout);
    
    const hits = payload?.hits || [];
    return hits.slice(0, 6).map((item: any) => {
      return this.mkHit({
        questionId: question.questionId,
        source: 'hn_search',
        url: item.url || `https://news.ycombinator.com/item?id=${item.objectID}`,
        title: item.title || 'HN Story',
        snippet: item.story_text || item.comment_text || `Discussion about ${item.title}`
      });
    });
  }

  private mkHit(init: {
    questionId: string;
    source: string;
    url: string;
    title: string;
    snippet: string;
    credibility?: number;
    publishedAt?: string;
  }): ResearchHit {
    const credibility = init.credibility !== undefined ? init.credibility : this.verifier.scoreUrl(init.url);
    return {
      hitId: `hit-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      questionId: init.questionId,
      source: init.source,
      url: init.url,
      title: init.title.substring(0, 220),
      snippet: init.snippet.substring(0, 900),
      credibility: Number(credibility.toFixed(4)),
      publishedAt: init.publishedAt,
      tags: [init.source],
      metadata: { collectedAt: new Date().toISOString() }
    };
  }

  private deduplicate(rows: ResearchHit[]): ResearchHit[] {
    const merged = new Map<string, ResearchHit>();
    for (const row of rows) {
      const key = row.url.trim().toLowerCase();
      const existing = merged.get(key);
      if (!existing) {
        merged.set(key, row);
      } else {
        existing.credibility = Math.max(existing.credibility, row.credibility);
        if (row.snippet.length > existing.snippet.length) existing.snippet = row.snippet;
        existing.tags = [...new Set([...(existing.tags || []), ...(row.tags || [])])];
      }
    }
    return Array.from(merged.values());
  }

  private async persist(batch: ResearchBatch): Promise<void> {
    const payload = {
      type: 'curiosity_research_batch',
      ...batch
    };

    await this.memory.remember(`curiosity:research:${batch.questionId}`, payload);
  }

  private async getJson(url: string, timeout: number): Promise<any> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'PixiCuriosity/1.0' },
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(id);
    }
  }

  private async getText(url: string, timeout: number): Promise<string> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'PixiCuriosity/1.0' },
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      return await response.text();
    } finally {
      clearTimeout(id);
    }
  }
}
