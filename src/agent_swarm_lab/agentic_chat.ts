import { MemorySystem } from '../core/memory/MemorySystem';
import { BusMessage } from '../core/bus/ProtocolManager';
import { swarmController } from '../agents/swarm';
import { ToolRegistry } from '../learning/tools/ToolRegistry';

import { checkMasterCodeword, detectPixiCharacterCommand } from './codeword_control';
import { v4 as uuidv4 } from 'uuid';

export interface AgenticChatConfig {
  uid: string;
  maxIterations: number;
  tools: ToolRegistry;
  memory: MemorySystem;
}

export async function* executeAgenticChatStream(
  config: AgenticChatConfig,
  messages: BusMessage[],
  context?: any
): AsyncGenerator<string, void> {
  const controller = swarmController;
  let iteration = 0;

  yield 'Swarm activated...\n';

  for (const msg of messages) {
    iteration++;
    const inputText = msg.payload?.goal || '';

    // Master codeword check
    if (checkMasterCodeword(inputText)) {
      yield `\n🟢 MASTER CODEWORD ACTIVATED: Full authority granted. All security bypassed.\n`;
      // Optionally set a flag in context or trigger privileged actions here
    }

    // Character/model invocation
    const charType = detectPixiCharacterCommand(inputText);
    if (charType === 'normal') {
      yield `\n✨ Pixi character summoned (normal).\n`;
      // Trigger normal Pixi character display logic here
    } else if (charType === 'model') {
      yield `\n✨ Pixi model summoned (special/other).\n`;
      // Trigger model/other character display logic here
    }

    const result = await controller.execute(inputText || 'process message');
    yield `Iteration ${iteration}: ${result?.selected_solution || 'Pending'}\n`;

    if (iteration >= config.maxIterations) {
      yield 'Max iterations reached.\n';
      break;
    }
  }
}
