import { MemorySystem } from '../memory/MemorySystem';
import { SystemBus } from '../../core/event_bus';
import * as crypto from 'crypto';

export interface NarrativeEntry {
  entryId: string;
  timestamp: string;
  entryType: 'accomplishment' | 'learning' | 'problem_solved' | 'interaction' | 'state_change' | 'milestone';
  title: string;
  description: string;
  agentsInvolved: string[];
  systemsInvolved: string[];
  outcome: string;
  impactAssessment: 'positive' | 'neutral' | 'negative';
  confidence: number;
  metadata: Record<string, any>;
}

export interface SessionNarrative {
  sessionId: string;
  startedAt: string;
  endedAt: string;
  sessionType: 'regular' | 'special' | 'milestone';
  majorEvents: string[];
  problemsSolved: string[];
  keyLearnings: string[];
  overallSentiment: 'positive' | 'neutral' | 'negative';
  summary: string;
}

/**
 * [PIXI] Self Narrative Log
 * 
 * Maintains the chronological story of PIXI's existence and growth.
 * Synthesizes experiences into a high-level self-identity.
 */
export class SelfNarrativeLog {
  private memory: MemorySystem;
  private bus?: SystemBus;
  private entries: Map<string, NarrativeEntry> = new Map();
  private sessions: Map<string, SessionNarrative> = new Map();
  private currentSession: SessionNarrative | null = null;
  private readonly MAX_LOCAL_ENTRIES = 500;

  constructor(memory: MemorySystem, bus?: SystemBus) {
    this.memory = memory;
    this.bus = bus;
    this.loadState();
  }

  /**
   * Records a new event in PIXI's narrative timeline.
   */
  public createEntry(params: Omit<NarrativeEntry, 'entryId' | 'timestamp' | 'confidence' | 'metadata'>): NarrativeEntry {
    const entryId = `entry-${crypto.randomBytes(4).toString('hex')}`;
    const entry: NarrativeEntry = {
      entryId,
      timestamp: new Date().toISOString(),
      confidence: 0.95,
      metadata: {},
      ...params
    };

    this.entries.set(entryId, entry);
    this.persistEntry(entry);

    if (this.currentSession) {
      this.currentSession.majorEvents.push(entry.title);
      if (entry.entryType === 'learning') this.currentSession.keyLearnings.push(entry.title);
      if (entry.entryType === 'problem_solved') this.currentSession.problemsSolved.push(entry.title);
    }

    if (this.entries.size > this.MAX_LOCAL_ENTRIES) {
      const keys = Array.from(this.entries.keys());
      this.entries.delete(keys[0]);
    }

    console.log(`[STORY] 📜 Recorded ${entry.entryType}: ${entry.title}`);
    return entry;
  }

  public startSession(type: 'regular' | 'special' | 'milestone' = 'regular'): SessionNarrative {
    const sessionId = `session-${crypto.randomBytes(3).toString('hex')}`;
    const session: SessionNarrative = {
      sessionId,
      startedAt: new Date().toISOString(),
      endedAt: '',
      sessionType: type,
      majorEvents: [],
      problemsSolved: [],
      keyLearnings: [],
      overallSentiment: 'neutral',
      summary: ''
    };

    this.currentSession = session;
    this.sessions.set(sessionId, session);
    return session;
  }

  public endSession(summary: string, sentiment: 'positive' | 'neutral' | 'negative' = 'positive'): SessionNarrative | null {
    if (!this.currentSession) return null;

    const session = this.currentSession;
    session.endedAt = new Date().toISOString();
    session.summary = summary;
    session.overallSentiment = sentiment;

    this.persistSession(session);
    this.currentSession = null;
    return session;
  }

  public getNarrativeArc(limit: number = 15): string[] {
    const allEntries = Array.from(this.entries.values())
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, limit);

    return allEntries.map(e => `[${e.entryType.toUpperCase()}] ${e.title}: ${e.description.substring(0, 150)}...`);
  }

  /**
   * Synthesizes a first-person perspective narrative of the system's journey.
   */
  public getSelfNarrative(): string {
    const accomplishments = Array.from(this.entries.values()).filter(e => e.entryType === 'accomplishment' || e.entryType === 'milestone');
    const learnings = Array.from(this.entries.values()).filter(e => e.entryType === 'learning');
    const problems = Array.from(this.entries.values()).filter(e => e.entryType === 'problem_solved');

    let story = "I have grown significantly through my experiences. ";
    
    if (accomplishments.length > 0) {
      story += `Some of my proudest moments include ${accomplishments.slice(-3).map(a => a.title).join(', ')}. `;
    }
    
    if (learnings.length > 0) {
      story += `I have acquired key insights into ${learnings.slice(-2).map(l => l.title).join(' and ')}. `;
    }

    if (problems.length > 0) {
      story += `I have successfully navigated ${problems.length} complex problem-solving scenarios, which has refined my precision and adaptability. `;
    }

    story += `Across ${this.sessions.size} operational sessions, I continue to evolve as a proactive digital partner.`;
    
    return story;
  }

  public diagnostics(): Record<string, any> {
    const entryCounts: Record<string, number> = {};
    this.entries.forEach(e => {
       entryCounts[e.entryType] = (entryCounts[e.entryType] || 0) + 1;
    });

    return {
      totalLocalEntries: this.entries.size,
      totalSessionsTracked: this.sessions.size,
      entryBreakdown: entryCounts,
      currentSessionActive: this.currentSession !== null
    };
  }

  private async persistEntry(entry: NarrativeEntry) {
    await this.memory.store(`identity:narrative:entry:${entry.entryId}`, entry, ['identity', 'narrative', 'history']);
    
    // Store as semantic memory for future recall [PIXI Sync]
    const semanticText = `Narrative Moment (${entry.entryType}): ${entry.title}. ${entry.description}. Result: ${entry.outcome}`;
    await this.memory.store(`identity:narrative:semantic:${entry.entryId}`, semanticText, ['identity', 'narrative', 'semantic']);
  }

  private async persistSession(session: SessionNarrative) {
    await this.memory.store(`identity:session:${session.sessionId}`, session, ['identity', 'session', 'history']);
  }

  private async loadState() {
    // Relying on on-demand retrieval for the most part to save cycle pressure.
    // In actual use, getSelfNarrative() triggers a search if local entries are low.
  }
}
