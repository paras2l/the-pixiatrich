// ResourceMonitor for advanced PIXI runtime [PIXI]
// Tracks CPU/memory/system pressure and recommends task placement.
// Matches PIXI PIXI.core_advanced.resource_monitor parity.

import * as os from 'os';

export type ExecutionPlacement = 'local' | 'remote' | 'defer';

export interface ResourceSnapshot {
  timestamp: string;
  cpuPercent: number;
  memoryPercent: number;
  load1m: number;
  load5m: number;
  load15m: number;
  processCount: number;
  healthy: boolean;
}

export interface PlacementDecision {
  taskId: string;
  placement: ExecutionPlacement;
  reason: string;
}

/**
 * ResourceMonitor [PIXI]
 * Monitors local system resources using Node.js 'os' module.
 * Provides placement decisions and capacity hints for orchestrators.
 */
export class ResourceMonitor {
  private cpuHighThreshold: number;
  private memoryHighThreshold: number;
  private loadHighThreshold: number;
  private history: ResourceSnapshot[] = [];
  private historyLimit = 2000;

  constructor(
    cpuHighThreshold = 85.0,
    memoryHighThreshold = 85.0,
    loadHighThreshold = 2.0
  ) {
    this.cpuHighThreshold = Math.max(1.0, cpuHighThreshold);
    this.memoryHighThreshold = Math.max(1.0, memoryHighThreshold);
    this.loadHighThreshold = Math.max(0.1, loadHighThreshold);
  }

  /**
   * Collect one resource snapshot using real OS metrics.
   */
  public collect(): ResourceSnapshot {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memPercent = ((totalMem - freeMem) / totalMem) * 100;
    
    const loads = os.loadavg();
    const cpus = os.cpus().length;
    
    // Calculate normalized CPU usage based on loadavg relative to core count
    const cpu = Math.min(100, (loads[0] / cpus) * 100);

    const healthy = cpu < this.cpuHighThreshold && 
                    memPercent < this.memoryHighThreshold && 
                    loads[0] < this.loadHighThreshold;

    const snapshot: ResourceSnapshot = {
      timestamp: new Date().toISOString(),
      cpuPercent: Number(cpu.toFixed(3)),
      memoryPercent: Number(memPercent.toFixed(3)),
      load1m: Number(loads[0].toFixed(3)),
      load5m: Number(loads[1].toFixed(3)),
      load15m: Number(loads[2].toFixed(3)),
      processCount: 0, // Node.js doesn't natively expose total system process count easily without external dependency
      healthy
    };

    this.history.push(snapshot);
    if (this.history.length > this.historyLimit) this.history.shift();
    return snapshot;
  }

  public recent(limit = 20): ResourceSnapshot[] {
    return [...this.history].reverse().slice(0, limit);
  }

  public movingAverage(window = 10): { cpu: number; memory: number; load1m: number } {
    const rows = this.recent(window);
    if (rows.length === 0) return { cpu: 0, memory: 0, load1m: 0 };

    const sum = rows.reduce((acc, r) => ({
      cpu: acc.cpu + r.cpuPercent,
      memory: acc.memory + r.memoryPercent,
      load1m: acc.load1m + r.load1m
    }), { cpu: 0, memory: 0, load1m: 0 });

    return {
      cpu: Number((sum.cpu / rows.length).toFixed(3)),
      memory: Number((sum.memory / rows.length).toFixed(3)),
      load1m: Number((sum.load1m / rows.length).toFixed(3))
    };
  }

  public classifyPressure(): 'critical' | 'high' | 'moderate' | 'low' {
    const snap = this.collect();
    if (snap.cpuPercent >= 90 || snap.memoryPercent >= 90) return 'critical';
    if (snap.cpuPercent >= 75 || snap.memoryPercent >= 75) return 'high';
    if (snap.cpuPercent >= 55 || snap.memoryPercent >= 55) return 'moderate';
    return 'low';
  }

  public capacityHint(): { maxParallelTasks: number; preferRemote: boolean } {
    const pressure = this.classifyPressure();
    switch (pressure) {
      case 'critical': return { maxParallelTasks: 2, preferRemote: true };
      case 'high':     return { maxParallelTasks: 4, preferRemote: true };
      case 'moderate': return { maxParallelTasks: 8, preferRemote: false };
      default:         return { maxParallelTasks: 16, preferRemote: false };
    }
  }

  public predictTrend(window = 15): { trend: string; deltaCpu: number; deltaMem: number } {
    const rows = this.recent(Math.max(4, window));
    if (rows.length < 4) return { trend: 'unknown', deltaCpu: 0, deltaMem: 0 };

    const segment = Math.max(1, Math.floor(rows.length / 4));
    const newest = rows.slice(0, segment);
    const oldest = rows.slice(-segment);

    const newestCpu = newest.reduce((s, r) => s + r.cpuPercent, 0) / newest.length;
    const oldestCpu = oldest.reduce((s, r) => s + r.cpuPercent, 0) / oldest.length;
    const newestMem = newest.reduce((s, r) => s + r.memoryPercent, 0) / newest.length;
    const oldestMem = oldest.reduce((s, r) => s + r.memoryPercent, 0) / oldest.length;

    const deltaCpu = newestCpu - oldestCpu;
    const deltaMem = newestMem - oldestMem;

    let trend = 'stable';
    if (deltaCpu > 5 || deltaMem > 5) trend = 'worsening';
    else if (deltaCpu < -5 || deltaMem < -5) trend = 'improving';

    return { trend, deltaCpu: Number(deltaCpu.toFixed(3)), deltaMem: Number(deltaMem.toFixed(3)) };
  }

  public decidePlacement(taskId: string, priority: 'high' | 'medium' | 'low' = 'medium'): PlacementDecision {
    const snap = this.collect();

    if (priority === 'high') {
      if (snap.memoryPercent >= 95.0) return { taskId, placement: 'remote', reason: 'high_priority_memory_pressure' };
      return { taskId, placement: 'local', reason: 'high_priority_prefer_local' };
    }

    if (snap.cpuPercent >= this.cpuHighThreshold && snap.memoryPercent >= this.memoryHighThreshold) {
      if (priority === 'low') return { taskId, placement: 'defer', reason: 'local_pressure_low_priority' };
      return { taskId, placement: 'remote', reason: 'local_pressure' };
    }

    if (snap.load1m >= this.loadHighThreshold) {
      if (priority === 'low') return { taskId, placement: 'defer', reason: 'high_system_load' };
      return { taskId, placement: 'remote', reason: 'high_system_load' };
    }

    return { taskId, placement: 'local', reason: 'resources_healthy' };
  }

  public getHistory(limit = 100): ResourceSnapshot[] {
    return this.history.slice(-limit);
  }
}

