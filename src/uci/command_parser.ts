// Natural language command parser for the PIXI Unified Command Interface (TypeScript)

export interface CommandAction {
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
  actions: CommandAction[];
  metadata: Record<string, any>;
  created_at: string;
}

import { PerceptionCore as PerceptionEngine } from '../core/perception/PerceptionCore.ts';

/**
 * PIXI V8 - UNIFIED COMMAND PARSER
 * 
 * Capability:
 * - Nickname Resolution: Bridges 'WP' -> 'WhatsApp' via PerceptionEngine.
 * - Intent Synthesis: Extracts actions and targets from raw terminal input.
 */
export class UnifiedCommandParser {
    private perception = new PerceptionEngine();

    public parse(text: string): ParsedCommand {
        const raw = text.trim();
        const words = raw.toLowerCase().split(/\s+/);
        
        // 1. [SOVEREIGN V8] NORMALIZING NICKNAMES (vs -> visual_studio_code)
        const normalizedWords = words.map(w => this.perception.resolveAlias(w));
        const normalized_text = normalizedWords.join(' ');

        // 2. [PIXI V8] INTENT DEDUCTION
        let primary_intent = 'generic_task';
        if (normalizedWords.includes('search') || normalizedWords.includes('find')) primary_intent = 'research';
        if (normalizedWords.includes('trade') || normalizedWords.includes('buy') || normalizedWords.includes('sell')) primary_intent = 'trading';
        if (normalizedWords.includes('code') || normalizedWords.includes('write')) primary_intent = 'coding';

        return {
            command_id: `cmd_${Date.now()}`,
            original_text: text,
            normalized_text,
            primary_intent,
            confidence: 0.9,
            actions: [{
                action_id: `act_${Date.now()}`,
                raw_text: normalized_text,
                verb: normalizedWords[0],
                target: normalizedWords.slice(1).join(' '),
                intent: primary_intent,
                confidence: 0.9,
                device_hint: 'local',
                requires_confirmation: false,
                parameters: {},
                tags: [],
                metadata: {}
            }],
            metadata: {},
            created_at: new Date().toISOString(),
        };
    }
}

