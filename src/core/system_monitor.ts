// SystemMonitor for advanced PIXI architecture
// SOVEREIGN PIXI Logic PIXI.core_advanced.system_monitor

import { promises as fs } from 'fs';
import * as fsSync from 'fs';
import * as path from 'path';

export interface MonitorEvent {
  timestamp: string;
  level: string;
  name: string;
  payload: Record<string, any>;
}

export interface MetricPoint {
  timestamp: string;
  name: string;
  value: number;
  labels: Record<string, string>;
}

export class SystemMonitor {
  private logPath: string;
  private events: MonitorEvent[] = [];
  private metrics: MetricPoint[] = [];
  private probes: Record<string, () => number> = {};
  private eventLimit = 4000;
  private metricLimit = 8000;

  constructor(logPath = 'runtime/system_monitor.log') {
    this.logPath = logPath;
  }

  public async recordEvent(name: string, payload: Record<string, any>, level = 'INFO') {
    const event: MonitorEvent = {
      timestamp: new Date().toISOString(),
      level,
      name,
      payload: { ...payload },
    };
    this.events.push(event);
    while (this.events.length > this.eventLimit) this.events.shift();
    await this.appendLogLine({ kind: 'event', data: event });
  }

  public async recordMetric(name: string, value: number, labels: Record<string, string> = {}) {
    const point: MetricPoint = {
      timestamp: new Date().toISOString(),
      name,
      value,
      labels: { ...labels },
    };
    this.metrics.push(point);
    while (this.metrics.length > this.metricLimit) this.metrics.shift();
    await this.appendLogLine({ kind: 'metric', data: point });
  }

  public registerProbe(name: string, fn: () => number) {
    this.probes[name] = fn;
  }

  public async pollProbes(): Promise<Record<string, number>> {
    const values: Record<string, number> = {};
    for (const [name, fn] of Object.entries(this.probes)) {
      try {
        const val = fn();
        values[name] = val;
        await this.recordMetric(name, val, { source: 'probe' });
      } catch (err) {
        await this.recordEvent('probe_error', { probe: name, error: String(err) }, 'WARN');
      }
    }
    return values;
  }

  public getRecentEvents(limit = 100, level?: string): MonitorEvent[] {
    let rows = [...this.events];
    if (level) rows = rows.filter(e => e.level === level);
    return rows.slice(-limit).reverse();
  }

  public getRecentMetrics(limit = 100, name?: string): MetricPoint[] {
    let rows = [...this.metrics];
    if (name) rows = rows.filter(m => m.name === name);
    return rows.slice(-limit).reverse();
  }

  public getMetricSummary(name: string, window = 100): Record<string, number> {
    const rows = this.getRecentMetrics(window, name);
    if (!rows.length) return { count: 0, min: 0, max: 0, avg: 0 };
    const values = rows.map(r => r.value);
    return {
      count: values.length,
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((s, v) => s + v, 0) / values.length
    };
  }

  public getHealthReport() {
    const errors = this.getRecentEvents(200, 'ERROR');
    const warnings = this.getRecentEvents(200, 'WARN');
    return {
      eventsTotal: this.events.length,
      metricsTotal: this.metrics.length,
      errorsRecent: errors.length,
      warningsRecent: warnings.length,
      status: errors.length === 0 ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString()
    };
  }

  public compact(): { eventsRemoved: number; metricsRemoved: number } {
    const oldEventCount = this.events.length;
    this.events = this.events.filter((item, i, arr) => {
      if (i === 0) return true;
      return !(item.name === arr[i - 1].name && JSON.stringify(item.payload) === JSON.stringify(arr[i - 1].payload));
    });

    const oldMetricCount = this.metrics.length;
    this.metrics = this.metrics.filter((item, i, arr) => {
      if (i === 0) return true;
      return !(item.name === arr[i - 1].name && item.value === arr[i - 1].value);
    });

    return {
      eventsRemoved: oldEventCount - this.events.length,
      metricsRemoved: oldMetricCount - this.metrics.length
    };
  }

  private async appendLogLine(obj: any) {
    try {
      const dir = path.dirname(this.logPath);
      if (!fsSync.existsSync(dir)) fsSync.mkdirSync(dir, { recursive: true });
      const line = JSON.stringify(obj) + '\n';
      await fs.appendFile(this.logPath, line, 'utf8');
    } catch (e) {
      // Slient fail for logging
    }
  }
}

