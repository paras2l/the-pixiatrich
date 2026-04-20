import { eventBus } from '../../core/event_bus.ts';
import { knowledgeMemory } from '../../storage/knowledge_memory.ts';

/**
 * PIXI V0 [SINGULARITY] Wealth Hub (Capital Core)
 * 
 * Role:
 * - Central orchestrator for all economic assets.
 * - Manages native balances, the Legacy Fund, and sub-agent payroll.
 * - 0.1s Pulse: High-frequency tracking loop for real-time HUD updates.
 * 
 * Synthesized From:
 * - PIXI/src/core/economy/SovereignWallet.ts
 * - Friday Demo (0.1s Delta Tracking)
 */

export interface CapitalState {
  total: number;
  delta: number;
  tokens: Record<string, number>;
  legacyAllocated: number;
}

export class PixiWealthHub {
  private state: CapitalState = {
    total: 1500,
    delta: 0,
    tokens: { 'PIXI': 1000, 'USDC': 500 },
    legacyAllocated: 250
  };

  private pulseInterval: number | null = null;

  constructor() {
    this.loadState();
    this.startPulseLoop();
  }

  private async loadState(): Promise<void> {
    try {
      // 1. Hot cache check
      const saved = localStorage.getItem('PIXI:economy:state');
      if (saved) this.state = JSON.parse(saved);

      // 2. Cloud Truth Check (Supabase Optimization)
      const cloudStateStr = await knowledgeMemory.fetchSetting('PIXI:economy:nexus_state');
      if (cloudStateStr) {
        this.state = JSON.parse(cloudStateStr);
        console.log('💰 [ECONOMY] Capital state synchronized via Supabase Nexus.');
      }
    } catch (e) {
      console.warn('💰 [ECONOMY] Failed to load capital state. Using local fallback.');
    }
  }

  private saveState(): void {
    const stateStr = JSON.stringify(this.state);
    localStorage.setItem('PIXI:economy:state', stateStr);
    
    // Cloud Sync (Non-blocking)
    knowledgeMemory.saveSetting('PIXI:economy:nexus_state', stateStr)
      .catch(e => console.warn('💰 [ECONOMY] Cloud sync failed:', e.message));

    // High-frequency pulse to the UI
    eventBus.emit('wealth:capital:updated', { 
      total: this.state.total, 
      delta: this.state.delta,
      tokens: this.state.tokens
    });
  }

  /**
   * 0.1s Neural Pulse
   * Ensures the RoboticHUD numbers feel reactive and robotic.
   */
  private startPulseLoop(): void {
    this.pulseInterval = window.setInterval(() => {
      // Simulate minor noise in capital (simulating real-time trading/fees)
      const noise = (Math.random() - 0.5) * 0.01;
      this.state.delta = noise;
      eventBus.emit('wealth:capital:pulse', { noise });
    }, 100);
  }

  public async transact(amount: number, token: string = 'native', purpose: string = 'generic'): Promise<boolean> {
    // Intercepted by Sovereign Shield for boundary checks
    const approved = await this.requestShieldApproval(amount, token);
    if (!approved) return false;

    if (token === 'native') {
      this.state.total -= amount;
    } else {
      const current = this.state.tokens[token] || 0;
      if (current < amount) return false;
      this.state.tokens[token] = current - amount;
    }

    console.log(`💰 [ECONOMY] Transaction Complete: ${amount} ${token} for ${purpose}`);
    this.saveState();
    return true;
  }

  private async requestShieldApproval(amount: number, token: string): Promise<boolean> {
    // This will be wired to sovereign_shield.ts
    // For now, simple return for initial module stability
    return true; 
  }

  public allocateToLegacy(amount: number): void {
    if (this.state.total < amount) return;
    this.state.total -= amount;
    this.state.legacyAllocated += amount;
    this.saveState();
    console.log(`🏦 [ECONOMY] Allocated ${amount} to the Paras Legacy Fund.`);
  }

  public getState(): CapitalState {
    return { ...this.state };
  }
}

export const wealthHub = new PixiWealthHub();
export default wealthHub;

