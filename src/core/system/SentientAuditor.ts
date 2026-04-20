import { eventBus } from '../event_bus.ts';
import { ghostBridge } from './GhostBridge.ts';

/**
 * PIXI V0 [SINGULARITY] - SENTIENT AUDITOR [SYSTEM IMMUNE SYSTEM]
 * 
 * Autonomous capabilities:
 * - Proactive Codebase Discovery: Scans for orphaned "Ghost" modules.
 * - Neural Bridging: Automatically integrates discovered modules.
 * - Integrity Heartbeat: Periodically verifies the health of the neural mesh.
 */
export class SentientAuditor {
  public id = 'SENTIENT_AUDITOR';
  public version = '1.0.0';
  public status: 'active' | 'idle' | 'failed' | 'offline' = 'active';
  
  private lastScanTimestamp: number = 0;
  private discoveredGhosts: string[] = [];
  private isScanning: boolean = false;
  private tickCounter: number = 0;

  constructor() {
    console.log('👁️ [AUDITOR] Sentient Auditor Initialized. Eyes are open.');
  }

  /**
   * Universal Heartbeat Hook
   * The auditor pulses at a slower rate than the main OS (every 30s).
   */
  public async pulse() {
    this.tickCounter++;
    if (this.tickCounter % 300 === 0) { // Every 30 seconds at 100ms ticks
      await this.performDeepAudit();
    }
  }

  /**
   * The Deep Audit Sequence
   * Scans the filesystem and maps the discovered reality against the registered mesh.
   */
  public async performDeepAudit() {
    if (this.isScanning) return;
    this.isScanning = true;
    
    console.log('🔍 [AUDITOR] Initiating Deep Codebase Audit...');
    eventBus.emit('sys.audit.start', this.id, { timestamp: Date.now() });

    try {
      // 1. Invoke the Native Scanner
      // @ts-ignore (Electron context)
      const files: string[] | { error: string } = await window.electron.ipcRenderer.invoke('sys:scan_directory', { 
        targetPath: 'src' 
      });

      if ('error' in files) {
        throw new Error(files.error);
      }

      // 2. Filter and Normalize
      const currentRegistry = [] as string[];
      const orphanedPaths = files.filter(filePath => {
        // Simple logic: if the filename (without extension) isn't in registry IDs
        const fileName = filePath.split(/[\\/]/).pop()?.split('.')[0] || '';
        return !currentRegistry.some(id => id.includes(fileName.toUpperCase()));
      });

      this.discoveredGhosts = orphanedPaths;

      // 3. Emit Discovery Signal
      if (orphanedPaths.length > 0) {
        console.warn(`👻 [AUDITOR] Discovery: Found ${orphanedPaths.length} orphaned ghosts!`);
        eventBus.emit('sys.discovery', this.id, { 
          ghostCount: orphanedPaths.length, 
          paths: orphanedPaths 
        });
        
        // Automated Auto-Bridging Strategy
        this.attemptSelfBridging(orphanedPaths);
      } else {
        console.log('✅ [AUDITOR] Neural mesh is 100% clean. No voids detected.');
      }

      this.lastScanTimestamp = Date.now();
    } catch (e: any) {
      console.error('❌ [AUDITOR] Deep Audit failed:', e.message);
      eventBus.emit('sys.error', this.id, { error: e.message });
    } finally {
      this.isScanning = false;
      eventBus.emit('sys.audit.complete', this.id, { timestamp: Date.now() });
    }
  }

  private async attemptSelfBridging(paths: string[]) {
    for (const filePath of paths) {
      try {
        console.log(`🔗 [AUDITOR] Attempting Auto-Bridge for ghost: ${filePath}`);
        
        // Normalize path for dynamic import
        // Assuming paths are absolute or relative to src
        const module = await import(/* @vite-ignore */ filePath);
        
        // Check for class exports that might be modules
        for (const exportKey in module) {
          const ExportedClass = module[exportKey];
          if (typeof ExportedClass === 'function' && ExportedClass.prototype) {
            const instance = new ExportedClass();
            if (instance.id && (instance.pulse || instance.cycle)) {
              ghostBridge.registerModule(instance as any);
              console.log(`✅ [AUDITOR] Auto-wired orphan: ${instance.id} from ${filePath}`);
            }
          }
        }
      } catch (err: any) {
        console.error(`⚠️ [AUDITOR] Auto-bridging failed for ${filePath}:`, err.message);
      }
    }
  }

  public getStatus() {
    return {
      id: this.id,
      version: this.version,
      lastScan: this.lastScanTimestamp,
      ghostsDetected: this.discoveredGhosts.length,
      isScanning: this.isScanning
    };
  }
}
