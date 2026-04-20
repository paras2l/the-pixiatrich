import { databaseManager } from '../../storage/database_manager.ts';
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Command Executor
 * 
 * Capability:
 * - Secure OS Shell Execution.
 * - Capture stdout/stderr results.
 */
export class CommandExecutor {
  private isNode = typeof process !== 'undefined' && process.versions && process.versions.node !== undefined;

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // Add import { eventBus } from '../../core/event_bus.ts';
    // eventBus.on('action:executing:shell', async (command: string) => {
    //   await this.run(command);
    // });
  }

  /**
   * Direct execute (merged from task_executor)
   */
  public async execute(command: string): Promise<{ success: boolean; output: string }> {
    if (!this.isNode) return this.relayCommand(command);

    console.log(`💻 [COMMAND] Executing: ${command}`);
    try {
      const { exec } = await import('child_process');
      return new Promise((resolve) => {
        exec(command, (err, stdout, stderr) => {
          if (err) {
            resolve({ success: false, output: stderr || err.message });
          } else {
            resolve({ success: true, output: stdout.trim() });
          }
        });
      });
    } catch (err: any) {
      return { success: false, output: String(err) };
    }
  }

  /**
   * Event-driven run (from task_executor)
   */
  public async run(command: string): Promise<void> {
    const result = await this.execute(command);
    eventBus.emit('action:result:shell', result.success ? 'success' : 'failure', { 
      command, 
      output: result.output 
    }, 'medium');
  }

  /**
   * Relay shell command to PC Anchor.
   */
  private async relayCommand(command: string): Promise<{ success: boolean; output: string }> {
    console.log(`📲 [COMMAND:RELAY] Queuing command for PC: ${command}`);
    try {
      await databaseManager.queryGlobal(`
        insert into public.neural_task_relay (domain, action, params, source_device)
        values ('os', 'exec', '${JSON.stringify({ command })}', 'remote_nexus')
      `);
      return { success: true, output: 'Task queued for PC execution.' };
    } catch (err) {
      return { success: false, output: `Relay failed: ${err}` };
    }
  }
}

export const commandExecutor = new CommandExecutor();
export default commandExecutor;

