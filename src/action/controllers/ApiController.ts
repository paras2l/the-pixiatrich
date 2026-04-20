import axios from 'axios';
import { databaseManager } from '../../storage/database_manager.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] API Controller
 * 
 * Capability:
 * - Robust External Networking.
 * - Centralized Request Arbitration.
 */
export class ApiController {
  private isNode = typeof process !== 'undefined' && process.versions && process.versions.node !== undefined;

  /**
   * Universal Request Handler
   */
  public async request(options: { 
    method: 'GET' | 'POST' | 'PUT' | 'DELETE', 
    url: string, 
    data?: any, 
    headers?: any 
  }): Promise<any> {
    
    // API calls are typically allowed from any device, 
    // but we can relay if specific IP restrictions exist for the PC.
    try {
      console.log(`📡 [API] ${options.method} -> ${options.url}`);
      const response = await axios({
        method: options.method,
        url: options.url,
        data: options.data,
        headers: options.headers,
        timeout: 15000
      });
      return response.data;
    } catch (err: any) {
      console.error(`📡 [API] Request failed:`, err.message);
      throw err;
    }
  }

  /**
   * Specialized Relay for restricted APIs
   */
  public async relayRequest(options: any): Promise<boolean> {
    try {
      await databaseManager.queryGlobal(`
        insert into public.neural_task_relay (domain, action, params, source_device)
        values ('web', 'api_request', '${JSON.stringify(options)}', 'remote_nexus')
      `);
      return true;
    } catch (err) {
      return false;
    }
  }
}

export const apiController = new ApiController();
export default apiController;

