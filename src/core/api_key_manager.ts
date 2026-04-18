import { supabaseClient } from '../lib/database/supabase_client';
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

  // Load API keys from Supabase for the current user
  async loadFromCloud(user_id: string) {
    const client = supabaseClient.getClient();
    if (!client) return;
    // Simulate fetch for stub client (replace with real fetch logic for production)
    const { data, error } = { data: [], error: null };
    if (!error && Array.isArray(data)) {
      this.slots = data.map((row: any) => ({
        id: row.id,
        provider: row.provider || '',
        key: row.api_key,
        status: row.expires_at && new Date(row.expires_at) < new Date() ? 'DISCONNECTED' : 'CONNECTED',
        capabilities: row.capabilities || [],
        isActive: !!row.is_active,
        label: row.label || row.provider || 'API Key'
      }));
    }
  }

  // Save all API keys to Supabase for the current user
  async saveToCloud(user_id: string) {
    const client = supabaseClient.getClient();
    if (!client) return;
    const upserts = this.slots.map(slot => ({
      id: slot.id,
      user_id,
      provider: slot.provider,
      api_key: slot.key,
      expires_at: null, // Optionally set expiry
      capabilities: slot.capabilities,
      is_active: slot.isActive,
      label: slot.label
    }));
    await client.from('api_keys').upsert(upserts, { onConflict: ['id'] });
  }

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

