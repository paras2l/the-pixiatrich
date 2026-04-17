import { sovereignAutonomy } from '../core/autonomy/SovereignAutonomy.ts';
import { sovereignMemory } from '../core/memory/SovereignMemory.ts';

async function verifyAutonomy() {
  console.log('🧪 Starting PIXI Autonomy Subsystem Verification...\n');

  // 1. Unified Capability Verification
  console.log('--- 1. Unified Capability Scan ---');
  const capability = await sovereignAutonomy.analyzeCapability('research');
  if (capability > 0) {
    console.log(`✅ Success: Autonomy Engine reported capability score: ${capability}`);
  }

  // 2. Initiative & Memory-Based Prediction
  console.log('\n--- 2. Initiative & Memory Prediction ---');
  // Seed a memory for prediction
  await sovereignMemory.remember('habit:research', 'User often researches trading indicators in Chrome.', ['habit']);

  const context = {
    current_application: 'browser',
    user_activity: 'research',
    time_of_day: 'morning'
  };

  const predictions = await sovereignAutonomy.predict(context);
  console.log(`Context: Chrome/Research -> Path: ${predictions.pathId}`);
  if (predictions.confidence > 0.9) {
    console.log('✅ Success: High-fidelity forecasting active.');
  }

  // 3. Improvement Cycle Wiring
  console.log('\n--- 3. Self-Improvement Cycle Wiring ---');
  try {
    await sovereignAutonomy.refineSkills();
    console.log(`✅ Success: Improvement cycle dispatched.`);
  } catch (e: any) {
    console.error(`❌ Failure: ${e.message}`);
  }

  console.log('\n✨ [PIXI] Autonomy Verification Complete.');
}

verifyAutonomy().catch(console.error);
