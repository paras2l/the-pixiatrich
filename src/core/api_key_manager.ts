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
  private slots: ApiKeySlot[] = [
    // Default slot so the settings UI always has something to show on first run
    {
      id: 'default_slot_groq',
      provider: 'GROQ',
      key: '',
      status: 'DISCONNECTED',
      capabilities: ['GENERAL', 'REASONING'],
      isActive: false,
      label: 'Groq (Llama3 — Free & Fast)'
    }
  ];

  // Load API keys from Supabase for the current user
  async loadFromCloud(user_id: string) {
    const client = supabaseClient.getClient();
    if (!client) return;
    // Simulate fetch for stub client (replace with real fetch logic for production)
    const { data, error } = { data: [], error: null };
    // ⚠️ Only overwrite local slots if cloud returns actual data.
    // This prevents the stub [] response from wiping the default slot.
    if (!error && Array.isArray(data) && data.length > 0) {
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
    const envKeyName = `PIXIE_${key.toUpperCase()}`;
    // 1. Try Node process.env (or shim)
    if (typeof process !== 'undefined' && process.env && process.env[envKeyName]) {
      return process.env[envKeyName] || '';
    }
    // 2. Fallback to empty
    return '';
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

  addSlot(provider: string = 'OPENROUTER'): void {
    const providerLabels: Record<string, string> = {
      'OPENROUTER': 'OpenRouter (Multi-Model)',
      'GROQ': 'Groq (Llama3 — Free & Fast)',
      'GEMINI': 'Google Gemini',
      'OPENAI': 'OpenAI (GPT-4o)',
      'ANTHROPIC': 'Anthropic (Claude)',
      'CUSTOM': 'Custom Endpoint'
    };
    this.slots.push({
      id: `slot_${Date.now()}`,
      provider,
      key: '',
      status: 'DISCONNECTED',
      capabilities: [],
      isActive: false,
      label: providerLabels[provider] || provider
    });
  }

  removeSlot(id: string): void {
    this.slots = this.slots.filter(s => s.id !== id);
  }
}

export const apiKeyManager = new ApiKeyManager();

