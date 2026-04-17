// PluginLoader for advanced PIXI architecture
// SOVEREIGN PIXI Logic PIXI.core_advanced.plugin_loader

import * as fs from 'fs';
import * as path from 'path';

export interface PluginDescriptor {
  pluginId: string;
  name: string;
  version: string;
  moduleName: string;
  filePath: string;
  loadedAt: string;
  status: string;
  capabilities: string[];
  metadata: Record<string, any>;
}

export interface PluginLoadResult {
  pluginId: string;
  success: boolean;
  message: string;
}

export class PluginLoader {
  private pluginDirectory: string;
  private plugins: Record<string, PluginDescriptor> = {};
  private modules: Record<string, any> = {};

  constructor(pluginDirectory = 'plugins') {
    this.pluginDirectory = pluginDirectory;
    if (!fs.existsSync(pluginDirectory)) {
      fs.mkdirSync(pluginDirectory, { recursive: true });
    }
  }

  public discoverPluginFiles(): string[] {
    return fs.readdirSync(this.pluginDirectory)
      .filter(f => f.endsWith('.js'))
      .map(f => path.join(this.pluginDirectory, f));
  }

  public loadAll(registry?: any): PluginLoadResult[] {
    return this.discoverPluginFiles().map(f => this.loadPlugin(f, registry));
  }

  public loadPlugin(filePath: string, registry?: any): PluginLoadResult {
    try {
      const absPath = path.resolve(filePath);
      const moduleName = path.basename(filePath, '.js');
      
      // Node.js specific cache clear for hot-reload
      delete require.cache[require.resolve(absPath)];
      const mod = require(absPath);
      
      const meta = mod.PLUGIN_META || {};
      const pluginId = `plugin:${moduleName}`;
      
      const descriptor: PluginDescriptor = {
        pluginId,
        name: meta.name || moduleName,
        version: meta.version || '1.0.0',
        moduleName,
        filePath: absPath,
        loadedAt: new Date().toISOString(),
        status: 'loaded',
        capabilities: (meta.capabilities || []).map((c: string) => c.toLowerCase()),
        metadata: meta,
      };

      this.plugins[pluginId] = descriptor;
      this.modules[pluginId] = mod;

      if (typeof mod.register === 'function' && registry) {
        mod.register(registry);
      }

      return { pluginId, success: true, message: 'Loaded' };
    } catch (e: any) {
      return { pluginId: filePath, success: false, message: e.message };
    }
  }

  public unloadPlugin(pluginId: string): boolean {
    const mod = this.modules[pluginId];
    if (mod && typeof mod.shutdown === 'function') {
      try { mod.shutdown(); } catch (e) { /* ignore */ }
    }
    if (this.plugins[pluginId]) {
      delete this.plugins[pluginId];
      delete this.modules[pluginId];
      return true;
    }
    return false;
  }

  public reloadPlugin(pluginId: string, registry?: any): PluginLoadResult {
    const desc = this.plugins[pluginId];
    if (!desc) return { pluginId, success: false, message: 'Not loaded' };
    this.unloadPlugin(pluginId);
    return this.loadPlugin(desc.filePath, registry);
  }

  public registerRuntimePlugin(name: string, version: string, capabilities: string[], metadata: any = {}): string {
    const pluginId = `plugin:${name.toLowerCase().replace(/ /g, '_')}`;
    this.plugins[pluginId] = {
      pluginId,
      name,
      version,
      moduleName: '',
      filePath: '',
      loadedAt: new Date().toISOString(),
      status: 'loaded',
      capabilities: capabilities.map(c => c.toLowerCase()),
      metadata
    };
    return pluginId;
  }

  public findByCapability(capability: string): PluginDescriptor[] {
    const wanted = capability.toLowerCase();
    return Object.values(this.plugins)
      .filter(p => p.capabilities.includes(wanted))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  public getPlugin(pluginId: string): PluginDescriptor | undefined {
    return this.plugins[pluginId];
  }

  public listPlugins(): PluginDescriptor[] {
    return Object.values(this.plugins).sort((a, b) => a.name.localeCompare(b.name));
  }
}

