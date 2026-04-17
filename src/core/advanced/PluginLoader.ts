/**
 * [PIXI] Dynamic Plugin Infrastructure
 */
export interface PluginDescriptor {
  plugin_id: string;
  name: string;
  version: string;
  module_name: string;
  file_path: string;
  loaded_at: string;
  status: "loaded" | "failed" | "unloaded";
  capabilities: string[];
  metadata: Record<string, any>;
}

export interface PluginLoadResult {
  plugin_id: string;
  success: boolean;
  message: string;
}

export class PluginLoader {
  private plugins: Map<string, PluginDescriptor> = new Map();
  private modules: Map<string, any> = new Map();

  constructor(private pluginDirectory: string = "./plugins") {}

  /**
   * Loads a plugin by name/path. 
   * In TypeScript environment, we typically use static registrations or dynamic imports.
   */
  public async loadModule(moduleName: string, moduleContent: any): Promise<PluginLoadResult> {
    const pluginId = `plugin:${moduleName.toLowerCase()}`;
    
    try {
      const descriptor = this.buildDescriptor(pluginId, moduleName, moduleContent);
      
      // Call 'register' if it exists
      if (typeof moduleContent.register === "function") {
        moduleContent.register();
        descriptor.metadata.registered_with_runtime = true;
      }

      this.plugins.set(pluginId, descriptor);
      this.modules.set(pluginId, moduleContent);

      return { plugin_id: pluginId, success: true, message: "loaded" };
    } catch (error: any) {
      return { plugin_id: pluginId, success: false, message: `load_error: ${error.message}` };
    }
  }

  public registerPlugin(name: string, capabilities: string[], metadata: Record<string, any> = {}): string {
    const id = `plugin:${name.toLowerCase().replace(/ /g, "_")}`;
    const descriptor: PluginDescriptor = {
      plugin_id: id,
      name,
      version: "1.0.0",
      module_name: name,
      file_path: "",
      loaded_at: new Date().toISOString(),
      status: "loaded",
      capabilities: capabilities.map(c => c.toLowerCase()),
      metadata
    };
    this.plugins.set(id, descriptor);
    return id;
  }

  public getPlugin(id: string): PluginDescriptor | undefined {
    return this.plugins.get(id);
  }

  public findByCapability(capability: string): PluginDescriptor[] {
    const c = capability.toLowerCase();
    return Array.from(this.plugins.values()).filter(p => p.capabilities.includes(c));
  }

  private buildDescriptor(id: string, name: string, module: any): PluginDescriptor {
    const meta = module.PLUGIN_META || {};
    return {
      plugin_id: id,
      name: meta.name || name,
      version: meta.version || "0.1.0",
      module_name: name,
      file_path: "",
      loaded_at: new Date().toISOString(),
      status: "loaded",
      capabilities: (meta.capabilities || []).map((c: string) => c.toLowerCase()),
      metadata: { docs: meta.docs || "" }
    };
  }
}
