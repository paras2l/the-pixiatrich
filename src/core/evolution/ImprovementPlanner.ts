import { SovereignMemory } from '../memory/SovereignMemory';
import { CapabilityGap } from './CapabilityAnalyzer';
import * as crypto from 'crypto';

export interface ImprovementPlan {
  planId: string;
  gapId: string;
  title: string;
  architecture: string;
  filesToCreate: string[];
  filesToModify: string[];
  dependencies: string[];
  proposedTags: string[];
  priority: number;
}

export interface PlanBundle {
  generatedAt: string;
  plans: ImprovementPlan[];
}

/**
 * ImprovementPlanner [PIXI SOVEREIGN V7.0]
 */
export class ImprovementPlanner {
  constructor(private memory: SovereignMemory) {}

  public async createPlans(gaps: CapabilityGap[], maxPlans = 8): Promise<PlanBundle> {
    const plans: ImprovementPlan[] = [];
    const targets = gaps.slice(0, maxPlans);

    for (const gap of targets) {
      plans.push(this.synthesizePlan(gap));
    }

    const bundle: PlanBundle = {
      generatedAt: new Date().toISOString(),
      plans
    };

    await this.persist(bundle);
    return bundle;
  }

  private synthesizePlan(gap: CapabilityGap): ImprovementPlan {
    const planId = `plan-${crypto.randomBytes(4).toString('hex')}`;
    
    let architecture = 'standard_singleton_adapter';
    let filesToCreate: string[] = [];
    let filesToModify: string[] = [];
    let tags = [...gap.tags, 'evolution_plan'];

    if (gap.category === 'reliability') {
      architecture = 'resilient_retry_proxy';
      filesToCreate = [`src/core/resilience/${gap.gapId.substring(0, 8)}_retry_handler.ts`];
    } else if (gap.category === 'performance') {
      architecture = 'caching_middleware_layer';
      filesToModify = ['src/core/system_monitor.ts'];
    }

    return {
      planId,
      gapId: gap.gapId,
      title: `Improvement for: ${gap.title}`,
      architecture,
      filesToCreate,
      filesToModify,
      dependencies: [],
      proposedTags: tags,
      priority: gap.score
    };
  }

  private async persist(bundle: PlanBundle) {
    await this.memory.remember('evolution:last_plan_bundle', bundle, ['evolution', 'plan']);
  }
}
