import { AgentContract } from '../core/contracts/AgentContract.ts';
import { MemoryContract } from '../core/contracts/MemoryContract.ts';
import { TaskContract } from '../core/contracts/TaskContract.ts';

async function runTests() {
  console.log("--- STARTING CONTRACT ENFORCEMENT TESTS ---");

  // 1. Agent Contract Test
  console.log("\n[TEST] AgentContract - Valid Payload");
  const validAgent = {
    task_id: "task-123",
    agent_id: "agent-007",
    success: true,
    output_summary: "Task completed successfully",
    completed_at: new Date().toISOString()
  };
  try {
    AgentContract.enforce(validAgent);
    console.log("✅ AgentContract: Valid payload accepted.");
  } catch (e) {
    console.log("❌ AgentContract: Valid payload REJECTED.", e.message);
  }

  console.log("\n[TEST] AgentContract - Invalid Payload (Missing field)");
  const invalidAgent = {
    agent_id: "agent-007",
    success: true
  };
  try {
    AgentContract.enforce(invalidAgent);
    console.log("❌ AgentContract: Invalid payload ACCEPTED (Failure).");
  } catch (e) {
    console.log("✅ AgentContract: Invalid payload correctly rejected:", e.message);
  }

  // 2. Memory Contract Test
  console.log("\n[TEST] MemoryContract - Valid Payload");
  const validMemory = {
    entry_id: "mem-1",
    key: "user_name",
    value: "Paras",
    memory_type: "short_term",
    source: "chat",
    timestamp: new Date().toISOString(),
    tags: ["identity"],
    importance: 0.8
  };
  try {
    MemoryContract.enforce(validMemory);
    console.log("✅ MemoryContract: Valid payload accepted.");
  } catch (e) {
    console.log("❌ MemoryContract: Valid payload REJECTED.", e.message);
  }

  console.log("\n[TEST] MemoryContract - Invalid Type");
  const invalidTypeMemory = { ...validMemory, memory_type: "vague_memory" };
  try {
    MemoryContract.enforce(invalidTypeMemory);
    console.log("❌ MemoryContract: Invalid type ACCEPTED (Failure).");
  } catch (e) {
    console.log("✅ MemoryContract: Invalid type correctly rejected:", e.message);
  }

  // 3. Task Contract Test
  console.log("\n[TEST] TaskContract - Valid Payload");
  const validTask = {
    task_id: "task-999",
    title: "Audit Files",
    goal: "Ensure 100% parity",
    status: "pending",
    priority: 50,
    created_at: new Date().toISOString(),
    source_module: "core"
  };
  try {
    TaskContract.enforce(validTask);
    console.log("✅ TaskContract: Valid payload accepted.");
  } catch (e) {
    console.log("❌ TaskContract: Valid payload REJECTED.", e.message);
  }

  console.log("\n[TEST] TaskContract - Invalid Priority");
  const invalidPriorityTask = { ...validTask, priority: 150 };
  try {
    TaskContract.enforce(invalidPriorityTask);
    console.log("❌ TaskContract: Invalid priority ACCEPTED (Failure).");
  } catch (e) {
    console.log("✅ TaskContract: Invalid priority correctly rejected:", e.message);
  }

  console.log("\n--- CONTRACT ENFORCEMENT TESTS COMPLETE ---");
}

runTests().catch(console.error);
