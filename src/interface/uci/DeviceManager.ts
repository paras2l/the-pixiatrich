import { SovereignMemory } from '../../core/memory/SovereignMemory';

export type DeviceKind = 'desktop' | 'mobile' | 'web' | 'api';
export type DeviceStatus = 'online' | 'offline' | 'sleep' | 'busy';

export interface DeviceProfile {
  device_id: string;
  name: string;
  device_kind: DeviceKind;
  status: DeviceStatus;
  capabilities: string[];
  metadata: Record<string, any>;
  last_seen_at: string;
}

/**
 * Registry for devices PIXI can target via the Unified Command Interface.
 */
export class DeviceManager {
  private devices: Map<string, DeviceProfile> = new Map();

  constructor(private memory?: SovereignMemory) {
    this.seedDefaults();
  }

  public registerDevice(params: {
    device_id: string;
    name: string;
    device_kind: DeviceKind;
    status?: DeviceStatus;
    capabilities?: string[];
    metadata?: Record<string, any>;
  }): DeviceProfile {
    const profile: DeviceProfile = {
      device_id: params.device_id,
      name: params.name,
      device_kind: params.device_kind,
      status: params.status || 'online',
      capabilities: Array.from(new Set((params.capabilities || []).map(c => c.toLowerCase().trim()))).sort(),
      metadata: params.metadata || {},
      last_seen_at: new Date().toISOString()
    };
    this.devices.set(profile.device_id, profile);
    this.persist();
    return profile;
  }

  public unregisterDevice(deviceId: string): boolean {
    if (!this.devices.has(deviceId)) return false;
    this.devices.delete(deviceId);
    this.persist();
    return true;
  }

  public listDevices(options?: { includeOffline?: boolean }): DeviceProfile[] {
    const rows = Array.from(this.devices.values());
    const filtered = options?.includeOffline === false 
      ? rows.filter(r => r.status === 'online') 
      : rows;
    
    return filtered.sort((a, b) => {
      if (a.device_kind !== b.device_kind) return a.device_kind.localeCompare(b.device_kind);
      return a.name.localeCompare(b.name);
    });
  }

  public getDevice(deviceId: string): DeviceProfile | undefined {
    return this.devices.get(deviceId);
  }

  public resolveDevice(target?: string, options?: { preferredKind?: DeviceKind }): DeviceProfile | undefined {
    if (target) {
      const direct = this.devices.get(target);
      if (direct) return direct;

      const normalized = target.toLowerCase().trim();
      for (const row of this.devices.values()) {
        const haystack = `${row.device_id} ${row.name} ${row.capabilities.join(' ')}`.toLowerCase();
        if (haystack.includes(normalized)) return row;
      }
    }

    if (options?.preferredKind) {
      const online = this.listDevices({ includeOffline: false });
      const best = online.find(r => r.device_kind === options.preferredKind);
      if (best) return best;
    }

    return this.getDefaultDevice(options?.preferredKind);
  }

  public getDefaultDevice(kind?: DeviceKind): DeviceProfile | undefined {
    const online = this.listDevices({ includeOffline: false });
    if (kind) {
      const match = online.find(r => r.device_kind === kind);
      if (match) return match;
    }
    return online[0] || Array.from(this.devices.values())[0];
  }

  public getBestDevice(kind?: DeviceKind | string): DeviceProfile | undefined {
    if (['desktop', 'mobile', 'web', 'api'].includes(kind as string)) {
      return this.getDefaultDevice(kind as DeviceKind);
    }
    return this.getDefaultDevice();
  }

  public markSeen(deviceId: string, status?: DeviceStatus): void {
    const device = this.devices.get(deviceId);
    if (!device) return;
    device.last_seen_at = new Date().toISOString();
    if (status) device.status = status;
    this.persist();
  }

  public describe(): Record<string, any> {
    return {
      count: this.devices.size,
      devices: this.listDevices().map(row => ({
        device_id: row.device_id,
        name: row.name,
        kind: row.device_kind,
        status: row.status,
        capabilities: row.capabilities,
        last_seen_at: row.last_seen_at
      }))
    };
  }

  private seedDefaults(): void {
    this.registerDevice({
      device_id: 'desktop-local',
      name: 'Desktop Local',
      device_kind: 'desktop',
      capabilities: ['browser', 'file_system', 'keyboard', 'mouse', 'automation'],
      metadata: { default: true }
    });
    this.registerDevice({
      device_id: 'mobile-local',
      name: 'Mobile Local',
      device_kind: 'mobile',
      capabilities: ['touch', 'notifications', 'messaging']
    });
    this.registerDevice({
      device_id: 'web-session',
      name: 'Web Session',
      device_kind: 'web',
      capabilities: ['browser', 'tabs', 'forms', 'api']
    });
    this.registerDevice({
      device_id: 'api-gateway',
      name: 'API Gateway',
      device_kind: 'api',
      capabilities: ['rest', 'graphql', 'webhook', 'automation']
    });
  }

  private persist(): void {
    if (!this.memory) return;
    const payload = this.describe();
    this.memory.remember('uci:devices', payload, ['uci', 'devices']);
  }
}
