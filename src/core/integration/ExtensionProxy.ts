import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { eventBus } from '../event_bus.ts';

/**
 * Extension Metadata and Configuration
 */
export interface ExtensionManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  commands: string[];
  enabled?: boolean;
  wake_words?: string[];
  author?: string;
  integrity?: string;
  actions_file?: string;
}

export type ExtensionHandler = (prefix: string, args: string) => Promise<any>;

export interface Extension {
  manifest: ExtensionManifest;
  handler: ExtensionHandler;
}

/**
 * [PIXI] Extension Proxy
 * 
 * Ported from extension_core.py.
 * Bridges external capabilities (Plugins) into the core Brain Loop.
 */
export class ExtensionProxy {
  private extensions: Map<string, Extension> = new Map();
  private commandIndex: Map<string, string> = new Map(); // prefix -> extension_id
  private wakeWordIndex: Map<string, string> = new Map(); // wake_word -> extension_id
  
  private extensionsDir: string;

  constructor() {
    // Standardized PIXI extension path
    this.extensionsDir = path.resolve(process.cwd(), 'extensions');
    if (!fs.existsSync(this.extensionsDir)) {
      fs.mkdirSync(this.extensionsDir, { recursive: true });
    }
  }

  /**
   * Registers a pre-instantiated extension.
   */
  public register(extension: Extension): void {
    const { manifest } = extension;
    if (manifest.enabled === false) return;

    this.extensions.set(manifest.id, extension);
    
    manifest.commands.forEach(cmd => {
      this.commandIndex.set(cmd.toLowerCase(), manifest.id);
    });
            
    manifest.wake_words?.forEach(ww => {
      this.wakeWordIndex.set(ww.toLowerCase(), manifest.id);
    });
            
    console.log(`[EXTENSIONS] ✅ PIXI Registered: ${manifest.name} [${manifest.commands.join(', ')}]`);
  }

  /**
   * Discovers and loads extensions from the 'extensions/' folder.
   */
  public async discover(): Promise<number> {
    if (!fs.existsSync(this.extensionsDir)) return 0;
            
    const entries = fs.readdirSync(this.extensionsDir, { withFileTypes: true });
    let loadedCount = 0;

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const success = await this.loadFromPath(path.join(this.extensionsDir, entry.name));
        if (success) loadedCount++;
      }
    }
    return loadedCount;
  }

  /**
   * Routes a command to the appropriate extension based on prefix matching.
   */
  public async route(fullCommand: string): Promise<{ handled: boolean; extension_id?: string; output?: any; error?: string }> {
    const lowerCmd = fullCommand.toLowerCase();
    
    // Sort prefixes by length descending for maximal specificity
    const sortedPrefixes = Array.from(this.commandIndex.keys()).sort((a, b) => b.length - a.length);
    
    for (const prefix of sortedPrefixes) {
      if (lowerCmd.startsWith(prefix)) {
        const extId = this.commandIndex.get(prefix)!;
        const ext = this.extensions.get(extId);
        if (!ext) continue;
        
        const args = fullCommand.slice(prefix.length).trim();
        
        try {
          const output = await ext.handler(prefix, args);
          return { handled: true, extension_id: extId, output };
        } catch (e: any) {
          console.error(`[EXTENSIONS] Handler Error [${extId}]:`, e);
          return { handled: true, extension_id: extId, error: e.message || String(e) };
        }
      }
    }
                    
    return { handled: false };
  }

  private async loadFromPath(extPath: string): Promise<boolean> {
    const manifestPath = path.join(extPath, 'manifest.json');
    if (!fs.existsSync(manifestPath)) return false;
            
    try {
      const manifest: ExtensionManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      
      // Safety: Integrity Verification (SHA-256)
      if (manifest.integrity) {
        const actionsFile = manifest.actions_file || 'actions.json';
        const actionsPath = path.join(extPath, actionsFile);
        if (!fs.existsSync(actionsPath)) {
          console.warn(`[EXTENSIONS] Required actions file missing for ${manifest.id}`);
          return false;
        }
        
        const content = fs.readFileSync(actionsPath, 'utf-8');
        const actualHash = crypto.createHash('sha256').update(content).digest('hex');
        
        if (actualHash !== manifest.integrity) {
          console.error(`[EXTENSIONS] 🔥 INTEGRITY VIOLATION: ${manifest.id}. Expected ${manifest.integrity}, got ${actualHash}`);
          return false;
        }
        
        // Declarative implementation (Legacy Parity)
        const actions = JSON.parse(content);
        const declarativeHandler: ExtensionHandler = async (prefix, args) => {
          const rawAction = actions[prefix];
          if (!rawAction) return `No handler registered for: ${prefix}`;
          return String(rawAction).replace('{args}', args);
        };
        
        this.register({ manifest, handler: declarativeHandler });
        return true;
      }

      // Hard-coded logic extensions could be loaded here via dynamic import if needed
      // For now, we support the declarative style for parity.
      
    } catch (e) {
      console.error(`[EXTENSIONS] Error loading ${extPath}:`, e);
    }
            
    return false;
  }
}

export const extensionProxy = new ExtensionProxy();
export default extensionProxy;
