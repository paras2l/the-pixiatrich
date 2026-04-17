export interface BusModule {
  id: string;
  name: string;
  aliases: string[];
  capabilities: string[];
  status: 'active' | 'inactive' | 'degraded';
  metadata: Record<string, any>;
  joinedAt: string;
}

/**
 * [PIXI] Module Registry
 * 
 * Maintains a live catalog of all active PIXI subsystems, their capabilities,
 * and their routing aliases.
 */
export class ModuleRegistry {
  private modules: Map<string, BusModule> = new Map();
  private aliasMap: Map<string, string> = new Map();
  private capabilityMap: Map<string, Set<string>> = new Map();

  public registerModule(module: BusModule): void {
    this.modules.set(module.id, { ...module, joinedAt: new Date().toISOString() });
    
    // Index aliases
    for (const alias of module.aliases) {
      this.aliasMap.set(alias.toLowerCase(), module.id);
    }
    this.aliasMap.set(module.name.toLowerCase(), module.id);
    this.aliasMap.set(module.id.toLowerCase(), module.id);

    // Index capabilities
    for (const cap of module.capabilities) {
      const normalizedCap = cap.toLowerCase();
      if (!this.capabilityMap.has(normalizedCap)) {
        this.capabilityMap.set(normalizedCap, new Set());
      }
      this.capabilityMap.get(normalizedCap)!.add(module.id);
    }
  }

  public unregisterModule(moduleId: string): void {
    const module = this.modules.get(moduleId);
    if (!module) return;

    for (const alias of module.aliases) this.aliasMap.delete(alias.toLowerCase());
    this.aliasMap.delete(module.name.toLowerCase());
    this.aliasMap.delete(module.id.toLowerCase());

    for (const cap of module.capabilities) {
      const normalizedCap = cap.toLowerCase();
      this.capabilityMap.get(normalizedCap)?.delete(moduleId);
    }

    this.modules.delete(moduleId);
  }

  public resolveModule(query: string): BusModule | undefined {
    const id = this.aliasMap.get(query.toLowerCase());
    return id ? this.modules.get(id) : undefined;
  }

  public findByCapability(capability: string): BusModule[] {
    const ids = this.capabilityMap.get(capability.toLowerCase());
    if (!ids) return [];
    return Array.from(ids)
      .map(id => this.modules.get(id))
      .filter((m): m is BusModule => !!m);
  }

  public getAllInternalModules(): BusModule[] {
    return Array.from(this.modules.values());
  }

  public updateStatus(moduleId: string, status: BusModule['status']): void {
    const mod = this.modules.get(moduleId);
    if (mod) mod.status = status;
  }
}

