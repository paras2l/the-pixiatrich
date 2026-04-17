// Device registry and capability tracking for PIXI UCI (TypeScript)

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

export class DeviceManager {
  private _devices: Record<string, DeviceProfile> = {};

  register_device(profile: DeviceProfile): DeviceProfile {
    this._devices[profile.device_id] = profile;
    return profile;
  }

  unregister_device(device_id: string): boolean {
    if (!(device_id in this._devices)) return false;
    delete this._devices[device_id];
    return true;
  }

  get_device(device_id: string): DeviceProfile | undefined {
    return this._devices[device_id];
  }

  list_devices(): DeviceProfile[] {
    return Object.values(this._devices);
  }
}

