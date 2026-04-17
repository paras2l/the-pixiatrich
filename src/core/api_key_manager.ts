/**
 * API Key Manager - Full implementation with required methods
 */
export interface ApiKeySlot {
  id: string;
  provider: string;
  key: string;
  status: 'CONNECTED' | 'DISCONNECTED';
  capabilities: string[];
  isActive: boolean;
  label: string;
}

export class ApiKeyManager {
  private slots: ApiKeySlot[] = [];

  getKey(key: string): string {
    const envKey = process.env[`PIXIE_${key.toUpperCase()}`];
    return envKey || '';
  }

  getSlots(): ApiKeySlot[] {
    return this.slots;
  }

  getBestKey(capability: string): string {
    const slot = this.slots.find(s => s.capabilities.includes(capability) && s.isActive);
    return slot ? slot.key : '';
  }

  updateSlot(id: string, updates: Partial<ApiKeySlot>): void {
    const index = this.slots.findIndex(s => s.id === id);
    if (index !== -1) {
      this.slots[index] = { ...this.slots[index], ...updates };
    }
  }

  addSlot(provider: string): void {
    this.slots.push({
      id: `slot_${Date.now()}`,
      provider,
      key: '',
      status: 'DISCONNECTED',
      capabilities: [],
      isActive: false,
      label: provider
    });
  }

  removeSlot(id: string): void {
    this.slots = this.slots.filter(s => s.id !== id);
  }
}

export const apiKeyManager = new ApiKeyManager();

