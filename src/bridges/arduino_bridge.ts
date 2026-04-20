// PIXI V0 [SINGULARITY] Serial Arduino Bridge (TypeScript)
// Handles USB Microcontroller communication

// Note: Node.js only. Requires 'serialport' package for real hardware use.
// npm install serialport @serialport/list

import { SerialPort } from 'serialport';

export class ArduinoBridge {
  private baud: number;
  private connection: SerialPort | null = null;
  private port: string | null = null;

  constructor(baud = 115200) {
    this.baud = baud;
  }

  async autoDetectPort(): Promise<string | null> {
    const ports = await SerialPort.list();
    for (const p of ports) {
      if (
        p.manufacturer?.includes('Arduino') ||
        p.manufacturer?.includes('CH340') ||
        p.manufacturer?.includes('CP210x')
      ) {
        console.log(`[HARDWARE:SERIAL] Found device on ${p.path}`);
        this.port = p.path;
        return p.path;
      }
    }
    return null;
  }

  async connect(): Promise<boolean> {
    if (!this.port) await this.autoDetectPort();
    if (!this.port) {
      console.log('[HARDWARE:SERIAL] No device detected. Serial Bridge in reified Mode.');
      return false;
    }
    try {
      this.connection = new SerialPort({ path: this.port, baudRate: this.baud });
      await new Promise((res) => setTimeout(res, 2000)); // Wait for Arduino reset
      return true;
    } catch (e) {
      console.log(`[HARDWARE:SERIAL] Connection failed: ${e}`);
      return false;
    }
  }

  sendCommand(signalType: string, action: string, value: any): void {
    if (!this.connection) return;
    const command = `${signalType.toUpperCase()}:${action.toUpperCase()}:${value}\n`;
    this.connection.write(command, (err) => {
      if (err) {
        console.log(`[HARDWARE:SERIAL] Write failed: ${err}`);
      } else {
        console.log(`[HARDWARE:SERIAL] Sent: ${command.trim()}`);
      }
    });
  }
}

// Example usage (Node.js only):
// const bridge = new ArduinoBridge();
// await bridge.connect();
// bridge.sendCommand('LED', 'ON', 1);

