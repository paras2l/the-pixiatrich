import { knowledgeMemory } from '../../storage/knowledge_memory.ts';

/**
 * ResourceMetric [PIXI]
 * Single point-in-time resource measurement.
 */
export interface ResourceMetric {
  metric_id: string;
  timestamp: string;
  metric_type: string; // api_usage | compute_usage | memory_usage | agent_count
  value: number;
  limit: number;
  utilization_percent: number;
  status: 'normal' | 'warning' | 'critical';
  metadata: Record<string, any>;
}

/**
 * SystemHealthSnapshot [PIXI]
 * Overall health status at a moment in time.
 */
export interface SystemHealthSnapshot {
  snapshot_id: string;
  timestamp: string;
  api_utilization_percent: number;
  compute_utilization_percent: number;
  gpu_utilization_percent: number;
  memory_utilization_percent: number;
  agent_count_current: number;
  agent_count_limit: number;
  reasoning_cycles_active: number;
  budget_allocations_active: number;
  exceeded_allocations: number;
  warnings_count: number;
  errors_count: number;
  success_rate: number;
  avg_task_completion_time_seconds: number;
  health_score: number; // 0.0 to 1.0
  status: 'healthy' | 'degraded' | 'critical';
}

/**
 * BudgetAlert [PIXI]
 * Alert for budget constraint violations.
 */
export interface BudgetAlert {
  alert_id: string;
  alert_type: string; // exceeded_limit | high_utilization | rate_limit | recursion_detected
  severity: 'info' | 'warning' | 'critical';
  task_id: string;
  allocation_id: string;
  message: string;
  occurred_at: string;
  resolved_at: string | null;
  metadata: Record<string, any>;
}

/**
 * MonitoringDashboard [PIXI]
 * 
 * Capability:
 * - Monitors cognitive budget system health and resource usage.
 * - Tracks metrics across API, Compute, GPU, and Agent pools.
 * - Generates health scores and raises alerts on constraint violations.
 * - Maintains functional parity with legacy Python monitoring core.
 */
export class MonitoringDashboard {
  private metrics: ResourceMetric[] = [];
  private snapshots: SystemHealthSnapshot[] = [];
  private alerts: BudgetAlert[] = [];
  private activeAlerts: Map<string, BudgetAlert> = new Map();

  private readonly thresholds = {
    api_warning: 0.75,
    api_critical: 0.95,
    compute_warning: 0.70,
    compute_critical: 0.90,
    memory_warning: 0.80,
    memory_critical: 0.95,
    agent_warning: 0.80,
    agent_critical: 0.95
  };

