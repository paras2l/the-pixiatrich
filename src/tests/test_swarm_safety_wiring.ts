import { SwarmController } from '../agents/swarm/SwarmController.ts';
import { TaskDivider } from '../agents/swarm/TaskDivider.ts';
import { AgentSpawner } from '../agents/swarm/AgentSpawner.ts';
import { AgentExecutor } from '../agents/swarm/AgentExecutor.ts';
import { ResultCollector } from '../agents/swarm/ResultCollector.ts';
import { ConsensusEngine } from '../agents/swarm/ConsensusEngine.ts';
import { SwarmMemory } from '../agents/swarm/SwarmMemory.ts';
import { eventBus } from '../core/event_bus.ts';

/**
 * [TEST] Swarm Safety & Bus Wiring
 */
async function testSwarmGaps() {
    console.log('🧪 Starting Swarm Gap Verification...');

    // reifieds
    const memory = { recordArtifact: async () => {}, recordRun: async () => {} } as any;
    const divider = { divide: () => ({ tasks: [] }) } as any;
    const spawner = { spawn: () => [] } as any;
    const executor = { execute: () => ({ executions: [], budget: {} }) } as any;
    const collector = { collect: () => ({ results: [] }) } as any;
    const consensus = { decide: () => ({ score: 0.9, confidence: 0.9, selected_candidate: 'test' }) } as any;

    const controller = new SwarmController(divider, spawner, executor, collector, consensus, memory, {
        max_swarm_depth: 1, // Strict recursion limit
        max_runs_per_hour: 5
    });

    // 1. Verify Bus Wiring
    console.log('📡 Testing Bus Trigger...');
    let runStarted = false;
    eventBus.on('swarm:run_started', () => { runStarted = true; });

    eventBus.emit('swarm:run', { problem: 'test problem' });

    // Give it a micro-tick
    await new Promise(r => setTimeout(r, 10));

    if (runStarted) {
        console.log('✅ Bus Trigger: SUCCESS');
    } else {
        console.error('❌ Bus Trigger: FAILED');
    }

    // 2. Verify Recursion Guard
    console.log('🛡️ Testing Recursion Guard...');
    // Manually set depth to max
    (controller as any).activeDepth = 1;

    const result = await controller.execute('recursive problem');

    if (result === null) {
        console.log('✅ Recursion Guard: SUCCESS (Blocked nested run)');
    } else {
        console.error('❌ Recursion Guard: FAILED (Allowed nested run)');
    }

    console.log('🧪 Swarm Gap Verification Complete.');
}

testSwarmGaps().catch(console.error);
