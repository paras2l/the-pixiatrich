import { eventBus } from '../../core/event_bus.ts';
import { databaseManager } from '../../storage/database_manager.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Universal Arduino Serial Bridge
 * 
 * Capability:
 * - Auto-detects USB Microcontrollers (Arduino, CH340, CP210x).
 * - Implements the Unified Hardware Protocol: TYPE:ACTION:VALUE\n
 * - Symmetric Relay: Automatically offloads to the PC Anchor if running on Mobile.
 */
export class ArduinoBridge {
  private port: any = null;
  private baudRate: number = 115200;
  private isConnected: boolean = false;
  private isNode: boolean = typeof process !== 'undefined' && process.versions && process.versions.node !== undefined;

  constructor() {
    this.init();
  }

  private async init() {
    console.log(`🔌 [HARDWARE:SERIAL] Resetting Bridge... (Environment: ${this.isNode ? 'Node/Anchor' : 'Web/Relay'})`);
    if (this.isNode) {
      await this.tryLocalConnect();
    }
  }

  /**
   * Attempts to find and connect to a local COM/Serial port if on Desktop.
   */
  private async tryLocalConnect() {
    try {
      // Dynamic import to prevent browser-side crashes
      const { SerialPort } = await import('serialport');
      
      const ports = await SerialPort.list();
      const target = ports.find(p => 
        p.manufacturer?.includes('Arduino') || 
        p.friendlyName?.includes('CH340') || 
        p.friendlyName?.includes('CP210x') ||
        p.pnpId?.includes('USB')
      );

      if (target) {
        console.log(`🔌 [HARDWARE:SERIAL] Target found on ${target.path}. Engaging...`);
        this.port = new SerialPort({
          path: target.path,
          baudRate: this.baudRate,
          autoOpen: false
        });

        this.port.open((err: any) => {
          if (err) {
            console.error(`🔌 [HARDWARE:SERIAL] Open failed:`, err.message);
            return;
          }
          
          // Wait for Arduino auto-reset (mirrors PIXI's time.sleep(2))
          setTimeout(() => {
            this.isConnected = true;
            console.log(`🔌 [HARDWARE:SERIAL] Connection Secure and Ready.`);
          }, 2000);
        });
      } else {
        console.warn(`🔌 [HARDWARE:SERIAL] No hardware detected. Entering Cloud-Relay mode.`);
      }
    } catch (err) {
      console.error(`🔌 [HARDWARE:SERIAL] SerialPort logic failed:`, err);
    }
  }

  /**
   * Universal Signal Dispatcher
   * Routes to local hardware on PC, or Cloud Relay on Mobile.
   */
  public async sendSignal(type: string, action: string, value: string | number = ''): Promise<boolean> {
    const command = `${type.toUpperCase()}:${action.toUpperCase()}:${value}\n`;

    // 1. Local Execution (PC Anchor Mode)
    if (this.isConnected && this.port) {
      return new Promise((resolve) => {
        this.port.write(command, (err: any) => {
          if (err) {
            console.error(`🔌 [HARDWARE:SERIAL] Dispatch error:`, err.message);
            resolve(false);
          } else {
            console.log(`🔌 [HARDWARE:SERIAL] Local Out -> ${command.trim()}`);
            resolve(true);
          }
        });
      });
    }

    // 2. Cloud Relay (Mobile/Remote Mode)
    console.log(`🔌 [HARDWARE:RELAY] Offloading to cloud: ${command.trim()}`);
    try {
      await databaseManager.queryGlobal(`
        insert into public.neural_task_relay (domain, action, params, source_device)
        values ('hardware', 'signal', '${JSON.stringify({ type, action, value })}', 'remote_nexus')
      `);
      return true;
    } catch (err) {
      console.error(`🔌 [HARDWARE:RELAY] Cloud dispatch failed:`, err);
      return false;
    }
  }

  public getStatus() {
    return {
      connected: this.isConnected,
      mode: this.isNode ? 'Anchor' : 'Relay',
      port: this.port?.path || 'none'
    };
  }
}

export const arduinoBridge = new ArduinoBridge();
export default arduinoBridge;

