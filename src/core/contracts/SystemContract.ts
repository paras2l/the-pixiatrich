/**
 * [PIXI] System Contracts (Events, API, Memory)
 */

export type EventSeverity = "debug" | "info" | "warning" | "error" | "critical";
export type TransportType = "rest" | "websocket" | "internal";
export type MessageDirection = "request" | "response" | "event";
export type MemoryType = "short_term" | "long_term" | "semantic" | "episodic";

/** [System Event Specification] */
export interface SystemEvent {
  event_id: string;
  event_type: string;
  source: string;
  topic: string;
  severity: EventSeverity;
  timestamp: string;
  payload: Record<string, any>;
  [key: string]: any;
}

/** [API Transport Specification] */
export interface TransportMessage {
  transport: TransportType;
  direction: MessageDirection;
  message_type: string;
  timestamp: string;
  payload: Record<string, any>;
  method?: string;
  path?: string;
  status_code?: number;
  success?: boolean;
  channel?: string;
  topic?: string;
  source?: string;
}

/** [Memory Entry Specification] */
export interface MemoryEntry {
  entry_id: string;
  key: string;
  value: any;
  memory_type: MemoryType;
  source: string;
  timestamp: string;
  tags: string[];
  importance?: number;
}

export class SystemContract {
  // Event Validation
  public static validateEvent(payload: any): { valid: boolean; reasons: string[] } {
    const reasons: string[] = [];
    const fields = ["event_id", "event_type", "source", "topic", "severity", "timestamp", "payload"];
    
    for (const f of fields) if (!(f in payload)) reasons.push(`missing field: ${f}`);
    
    const severities = ["debug", "info", "warning", "error", "critical"];
    if (payload.severity && !severities.includes(payload.severity)) {
      reasons.push(`invalid severity: ${payload.severity}`);
    }

    if (payload.payload && (typeof payload.payload !== "object" || payload.payload === null)) {
      reasons.push("payload must be a mapping");
    }

    return { valid: reasons.length === 0, reasons };
  }

  // Memory Validation
  public static validateMemory(payload: any): { valid: boolean; reasons: string[] } {
    const reasons: string[] = [];
    const fields = ["entry_id", "key", "value", "memory_type", "source", "timestamp", "tags"];
    
    for (const f of fields) if (!(f in payload)) reasons.push(`missing field: ${f}`);
    
    const types = ["short_term", "long_term", "semantic", "episodic"];
    if (payload.memory_type && !types.includes(payload.memory_type)) {
      reasons.push(`invalid memory_type: ${payload.memory_type}`);
    }

    if (payload.tags && !Array.isArray(payload.tags)) {
      reasons.push("tags must be an array");
    }

    if (payload.importance !== undefined) {
      if (typeof payload.importance !== "number") reasons.push("importance must be a number");
      else if (payload.importance < 0 || payload.importance > 1) reasons.push("importance out of range [0,1]");
    }

    return { valid: reasons.length === 0, reasons };
  }

  // Transport Validation
  public static validateTransport(payload: any): { valid: boolean; reasons: string[] } {
    const reasons: string[] = [];
    const fields = ["transport", "direction", "message_type", "timestamp", "payload"];
    
    for (const f of fields) if (!(f in payload)) reasons.push(`missing field: ${f}`);

    const transports = ["rest", "websocket", "internal"];
    if (payload.transport && !transports.includes(payload.transport)) reasons.push(`invalid transport: ${payload.transport}`);

    const directions = ["request", "response", "event"];
    if (payload.direction && !directions.includes(payload.direction)) reasons.push(`invalid direction: ${payload.direction}`);

    if (payload.transport === "rest") {
      if (payload.direction === "request" && (!payload.method || !payload.path)) reasons.push("REST request needs method/path");
      if (payload.direction === "response" && (typeof payload.status_code !== "number" || typeof payload.success !== "boolean")) {
        reasons.push("REST response needs status_code/success");
      }
    }

    return { valid: reasons.length === 0, reasons };
  }
}
