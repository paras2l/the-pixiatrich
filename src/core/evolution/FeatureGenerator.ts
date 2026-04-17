import { SovereignMemory } from '../memory/SovereignMemory';
import { ImprovementPlan } from './ImprovementPlanner';
import * as crypto from 'crypto';
import * as path from 'path';

export interface GeneratedFeature {
  featureId: string;
  planId: string;
  featureName: string;
  versionId: string;
  files: Record<string, string>;
  checksum: string;
  containsCoreModification: boolean;
  metadata: Record<string, any>;
}

export interface GeneratedBundle {
  generatedAt: string;
  generated: GeneratedFeature[];
  skipped: { planId: string; reason: string }[];
}

/**
 * FeatureGenerator [PIXI SOVEREIGN V7.0]
 */
export class FeatureGenerator {
  private stagingRoot = 'runtime/evolution_staging';

  constructor(private memory: SovereignMemory) {}

  public async generate(plans: ImprovementPlan[]): Promise<GeneratedBundle> {
    const generated: GeneratedFeature[] = [];
    const skipped: { planId: string; reason: string }[] = [];

    for (const plan of plans) {
      try {
        generated.push(await this.generateOne(plan));
      } catch (err: any) {
        skipped.push({ planId: plan.planId, reason: err.message });
      }
    }

    const bundle: GeneratedBundle = {
      generatedAt: new Date().toISOString(),
      generated,
      skipped
    };

    await this.persistBatch(bundle);
    return bundle;
  }

  private async generateOne(plan: ImprovementPlan): Promise<GeneratedFeature> {
    const featureId = `feat-${crypto.randomBytes(5).toString('hex')}`;
    const versionId = '1.0.0';
    const files: Record<string, string> = {};
    let containsCoreModification = false;

    for (const filePath of plan.filesToCreate) {
      if (filePath.includes('src/core/')) {
        containsCoreModification = true;
      }
      files[filePath] = this.scaffoldCode(plan, filePath);
    }

    const checksum = crypto.createHash('sha256').update(JSON.stringify(files)).digest('hex');

    return {
      featureId,
      planId: plan.planId,
      featureName: plan.title,
      versionId,
      files,
      checksum,
      containsCoreModification,
      metadata: { architecture: plan.architecture, planPriority: plan.priority }
    };
  }

  private scaffoldCode(plan: ImprovementPlan, path: string): string {
    const name = path.split('/').pop()?.replace('.ts', '') || 'GeneratedModule';
    return `/**
 * PIXI Evolved Capability: ${plan.title}
 * Generated At: ${new Date().toISOString()}
 * REIFIED SOVEREIGN LOGIC 🔱
 */

export class ${this.pascalCase(name)} {
  constructor() {
    console.log("[EVOLUTION] ${name} initialized.");
  }

  public async execute(params: any): Promise<any> {
    return { success: true, status: "evolved_reified" };
  }
}
`;
  }

  private pascalCase(str: string): string {
    return str.replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase())
              .replace(/^[a-z]/, (m) => m.toUpperCase());
  }

  private async persistBatch(bundle: GeneratedBundle) {
    await this.memory.remember('evolution:last_generated_bundle', bundle, ['evolution', 'generated']);
  }
}
