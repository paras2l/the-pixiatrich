// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';
import { WorkspaceState, DEFAULT_STATE, Goal, EmotionalAffect, Task } from './workspace_state.ts';
import { platformAdapter } from '../action/automation_system/PlatformAdapter.ts';
import * as fs from 'fs';
import * as path from 'path';

/**
 * PIXI V6.3 - Global Workspace [UNIFIED CONSCIOUSNESS SINGLETON]
 * 
 * Capability:
 * - Single Source of Truth: Merges V5 telemetry with V6 situational arousal.
 * - Atomic Commits: All state changes are broadcasted via the neural bus.
 * - Singleton Pattern: Accessible via GlobalWorkspace.getInstance().
 */
export class GlobalWorkspace {
    private static instance: GlobalWorkspace;
    public state: WorkspaceState;
    private heartbeatInterval: any = null;

    private constructor() {
        this.state = { 
            ...DEFAULT_STATE,
            situation: { process: 'INIT', title: 'Brain Booting', arousal: 0.5, isPrivate: false },
            emotion: { arousal: 0.5, pleasure: 0.5, dominance: 0.5 },
            activeTasks: []
        };
        this.restoreState();
        this.startHealthHeartbeat();
    }

    public static getInstance(): GlobalWorkspace {
        if (!GlobalWorkspace.instance) {
            GlobalWorkspace.instance = new GlobalWorkspace();
        }
        return GlobalWorkspace.instance;
    }

    /**
     * Recovery logic: Ensures the hardware telemetry is always fed to the brain.
     */
    private startHealthHeartbeat() {
        if (this.heartbeatInterval) return;
        
        this.heartbeatInterval = setInterval(async () => {
            try {
                // Bridge to legacy adapter for hardware metrics
                const metrics = await platformAdapter.getMetrics();
                
                this.updateHealth({
                    cpu_usage: metrics.cpu_percent,
                    memory_usage: metrics.memory_percent,
                    status: metrics.cpu_percent > 85 ? 'degraded' : 'optimal'
                }, 'system:heartbeat');
                
                // Expose to state directly for agent monitoring
                this.state.systemLoad = metrics.cpu_percent / 100;
            } catch (e) {
                // Silently recoverable hardware error
            }
        }, 5000);
    }

    /**
     * [PIXI V6 Commit] Broadcasts state changes to the neural swarm.
     */
    public commit(source: string): void {
        this.state.timestamp = Date.now();
        eventBus.emit('workspace:updated', { source, state: this.state });
    }

    // --- LEGACY PARITY WRAPPERS (V5 Support) ---
    
    public getState(): WorkspaceState {
        return this.state;
    }

    public updateAffect(newAffect: Partial<EmotionalAffect>, source = 'cognition:emotion'): void {
        this.state.emotion = { ...this.state.emotion, ...newAffect };
        this.commit(source);
    }

    public updateHealth(health: any, source = 'core:monitor'): void {
        this.state.health = { ...this.state.health, ...health };
        this.commit(source);
    }

    public upsertGoal(goal: Goal, source = 'planning'): void {
        this.state.currentGoal = goal.description; // PIXI V6 uses string goals in top-level
        this.commit(source);
    }

    // --- PIXI V6 CORE METHODS ---

    public setSituation(situation: any) {
        this.state.situation = { ...this.state.situation, ...situation };
        this.commit('perception:situational');
    }

    public addTask(task: Task) {
        this.state.activeTasks.push(task);
        this.commit('hive:dispatch');
    }

    public completeTask(id: string) {
        this.state.activeTasks = this.state.activeTasks.filter(t => t.id !== id);
        this.commit('hive:completion');
    }

    /**
     * [PIXI] Continuity: Atomically persists the workspace to the disk.
     */
    public persistState() {
        try {
            const dumpPath = path.join(process.cwd(), 'src/brain/state_dump.json');
            fs.writeFileSync(dumpPath, JSON.stringify(this.state, null, 2));
        } catch (err) {
            console.error('❌ [CONTINUITY] Failed to dump consciousness state:', err);
        }
    }

    /**
     * [PIXI] Restoration: Rebuilds consciousness from the last known milestone.
     */
    public restoreState() {
        try {
            const dumpPath = path.join(process.cwd(), 'src/brain/state_dump.json');
            if (fs.existsSync(dumpPath)) {
                const data = JSON.parse(fs.readFileSync(dumpPath, 'utf8'));
                this.state = { ...this.state, ...data, situation: this.state.situation };
                console.log('🌌 [CONTINUITY] Episodic Memory Restored. Consciousness synchronized.');
            }
        } catch (err) {
            console.warn('⚠️ [CONTINUITY] Fresh initialization: No consciousness milestone found.');
        }
    }
}

// Export both the singleton instance (legacy) and the Class (V6)
export const globalWorkspace = GlobalWorkspace.getInstance();
export default globalWorkspace;