  /**
   * Record a resource usage metric.
   */
  public recordMetric(type: string, value: number, limit: number): ResourceMetric {
    const metricId = `metric-${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
    const utilization = limit > 0 ? (value / limit) * 100 : 0.0;

    let thresholdWarning = 0.75;
    let thresholdCritical = 0.95;

    switch (type) {
      case 'api_calls':
        thresholdWarning = this.thresholds.api_warning;
        thresholdCritical = this.thresholds.api_critical;
        break;
      case 'compute_steps':
        thresholdWarning = this.thresholds.compute_warning;
        thresholdCritical = this.thresholds.compute_critical;
        break;
      case 'gpu_memory':
        thresholdWarning = this.thresholds.memory_warning;
        thresholdCritical = this.thresholds.memory_critical;
        break;
      case 'agent_count':
        thresholdWarning = this.thresholds.agent_warning;
        thresholdCritical = this.thresholds.agent_critical;
        break;
    }

    let status: 'normal' | 'warning' | 'critical' = 'normal';
    if (utilization / 100 >= thresholdCritical) status = 'critical';
    else if (utilization / 100 >= thresholdWarning) status = 'warning';

    const metric: ResourceMetric = {
      metric_id: metricId,
      timestamp: new Date().toISOString(),
      metric_type: type,
      value,
      limit,
      utilization_percent: utilization,
      status,
      metadata: {}
    };

    this.metrics.push(metric);
    if (this.metrics.length > 1000) this.metrics.shift(); // Keep buffer sane

    return metric;
  }

  /**
   * Create a system health snapshot.
   */
  public createSnapshot(data: {
    api_used: number;
    api_limit: number;
    compute_used: number;
    compute_limit: number;
    gpu_used: number;
    gpu_limit: number;
    memory_used: number;
    memory_limit: number;
    agents_current: number;
    agents_limit: number;
    reasoning_active: number;
    allocations_active: number;
    exceeded_allocations: number;
    task_completion_times: number[];
  }): SystemHealthSnapshot {
    const snapshotId = `snapshot-${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
    const now = new Date();

    const apiUtil = data.api_limit > 0 ? (data.api_used / data.api_limit) * 100 : 0.0;
    const computeUtil = data.compute_limit > 0 ? (data.compute_used / data.compute_limit) * 100 : 0.0;
    const gpuUtil = data.gpu_limit > 0 ? (data.gpu_used / data.gpu_limit) * 100 : 0.0;
    const memoryUtil = data.memory_limit > 0 ? (data.memory_used / data.memory_limit) * 100 : 0.0;
    const agentUtil = data.agents_limit > 0 ? (data.agents_current / data.agents_limit) * 100 : 0.0;

    // Health score calculation
    const successRate = 1.0 - (data.exceeded_allocations / Math.max(1, data.allocations_active));
    const utilAvg = (apiUtil + computeUtil + gpuUtil + memoryUtil + agentUtil) / 5;
    let healthScore = (successRate * 100 - utilAvg) / 100;
    healthScore = Math.max(0.0, Math.min(1.0, healthScore));

    const avgCompletion = data.task_completion_times.length > 0
      ? data.task_completion_times.reduce((a, b) => a + b, 0) / data.task_completion_times.length
      : 0.0;

    const warnings = this.alerts.filter(a => 
      a.severity === 'warning' && 
      (now.getTime() - new Date(a.occurred_at).getTime()) < 3600000
    ).length;

    const errors = this.alerts.filter(a => 
      a.severity === 'critical' && 
      (now.getTime() - new Date(a.occurred_at).getTime()) < 3600000
    ).length;

    let status: 'healthy' | 'degraded' | 'critical' = 'healthy';
    if (healthScore < 0.3) status = 'critical';
    else if (healthScore < 0.6) status = 'degraded';

    const snapshot: SystemHealthSnapshot = {
      snapshot_id: snapshotId,
      timestamp: now.toISOString(),
      api_utilization_percent: apiUtil,
      compute_utilization_percent: computeUtil,
      gpu_utilization_percent: gpuUtil,
      memory_utilization_percent: memoryUtil,
      agent_count_current: data.agents_current,
      agent_count_limit: data.agents_limit,
      reasoning_cycles_active: data.reasoning_active,
      budget_allocations_active: data.allocations_active,
      exceeded_allocations: data.exceeded_allocations,
      warnings_count: warnings,
      errors_count: errors,
      success_rate: successRate,
      avg_task_completion_time_seconds: avgCompletion,
      health_score: healthScore,
      status
    };

    this.snapshots.push(snapshot);
    this.persistSnapshot(snapshot);

    return snapshot;
  }

  /**
   * Raise a budget alert.
   */
  public raiseAlert(options: {
    type: string;
    severity: 'info' | 'warning' | 'critical';
    taskId: string;
    allocationId: string;
    message: string;
  }): BudgetAlert {
    const alertId = `alert-${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
    const alert: BudgetAlert = {
      alert_id: alertId,
      alert_type: options.type,
      severity: options.severity,
      task_id: options.taskId,
      allocation_id: options.allocationId,
      message: options.message,
      occurred_at: new Date().toISOString(),
      resolved_at: null,
      metadata: {}
    };

    this.alerts.push(alert);
    if (options.severity !== 'info') {
      this.activeAlerts.set(alertId, alert);
    }

    this.persistAlert(alert);
    return alert;
  }

  public resolveAlert(alertId: string): void {
    const alert = this.activeAlerts.get(alertId);
    if (alert) {
      alert.resolved_at = new Date().toISOString();
      this.activeAlerts.delete(alertId);
    }
  }

  public getSummary(): any {
    if (this.snapshots.length === 0) return { status: 'no_data' };
    const latest = this.snapshots[this.snapshots.length - 1];

    return {
      timestamp: latest.timestamp,
      health_status: latest.status,
      health_score: latest.health_score,
      utilization: {
        api: latest.api_utilization_percent,
        compute: latest.compute_utilization_percent,
        gpu: latest.gpu_utilization_percent,
        memory: latest.memory_utilization_percent,
        agents: (latest.agent_count_current / latest.agent_count_limit) * 100
      },
      alerts: {
        active_warnings: Array.from(this.activeAlerts.values()).filter(a => a.severity === 'warning').length,
        active_critical: Array.from(this.activeAlerts.values()).filter(a => a.severity === 'critical').length
      }
    };
  }

  private persistSnapshot(snapshot: SystemHealthSnapshot): void {
    knowledgeMemory.store({
      content: `[HEALTH_SNAPSHOT] Score: ${snapshot.health_score} Status: ${snapshot.status} API Util: ${snapshot.api_utilization_percent}%`,
      domain: 'agent',
      importance: 0.8,
      tags: ['monitoring', 'health', 'snapshot'],
      summary: JSON.stringify(snapshot)
    });
  }

  private persistAlert(alert: BudgetAlert): void {
    knowledgeMemory.store({
      content: `[BUDGET_ALERT] Type: ${alert.alert_type} Severity: ${alert.severity} Task: ${alert.task_id} Message: ${alert.message}`,
      domain: 'agent',
      importance: alert.severity === 'critical' ? 0.9 : 0.7,
      tags: ['monitoring', 'alert', alert.severity],
      summary: JSON.stringify(alert)
    });
  }
}

export const monitoringDashboard = new MonitoringDashboard();
export default monitoringDashboard;
