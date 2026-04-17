// @ts-nocheck
import { exec } from 'child_process';
import { promisify } from 'util';
import { eventBus } from '../../core/event_bus.ts';

const execAsync = promisify(exec);

/**
 * PIXI V2 Command Executor (Shell Hands)
 * 
 * Synthesized from:
 * - OpenClaw (Capture & Log logic)
 * - Microsoft PIXI (Self-rereifying errors)
 * 
 * This module runs shell commands. It is used for file management, 
 * app launching, and system queries.
 */

export class CommandExecutor {
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // Listen for events from the Orchestrator
    eventBus.on('action:executing:shell', async (command: string) => {
      await this.run(command);
    });
  }

  /**
   * Executes a command in the system shell.
   */
  public async run(command: string): Promise<void> {
    console.log(`[HANDS:SHELL] Executing: ${command}`);

    try {
      const { stdout, stderr } = await execAsync(command);
      
      if (stderr) {
         console.warn(`[HANDS:SHELL] Stderr: ${stderr}`);
      }

      eventBus.emit('action:result:shell', 'success', { 
        command, 
        output: stdout.trim(), 
        error: stderr 
      }, 'medium');

    } catch (err: any) {
      console.error(`[HANDS:SHELL] Failed: ${err.message}`);
      eventBus.emit('action:result:shell', 'failure', { 
        command, 
        error: err.message 
      }, 'high');
    }
  }
}

export const commandExecutor = new CommandExecutor();

