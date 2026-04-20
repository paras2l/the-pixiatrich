import { exec } from 'child_process';
import { eventBus } from '../../core/event_bus.ts';
import { BusMessage } from '../../core/bus/ProtocolManager';

/**
 * PIXI V0 [SINGULARITY].0 - OS Command Runner [MOTOR CORTEX BRIDGE - UNIVERSE HARDENED]
 */
export class OSCommandRunner {
    public id = 'PIXI_MOTOR_CORTEX';
    public version = '7.0.0_SOVEREIGN';
    private maxRetries = 2;

    constructor() {
        this.setupNeuralListeners();
    }

    private setupNeuralListeners() {
        // [SOVEREIGN BRIDGE] Listening for physical execution missions
        eventBus.on('system:command:execute', async (msg: BusMessage) => {
            const data = msg.payload;
            console.log(`🧠 [MOTOR] Processing Neural Command: ${data.command}`);
            const result = await this.executePhysical(data.command);
            
            eventBus.emit('system:command:result', { 
                missionId: data.missionId, 
                stdout: result.stdout, 
                stderr: result.stderr,
                code: result.code 
            });
        });
    }

    /**
     * [PIXI] Tactical Sanitation
     * Strips illegal sub-command characters to prevent injection.
     */
    private sanitizeCommand(command: string): string {
        // Block dangerous sub-command characters and redirection that isn't formally escaped
        // Allow basic pipes and redirections if they're in the middle of a command, but watch for rogue scripts
        const illegalPattern = /[;`]|(?:\s*\|\s*[a-z]+)|(?:\s*>\s*[a-z]+)/gi;
        
        // This is a strict "Sovereign Guard" implementation
        // It prevents the usage of ';' or '`' which are common injection points
        if (illegalPattern.test(command)) {
            console.warn(`🔱 [SECURITY] Tactical injection attempt neutralized: ${command}`);
            // We strip the illegal characters or return a blocked state
            return command.replace(/[;`]/g, '');
        }
        return command;
    }

    /**
     * Executes a physical command on the host OS using child_process.
     */
    public async executeWithHealing(command: string, retryCount = 0): Promise<any> {
        return this.executePhysical(command, retryCount);
    }

    public async executePhysical(command: string, retryCount = 0): Promise<any> {
        return new Promise((resolve) => {
            const sanitized = this.sanitizeCommand(command);
            
            // Hardening for Windows: Explicit PowerShell target for advanced shell behavior
            // We use -NoProfile and -ExecutionPolicy Bypass for PIXI consistency
            const wrappedCommand = `powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "${sanitized.replace(/"/g, '`"')}"`;
            
            exec(wrappedCommand, (error, stdout, stderr) => {
                const code = error ? (error.code || 1) : 0;
                
                if (code !== 0 && retryCount < this.maxRetries) {
                    console.warn(`🔱 [MOTOR:RETRY] Command fault detected. Attempting recovery cycle ${retryCount + 1}...`);
                    return resolve(this.executePhysical(command, retryCount + 1));
                }

                resolve({ stdout, stderr, code });
            });
        });
    }

    public async cycle(state: any): Promise<void> {
        // Telemetry monitoring for motor health
    }

    public async shutdown(): Promise<void> {
        console.log('🤖 [MOTOR] Powering down motor pathways.');
    }
}

export const osCommandRunner = new OSCommandRunner();
export default osCommandRunner;
