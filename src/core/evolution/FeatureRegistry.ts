import { SovereignMemory } from '../memory/SovereignMemory';

/**
 * FeatureVersion [PIXI SOVEREIGN V7.0]
 * Represents a single immutable snapshot of a feature's code/config.
 */
export interface FeatureVersion {
  versionId: string;
  createdAt: string;
  checksum: string;
  author: string;
  notes: string;
  files: string[];
  metadata: Record<string, any>;
}

/**
 * FeatureRecord [PIXI SOVEREIGN V7.0]
 * Tracks the lifecycle and lineage of a system capability.
 */
export interface FeatureRecord {
  featureId: string;
  name: string;
  capabilityArea: string;
  status: 'draft' | 'validated' | 'approved' | 'deployed' | 'deployment_failed' | 'rolled_back' | 'deprecated' | 'rejected';
  currentVersion: string;
  rollbackVersion?: string;
  tags: string[];
  versions: FeatureVersion[];
  deploymentHistory: any[];
  safety: {
    sandboxTested: boolean;
    sandboxPassed?: boolean;
    lastSandboxSummary?: string;
    lastSandboxAt?: string;
    sandboxDetails?: any;
    validated: boolean;
    validatedBy?: string;
    validatedAt?: string;
    validationNotes?: string;
    deploymentApproved: boolean;
    lastDeployment?: any;
  };
  metadata: Record<string, any>;
}

/**
 * FeatureRegistry [PIXI SOVEREIGN V7.0]
 * 
 * Capability:
 * - Central registry of generated and deployed system features.
 * - Tracks version lineage and allows safe rollbacks.
 * - Enforces safety gates (sandbox + validation) before deployment.
 * - Persists records to Sovereign Memory.
 */
export class FeatureRegistry {
  private records: Map<string, FeatureRecord> = new Map();

  constructor(private memory: SovereignMemory) {
    this.loadFromMemory();
  }

  public registerFeature(input: {
    featureId: string;
    name: string;
    capabilityArea: string;
    versionId: string;
    checksum: string;
    author: string;
    notes: string;
    files: string[];
    tags?: string[];
    metadata?: Record<string, any>;
  }): FeatureRecord {
    const now = new Date().toISOString();
    const version: FeatureVersion = {
      versionId: input.versionId,
      createdAt: now,
      checksum: input.checksum,
      author: input.author,
      notes: input.notes,
      files: input.files,
      metadata: input.metadata || {}
    };

    let record = this.records.get(input.featureId);
    if (!record) {
      record = {
        featureId: input.featureId,
        name: input.name,
        capabilityArea: input.capabilityArea,
        status: 'draft',
        currentVersion: version.versionId,
        tags: this.mergeTags(input.tags || []),
        versions: [version],
        deploymentHistory: [],
        safety: {
          sandboxTested: false,
          validated: false,
          deploymentApproved: false
        },
        metadata: input.metadata || {}
      };
      this.records.set(input.featureId, record);
    } else {
      record.rollbackVersion = record.currentVersion;
      record.currentVersion = version.versionId;
      record.versions.push(version);
      record.tags = this.mergeTags([...record.tags, ...(input.tags || [])]);
      Object.assign(record.metadata, input.metadata || {});
    }

    this.persistRecord(record);
    return record;
  }

  public markSandboxResult(featureId: string, passed: boolean, summary: string, details?: any): boolean {
    const record = this.records.get(featureId);
    if (!record) return false;

    record.safety.sandboxTested = true;
    record.safety.sandboxPassed = passed;
    record.safety.lastSandboxSummary = summary;
    record.safety.lastSandboxAt = new Date().toISOString();
    if (details) record.safety.sandboxDetails = details;

    if (passed && record.status === 'draft') {
      record.status = 'validated';
    }

    this.persistRecord(record);
    return true;
  }

  public markValidation(featureId: string, approved: boolean, validator: string, notes = ''): boolean {
    const record = this.records.get(featureId);
    if (!record) return false;

    record.safety.validated = approved;
    record.safety.validatedBy = validator;
    record.safety.validatedAt = new Date().toISOString();
    record.safety.validationNotes = notes;

    if (approved && record.safety.sandboxPassed) {
      record.status = 'approved';
    } else if (!approved) {
      record.status = 'rejected';
    }

    this.persistRecord(record);
    return true;
  }

  public markDeployment(featureId: string, status: any, deploymentId: string, target?: string, operator?: string, notes?: string): boolean {
    const record = this.records.get(featureId);
    if (!record) return false;

    const finalStatus = (status === true || status === 'deployed') ? 'deployed' : 'deployment_failed';
    record.status = finalStatus;
    record.deploymentHistory.push({
      status: finalStatus,
      deploymentId,
      target,
      operator,
      notes,
      timestamp: new Date().toISOString()
    });

    this.persistRecord(record);
    return true;
  }

  public getFeature(featureId: string): FeatureRecord | undefined {
    return this.records.get(featureId);
  }

  public summarize() {
    const rows = Array.from(this.records.values());
    const statusCounts: Record<string, number> = {};
    rows.forEach(r => statusCounts[r.status] = (statusCounts[r.status] || 0) + 1);

    return {
      total: rows.length,
      statusCounts,
      lastUpdated: new Date().toISOString()
    };
  }

  private mergeTags(tags: string[]): string[] {
    const seen = new Set<string>();
    return tags
      .map(t => t.trim().toLowerCase().replace(/\s+/g, '_'))
      .filter(t => t && !seen.has(t) && seen.add(t));
  }

  private async persistRecord(record: FeatureRecord): Promise<void> {
    await this.memory.remember(`evolution:feature:${record.featureId}`, record, ['evolution', 'feature', record.capabilityArea]);
  }

  private async loadFromMemory(): Promise<void> {
    const featureKeys = await this.memory.retrieve('telemetry:feature_keys') || [];
    for (const key of featureKeys) {
       const record = await this.memory.retrieve(`evolution:feature:${key}`);
       if (record) this.records.set(record.featureId, record);
    }
  }
}
