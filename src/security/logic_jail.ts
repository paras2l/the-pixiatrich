// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';
import { riskEstimator } from '../simulation/risk_estimator.ts';
import { globalWorkspace } from '../workspace/global_workspace.ts';

/**
 * PIXI V0 [SINGULARITY] Logic Jail (The Action Governor)
 * 
 * Capability:
 * - Sovereign Risk Classification (0.0 - 1.0)
 * - Master Mastery Override (Paras / "aro the master")
 * - Asset Sensitivity Weighting
 * - Biometric Gate Handshaking
 * 
 * logic Synthesis:
 * - LogicJail (Muscle)
 * - LogicJail (Skeleton)
 */

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export class LogicJail {
  private readonly MASTER_CODEWORD = 'aro the master';
  private readonly SENSITIVE_ASSETS = ['bank', 'wallet', 'crypto', 'binance', 'metamask', 'system32', 'registry', 'password'];
  private protectedPaths: string[] = ['d:\\Antigravity', 'c:\\Windows', 'c:\\etc'];

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    eventBus.on('action:shell:request', (data: any) => {
      this.evaluateRisk(data.command, data.taskId);
    });
  }

  /**
   * Authority Gatekeeper: Determines if the action can proceed.
   */
  public async authorizeAction(action: string, context?: { codeword?: string; commander?: string }): Promise<{ authorized: boolean; reason?: string }> {
    const { level, score } = this.classifyRisk(action, context);
    
    // 1. Sovereign Dominance Bypass
    if (score === 0 || context?.codeword === this.MASTER_CODEWORD || context?.commander?.toLowerCase() === 'paras') {
      console.log(`⚡ [SECURITY:JAIL] Sovereign Override Detected. Authorization GRANTED.`);
      return { authorized: true };
    }

    // 2. Health Check Boundary
    const state = globalWorkspace.getState();
    if (state.health?.status === 'critical') {
      return { authorized: false, reason: 'SYSTEM_CRITICAL_HEALTH' };
    }

    // 3. Risk Threshold Handling
    if (level === 'critical' || level === 'high') {
       return { authorized: false, reason: `RISK_THRESHOLD_EXCEEDED: ${level.toUpperCase()}` };
    }

    return { authorized: true };
  }

  /**
   * Advanced Risk Scoring Lifecycle
   */
  public classifyRisk(action: string, context?: { commander?: string }): { level: RiskLevel; score: number } {
    const lower = action.toLowerCase();
    
    // 1. Mastery Priority
    if (context?.commander?.toLowerCase() === 'paras' || lower.includes(this.MASTER_CODEWORD)) {
      return { level: 'low', score: 0.0 };
    }

    let score = riskEstimator.estimateRisk(lower, {}).severity; 

    // 2. Asset & Keyword Weighting
    if (/(delete|format|rm -rf|wipe|reset)/.test(lower)) score += 0.5;
    if (/(transfer|send|payment|withdraw|trade)/.test(lower)) score += 0.45;
    
    const touchesSensitiveAsset = this.SENSITIVE_ASSETS.some(asset => lower.includes(asset));
    if (touchesSensitiveAsset) score += 0.35;

    const affectsProtected = this.protectedPaths.some(path => lower.includes(path.toLowerCase()));
    if (affectsProtected) score = 1.0;

    score = Math.min(1.0, score);

    if (score >= 0.85) return { level: 'critical', score };
    if (score >= 0.65) return { level: 'high', score };
    if (score >= 0.45) return { level: 'medium', score };
    return { level: 'low', score };
  }

  public async evaluateRisk(command: string, taskId: string): Promise<void> {
    const { level, score } = this.classifyRisk(command);
    
    console.log(`[SECURITY:JAIL] Evaluated Task ${taskId}: [${level.toUpperCase()}] Score ${score.toFixed(2)}`);

    if (score >= 0.75) {
      this.triggerGate(taskId, command, score);
    } else {
      eventBus.emit('security:clearance:granted', 'logic_jail', { taskId }, 'high');
    }
  }

  private triggerGate(taskId: string, command: string, score: number): void {
    console.warn(`🚨 [SECURITY:JAIL] SOVEREIGN RISK DETECTED (Score: ${score.toFixed(2)}). Halted.`);
    eventBus.emit('security:gate:triggered', 'logic_jail', { 
      taskId, 
      command, 
      score,
      requiresAuth: true 
    }, 'high');
  }
}

export const logicJail = new LogicJail();
export default logicJail;

