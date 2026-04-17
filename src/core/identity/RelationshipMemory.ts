import { MemorySystem } from '../memory/MemorySystem';
import { SystemBus } from '../../core/event_bus';
import * as crypto from 'crypto';

export interface UserProfile {
  userId: string;
  displayName: string;
  createdAt: string;
  lastInteractionAt: string;
  totalInteractions: number;
  trustScore: number;
  relationshipWarmth: number;
  expertiseAreas: string[];
  interests: string[];
  preferences: Record<string, any>;
}

export interface UserGoal {
  goalId: string;
  title: string;
  description: string;
  status: 'active' | 'completed' | 'paused' | 'abandoned';
  priority: 'low' | 'normal' | 'high' | 'critical';
  progress: number;
  createdAt: string;
}

export interface UserProject {
  projectId: string;
  createdAt: string;
  title: string;
  description: string;
  status: 'planning' | 'active' | 'paused' | 'completed';
  relatedGoals: string[];
  contextNotes: string;
}

export interface InteractionSummary {
  summaryId: string;
  timestamp: string;
  userId: string;
  topics: string[];
  sentiment: number;
  satisfaction: number;
}

/**
 * [PIXI] Relationship Memory
 * 
 * Manages the long-term context of PIXI's relationship with users.
 * Tracks preferences, goals, projects, and communication history.
 */
export class RelationshipMemory {
  private memory: MemorySystem;
  private bus?: SystemBus;
  private profiles: Map<string, UserProfile> = new Map();
  private goals: Map<string, UserGoal[]> = new Map();
  private projects: Map<string, UserProject[]> = new Map();
  private summaries: InteractionSummary[] = [];

  constructor(memory: MemorySystem, bus?: SystemBus) {
    this.memory = memory;
    this.bus = bus;
    // States are loaded on-demand per user
  }

  public getOrCreateProfile(userId: string, name: string = 'User'): UserProfile {
    let profile = this.profiles.get(userId);
    if (!profile) {
      profile = {
        userId,
        displayName: name,
        createdAt: new Date().toISOString(),
        lastInteractionAt: new Date().toISOString(),
        totalInteractions: 0,
        trustScore: 0.5,
        relationshipWarmth: 0.5,
        expertiseAreas: [],
        interests: [],
        preferences: {}
      };
      this.profiles.set(userId, profile);
      this.persistProfile(profile);
    }
    return profile;
  }

  /**
   * Records a user interaction and evolves the relationship metrics.
   */
  public async recordInteraction(userId: string, topics: string[], sentiment: number, satisfaction: number = 0.5) {
    const profile = this.getOrCreateProfile(userId);
    profile.lastInteractionAt = new Date().toISOString();
    profile.totalInteractions++;
    
    // Relationship warmth evolution [PIXI Logic]
    const warmthDelta = sentiment * 0.02;
    profile.relationshipWarmth = Math.max(0, Math.min(1, profile.relationshipWarmth + warmthDelta));
    
    // Trust score evolution (slower, more stable)
    if (sentiment > 0.4) {
      profile.trustScore = Math.min(1, profile.trustScore + 0.005);
    } else if (sentiment < -0.6) {
      profile.trustScore = Math.max(0, profile.trustScore - 0.02);
    }

    const summary: InteractionSummary = {
      summaryId: `isum-${crypto.randomBytes(4).toString('hex')}`,
      timestamp: new Date().toISOString(),
      userId,
      topics,
      sentiment,
      satisfaction
    };

    this.summaries.push(summary);
    if (this.summaries.length > 1000) this.summaries.shift();

    await this.persistProfile(profile);
    await this.persistSummary(summary);
    
    this.bus?.publishEvent({
      eventType: 'relationship.interaction_recorded',
      source: 'relationship_memory',
      payload: { userId, warmth: profile.relationshipWarmth, trust: profile.trustScore },
      topic: 'identity.relationship'
    });
  }

