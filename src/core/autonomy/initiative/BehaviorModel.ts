import { v4 as uuidv4 } from 'uuid';
import { ContextSnapshot } from '../../contracts/Domain';

export interface UsageEvent {
  timestamp: string;
  event_type: 'command' | 'context' | 'feedback';
  content: string;
  metadata: Record<string, any>;
}

export interface BehaviorProfile {
  dominant_apps: string[];
  dominant_activities: string[];
  preferred_time_blocks: string[];
  command_topics: string[];
  preferences: Record<string, any>;
  confidence: number;
  updated_at: string;
}

/**
 * [PIXI] Behavior Model
 * 
 * High-fidelity reification of PIXI.autonomy.initiative_engine.behavior_model.
 * Learns user tendencies from interaction history.
 */
export class BehaviorModel {
  private events: UsageEvent[] = [];
  private profileInternal: BehaviorProfile;
  private historyLimit: number;

  constructor(private memory: any, history_limit: number = 2500) {
    this.historyLimit = Math.max(100, history_limit);
    this.profileInternal = {
      dominant_apps: [],
      dominant_activities: [],
      preferred_time_blocks: [],
      command_topics: [],
      preferences: {},
      confidence: 0,
      updated_at: new Date().toISOString()
    };
  }

  public async ingestCommand(command: string, metadata: Record<string, any> = {}): Promise<void> {
    const event: UsageEvent = {
      timestamp: new Date().toISOString(),
      event_type: 'command',
      content: command.trim().toLowerCase(),
      metadata
    };
    await this.appendEvent(event);
  }

  public async ingestContext(context: ContextSnapshot): Promise<void> {
    const payload = {
      app: context.currentApplication,
      activity: context.userActivity,
      time: context.timeOfDay
    };
    const event: UsageEvent = {
      timestamp: new Date().toISOString(),
      event_type: 'context',
      content: `${context.currentApplication}|${context.userActivity}|${context.timeOfDay}`,
      metadata: payload
    };
    await this.appendEvent(event);
  }

  public async ingestFeedback(label: string, score: number, note: string = ''): Promise<void> {
    const event: UsageEvent = {
      timestamp: new Date().toISOString(),
      event_type: 'feedback',
      content: label.trim().toLowerCase(),
      metadata: { score: Number(score), note }
    };
    await this.appendEvent(event);
  }

  public async rebuildProfile(): Promise<BehaviorProfile> {
    const commands = this.events.filter(e => e.event_type === 'command');
    const contexts = this.events.filter(e => e.event_type === 'context');
    const feedback = this.events.filter(e => e.event_type === 'feedback');

    const appCounts = this.getCountMap(contexts.map(e => String(e.metadata.app || 'unknown')));
    const activityCounts = this.getCountMap(contexts.map(e => String(e.metadata.activity || 'unknown')));
    const timeCounts = this.getCountMap(contexts.map(e => String(e.metadata.time || 'unknown')));

    const commandTopics = this.extractTopics(commands.map(e => e.content));
    const confidence = this.computeConfidence(commands.length, contexts.length, feedback);

    const profile: BehaviorProfile = {
      dominant_apps: this.getTopKeys(appCounts, 5),
      dominant_activities: this.getTopKeys(activityCounts, 5),
      preferred_time_blocks: this.getTopKeys(timeCounts, 3),
      command_topics: commandTopics,
      preferences: { ...this.profileInternal.preferences },
      confidence,
      updated_at: new Date().toISOString()
    };

    this.profileInternal = profile;
    await this.persistProfile(profile);
    return profile;
  }

  public getProfile(): BehaviorProfile {
    return this.profileInternal;
  }

  public scoreAlignment(context: ContextSnapshot): number {
    const profile = this.getProfile();
    let score = 0.0;
    if (profile.dominant_apps.includes(context.currentApplication.toLowerCase())) score += 0.4;
    if (profile.dominant_activities.includes(context.userActivity.toLowerCase())) score += 0.4;
    if (profile.preferred_time_blocks.includes(context.timeOfDay.toLowerCase())) score += 0.2;
    return Number(Math.min(1.0, score).toFixed(3));
  }

  private async appendEvent(event: UsageEvent): Promise<void> {
    this.events.push(event);
    while (this.events.length > this.historyLimit) {
      this.events.shift();
    }

    await this.memory.rememberShortTerm(
      `behavior:event:${event.event_type}:${this.events.length}`,
      { type: event.event_type, content: event.content, metadata: event.metadata },
      ['behavior', event.event_type]
    );
  }

  private getCountMap(values: string[]): Record<string, number> {
    const counts: Record<string, number> = {};
    values.forEach(v => {
      const norm = v.trim().toLowerCase();
      if (norm) counts[norm] = (counts[norm] || 0) + 1;
    });
    return counts;
  }

  private getTopKeys(counts: Record<string, number>, n: number): string[] {
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, Math.max(1, n))
      .map(e => e[0]);
  }

  private extractTopics(commands: string[]): string[] {
    const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'create', 'build', 'make', 'PIXI']);
    const counts: Record<string, number> = {};
    commands.forEach(line => {
      line.split(/\s+/).forEach(token => {
        const word = token.trim().toLowerCase();
        if (word.length >= 3 && !stopWords.has(word)) {
          counts[word] = (counts[word] || 0) + 1;
        }
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(e => e[0]);
  }

  private computeConfidence(cmdCount: number, ctxCount: number, feedback: UsageEvent[]): number {
    const base = Math.min(1.0, (cmdCount + ctxCount) / 120.0);
    if (feedback.length === 0) return Number(base.toFixed(3));

    const scores = feedback.map(f => Number(f.metadata.score || 0));
    const avgFeedback = scores.reduce((a, b) => a + b, 0) / scores.length;
    const adjusted = Math.max(0.0, Math.min(1.0, base * 0.8 + avgFeedback * 0.2));
    return Number(adjusted.toFixed(3));
  }

  private async persistProfile(profile: BehaviorProfile): Promise<void> {
    await this.memory.rememberLongTerm('behavior:profile:latest', profile, 'behavior_model', 0.85, ['behavior', 'profile']);
  }
}

