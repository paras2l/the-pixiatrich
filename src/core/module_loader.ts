// @ts-nocheck
import * as fs from 'fs';
import * as path from 'path';
import { systemRegistry, SystemSkill } from './system_registry.ts';
import { eventBus } from './event_bus.ts';

/**
 * Sovereign Module Loader: The Dynamic Linker
 * 
 * Logic Synthesis:
 * - N.E.K.O (Hot-reloading/Runtime injection)
 * - Auto-GPT (Tool discovery logic)
 */

export class PixiModuleLoader {
  private implantsDir: string;

  constructor() {
    this.implantsDir = path.resolve(__dirname, '../implants');
  }

  /**
   * Scan and load all implants into the system registry
   */
  public async syncImplants(): Promise<void> {
    console.log('[CORE:LOADER] Synchronizing implants...');
    
    if (!fs.existsSync(this.implantsDir)) {
      console.warn('[CORE:LOADER] Implants directory not found.');
      return;
    }

    const files = fs.readdirSync(this.implantsDir)
      .filter(f => (f.endsWith('') || f.endsWith('.js')) && !f.startsWith('.'));

    for (const file of files) {
      await this.loadImplant(file);
    }
  }

  /**
   * Dynamically import and register a specific implant file
   */
  public async loadImplant(filename: string): Promise<boolean> {
    try {
      const fullPath = path.join(this.implantsDir, filename);
      const moduleUrl = `file://${fullPath}`;
      
      console.log(`[CORE:LOADER] Hot-dropping module: ${filename}...`);
      
      // Dynamic import (Note: in local TS environments this may require --transpile-only or esm support)
      const module = await import(moduleUrl);
      
      if (module.default && typeof module.default === 'object') {
        const skill = module.default as SystemSkill;
        skill.isHotDropped = true;
        systemRegistry.registerSkill(skill);
        
        eventBus.emit('system:loader:implant_active', 'core:loader', { 
          id: skill.id, 
          path: filename 
        }, 'medium');
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error(`[CORE:LOADER] Failed to load implant ${filename}:`, error);
      return false;
    }
  }
}

export const moduleLoader = new PixiModuleLoader();
export default moduleLoader;
