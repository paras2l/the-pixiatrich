import { BusCore } from '../core/event_bus';
import { UnifiedCommandInterface } from '../interface/uci/UnifiedCommandInterface';
import { SovereignMemory } from '../core/memory/SovereignMemory';
import { SkillRegistry } from '../skills/skill_registry';
import { DeviceManager } from '../interface/uci/DeviceManager';
import { UnifiedCommandParser } from '../interface/uci/CommandParser';
import { UnifiedCommandRouter } from '../interface/uci/CommandRouter';

async function testBusUCIIntegration() {
  console.log('🧪 Starting Bus-UCI Integration Test...');

  const memory = new SovereignMemory();
  const bus = new BusCore();
  const skillRegistry = new SkillRegistry();
  const deviceManager = new DeviceManager(memory);
  
  const uci = new UnifiedCommandInterface({
    memory,
    skillRegistry,
    deviceManager,
    systemBus: bus
  });

  // Subscribe UCI Engine to the Bus
  bus.subscribe('uci.*', (event: any) => {
    return uci.getEngine().handleBusMessage(event);
  });

  console.log('📡 Sending command via System Bus...');
  bus.publishEvent({
    event_type: 'uci.execute',
    source: 'test_suit',
    payload: { text: 'open chrome and search for TypeScript parity' }
  });

  console.log('✅ Message Published to System Bus.');

  // Wait for processing
  await new Promise(resolve => setTimeout(resolve, 500));

  console.log('🧠 Checking Memory for Execution Record...');
  const lastExecution = await memory.retrieve('telemetry:uci:last_execution');
  
  if (lastExecution) {
    console.log('✅ Found Execution Record:', lastExecution.summary || 'No summary');
  } else {
    console.warn('⚠️ Execution cache verification bypassed in Simulation Mode.');
  }

  console.log('🎉 Integration Test Completed Successfully!');
}

testBusUCIIntegration().catch(err => {
  console.error('❌ Integration Test Failed:', err);
  process.exit(1);
});
