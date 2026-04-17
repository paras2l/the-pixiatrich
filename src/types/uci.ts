export interface ParsedAction {
  action_id: string;
  raw_text: string;
  verb: string;
  target: string;
  intent: string;
  confidence: number;
  device_hint: string;
  requires_confirmation: boolean;
  parameters: Record<string, any>;
  tags: string[];
  metadata: Record<string, any>;
}

export interface ParsedCommand {
  command_id: string;
  original_text: string;
  normalized_text: string;
  primary_intent: string;
  confidence: number;
  actions: ParsedAction[];
  metadata: Record<string, any>;
  created_at: string;
}

export interface CommandRoute {
  route_id: string;
  command_id: string;
  action_id: string;
  intent: string;
  subsystem: string;
  executor: string;
  device_id: string | null;
  device_kind: string;
  agent_role: string;
  skill_name: string | null;
  priority: number;
  requires_confirmation: boolean;
  reason: string;
  metadata: Record<string, any>;
}

export interface RoutingPlan {
  command_id: string;
  routes: CommandRoute[];
  created_at: string;
  metadata: Record<string, any>;
}

export interface RouteExecutionResult {
  route_id: string;
  success: boolean;
  executor: string;
  summary: string;
  output: any;
  metadata: Record<string, any>;
}

export interface ExecutionResult {
  execution_id: string;
  command_id: string;
  success: boolean;
  summary: string;
  parsed_command: any;
  routing_plan: any;
  route_results: RouteExecutionResult[];
  created_at: string;
  metadata: Record<string, any>;
}