  public async addExpertise(userId: string, area: string) {
    const profile = this.getOrCreateProfile(userId);
    if (!profile.expertiseAreas.includes(area)) {
      profile.expertiseAreas.push(area);
      await this.persistProfile(profile);
    }
  }

  public async addInterest(userId: string, interest: string) {
    const profile = this.getOrCreateProfile(userId);
    if (!profile.interests.includes(interest)) {
      profile.interests.push(interest);
      await this.persistProfile(profile);
    }
  }

  public async createProject(userId: string, title: string, description: string): Promise<UserProject> {
    const project: UserProject = {
      projectId: `proj-${crypto.randomBytes(4).toString('hex')}`,
      createdAt: new Date().toISOString(),
      title,
      description,
      status: 'active',
      relatedGoals: [],
      contextNotes: ''
    };

    const userProjects = this.projects.get(userId) || [];
    userProjects.push(project);
    this.projects.set(userId, userProjects);
    await this.persistProjects(userId);

    this.bus?.publishEvent({
      eventType: 'relationship.project_created',
      source: 'relationship_memory',
      payload: { userId, projectId: project.projectId, title },
      topic: 'identity.relationship'
    });

    return project;
  }

  public async addGoal(userId: string, goal: Omit<UserGoal, 'goalId' | 'status' | 'progress' | 'createdAt'>): Promise<UserGoal> {
    const full: UserGoal = {
      goalId: `goal-${crypto.randomBytes(4).toString('hex')}`,
      createdAt: new Date().toISOString(),
      status: 'active',
      progress: 0,
      ...goal
    };
    
    const userGoals = this.goals.get(userId) || [];
    userGoals.push(full);
    this.goals.set(userId, userGoals);
    await this.persistGoals(userId);

    this.bus?.publishEvent({
      eventType: 'relationship.goal_added',
      source: 'relationship_memory',
      payload: { userId, goalId: full.goalId, title: full.title },
      topic: 'identity.relationship'
    });
    return full;
  }

  public async updateGoalProgress(userId: string, goalId: string, progress: number) {
    const userGoals = this.goals.get(userId) || [];
    const goal = userGoals.find(g => g.goalId === goalId);
    if (goal) {
      goal.progress = Math.max(0, Math.min(1, progress));
      if (goal.progress >= 1.0) goal.status = 'completed';
      await this.persistGoals(userId);
    }
  }

  public diagnostics(): Record<string, any> {
    return {
      totalUsersKnown: this.profiles.size,
      totalGoalsTracked: Array.from(this.goals.values()).reduce((s, g) => s + g.length, 0),
      totalProjectsTracked: Array.from(this.projects.values()).reduce((s, p) => s + p.length, 0),
      summariesCount: this.summaries.length,
      avgTrust: Array.from(this.profiles.values()).reduce((s, p) => s + p.trustScore, 0) / (this.profiles.size || 1)
    };
  }

  private async persistProfile(profile: UserProfile) {
    await this.memory.store(`identity:user_profile:${profile.userId}`, profile, ['identity', 'user', 'profile']);
  }

  private async persistGoals(userId: string) {
    await this.memory.store(`identity:user_goals:${userId}`, this.goals.get(userId), ['identity', 'user', 'goals']);
  }

  private async persistProjects(userId: string) {
    await this.memory.store(`identity:user_projects:${userId}`, this.projects.get(userId), ['identity', 'user', 'projects']);
  }

  private async persistSummary(summary: InteractionSummary) {
    await this.memory.store(`identity:interaction_summary:${summary.summaryId}`, summary, ['identity', 'interaction', 'history']);
  }

  public async loadUserContext(userId: string) {
    const profile = await this.memory.get(`identity:user_profile:${userId}`);
    if (profile) this.profiles.set(userId, profile);
    
    const goals = await this.memory.get(`identity:user_goals:${userId}`);
    if (goals) this.goals.set(userId, goals);

    const projects = await this.memory.get(`identity:user_projects:${userId}`);
    if (projects) this.projects.set(userId, projects);
  }
}
