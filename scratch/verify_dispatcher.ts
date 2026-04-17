// @ts-nocheck
import { agentManager } from '../src/agents/agent_manager.ts';
import { taskQueue } from '../src/workspace/task_queue.ts';
import { taskDispatcher } from '../src/workspace/task_dispatcher.ts';
import { eventBus as MasterEventBus } from '../src/core/event_bus.ts';

async function verifyDispatcher() {
  console.log('--- STARTING TASK DISPATCHER VERIFICATION ---');

  // 1. Listen for the dispatch event
  MasterEventBus.on('task:dispatched', (payload: any) => {
    console.log(`[VERIFY] SUCCESS: Task ${payload.taskId} dispatched to Agent ${payload.agentId}`);
  });

  // 2. Register a mock agent
  agentManager.register({
    id: 'agent_research_01',
    type: 'research',
    capabilities: ['research', 'web_search'],
    specializationScore: 0.95
  });

  // 3. Add a task to the queue
  console.log('[VERIFY] Adding task: "Research AI Trends"');
  taskQueue.add({
    type: 'research',
    label: 'Research AI Trends',
    priority: 'high',
    payload: { topic: 'Autonomous Agents' }
  });

  // 4. Force wait or process
  // In the real system, the listener in TaskDispatcher triggers this automatically.
  // We'll give it a tiny moment to process.
  setTimeout(() => {
    const task = taskQueue.getAll()[0];
    if (task.status === 'dispatched' && task.assignedTo === 'agent_research_01') {
      console.log('--- VERIFICATION COMPLETE: ALL SYSTEMS NOMINAL ---');
    } else {
      console.error('--- VERIFICATION FAILED: Task not dispatched correctly ---', task);
    }
  }, 100);
}

verifyDispatcher().catch(console.error);
