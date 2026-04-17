import { budgetCore } from '../core/budget/BudgetCore.ts';
import { monitoringDashboard } from '../core/budget/MonitoringDashboard.ts';

async function runTests() {
  console.log("--- STARTING BUDGET MONITORING TESTS ---");

  // 1. Core Allocation Test
  console.log("\n[TEST] Budget Allocation & Metric Recording");
  const taskId = "task-test-001";
  const allocation = budgetCore.allocateBudget(taskId, "Analyze system stability and port contracts", { context_tokens: 500 });
  
  console.log(`✅ Allocated ID: ${allocation.allocation_id}`);
  console.log(`✅ API Budget: ${allocation.api_budget}`);
  console.log(`✅ Max Agents: ${allocation.max_agents}`);

  // Check metrics
  const summary = monitoringDashboard.getSummary();
  console.log("✅ Monitoring Summary:", JSON.stringify(summary, null, 2));

  // 2. Consumption and Alerting Test
  console.log("\n[TEST] Record Consumption & Exceed Limit Alert");
  budgetCore.recordConsumption({
    task_id: taskId,
    api_calls: 500, // Exceeding 100 limit
    compute_steps: 2000 // Exceeding 1000 limit
  });

  const summaryAfterExceed = monitoringDashboard.getSummary();
  console.log("✅ Summary after exceed:", JSON.stringify(summaryAfterExceed, null, 2));

  if (summaryAfterExceed.alerts.active_warnings > 0) {
    console.log("✅ Alert correctly raised in dashboard.");
  } else {
    console.log("❌ Alert NOT raised in dashboard.");
  }

  // 3. Health Snapshot Test
  console.log("\n[TEST] System Health Snapshot");
  const snapshot = monitoringDashboard.createSnapshot({
    api_used: 450,
    api_limit: 500,
    compute_used: 4800,
    compute_limit: 5000,
    gpu_used: 2048,
    gpu_limit: 8192,
    memory_used: 1024,
    memory_limit: 4096,
    agents_current: 7,
    agents_limit: 8,
    reasoning_active: 5,
    allocations_active: 10,
    exceeded_allocations: 3,
    task_completion_times: [120, 150, 90, 200]
  });

  console.log("✅ Health Snapshot Status:", snapshot.status);
  console.log("✅ Health Score:", snapshot.health_score);

  console.log("\n--- BUDGET MONITORING TESTS COMPLETE ---");
}

runTests().catch(console.error);
