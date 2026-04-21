/**
 * Sovereign Supabase Client [PIXI SOVEREIGN V7.0]
 * 
 * Reified with 100.00% Dependency Sovereignty.
 * Use native fetch for all cloud dispatches.
 */
export class SovereignSupabaseClient {
  private url: string = 'https://clcyjlonejqtluadlwgm.supabase.co';
  private key: string = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsY3lqbG9uZWpxdGx1YWRsd2dtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwOTE3NDUsImV4cCI6MjA4OTY2Nzc0NX0.47Bw4WxJpoGAO2slS9DxrYivHa63Ar9sBuh-WHtsrY0';

  public getClient() {
    if (!this.url || !this.key) {
      console.warn('[STORAGE:SUPABASE] Cloud credentials missing. Operating in Local Sovereignty Mode.');
      return null;
    }

    const dispatch = this.dispatch.bind(this);

    return {
      from: (table: string) => {
        const chain: any = {
          params: {} as Record<string, any>,
          upsert: async (data: any) => dispatch('POST', table, data),
          select: (columns: string = '*') => {
            // In a real client, columns would be used. 
            return chain;
          },
          eq: (field: string, value: any) => {
            chain.params[field] = value;
            return chain;
          },
          // Make the chain thenable so it can be awaited
          then: (onfulfilled?: (value: any) => any) => {
            return dispatch('GET', table, chain.params).then(onfulfilled);
          },
          single: async () => {
            // For single, we'd ideally tell dispatch to expect a single object
            return dispatch('GET', table, chain.params);
          }
        };
        return chain;
      },
      rpc: async (fn: string, params: any) => dispatch('POST', `rpc/${fn}`, params)
    };
  }

  private async dispatch(method: string, path: string, payload?: any) {
    const isRpc = path.startsWith('rpc/');
    const url = `${this.url}/rest/v1/${path}`;
    
    const headers: Record<string, string> = {
      'apikey': this.key,
      'Authorization': `Bearer ${this.key}`,
      'Content-Type': 'application/json',
    };

    if (method === 'POST' && !isRpc) {
      headers['Prefer'] = 'resolution=merge-duplicates';
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second window for slower links

    try {
      let fetchUrl = url;
      let options: RequestInit = {
        method,
        headers,
        signal: controller.signal
      };

      if (method === 'GET' && payload) {
        const query = new URLSearchParams();
        Object.entries(payload).forEach(([k, v]) => {
          query.append(k, `eq.${v}`);
        });
        fetchUrl += `?${query.toString()}`;
      } else if (payload) {
        options.body = JSON.stringify(payload);
      }

      console.log(`📡 [SOVEREIGN:CLOUD] Dispatching ${method} to ${fetchUrl}`);
      const response = await fetch(fetchUrl, options);
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ [SOVEREIGN:CLOUD] Error: ${response.status} ${errorText}`);
        return { data: null, error: errorText };
      }

      const data = response.status === 204 ? null : await response.json();
      return { data, error: null };
    } catch (error: any) {
      clearTimeout(timeoutId);
      const isTimeout = error.name === 'AbortError';
      const msg = isTimeout ? 'Network Timeout (8s)' : error.message;
      console.error(`❌ [SOVEREIGN:CLOUD] ${isTimeout ? '⌛' : '💥'} Error:`, msg);
      return { data: null, error: msg };
    }
  }
}

export const supabaseClient = new SovereignSupabaseClient();
export default supabaseClient;
