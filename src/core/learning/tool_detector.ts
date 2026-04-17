// Detect when PIXI needs a new tool (TypeScript)

export interface ToolNeedSource {
  source_type: string;
  summary: string;
  confidence: number;
  metadata: Record<string, any>;
}

export interface ToolNeed {
  need_id: string;
  tool_name: string;
  category: string;
  title: string;
  description: string;
  confidence: number;
  urgency: number;
  required_capabilities: string[];
  preferred_tool_type: string;
  evidence: ToolNeedSource[];
  context: Record<string, any>;
  metadata: Record<string, any>;
}

export class ToolDetector {
  public detect(context: Record<string, any> = {}): ToolNeed[] {
    const needs: ToolNeed[] = [];
    const trigger = context.trigger || '';

    // Functional Detection: Keyword triggers for missing tooling
    if (trigger.includes('financial_nlp') && !context.has_tool) {
        needs.push({
            need_id: `NEED_${Date.now()}_FIN`,
            tool_name: 'FinancialInsightTool',
            category: 'analysis',
            title: 'Financial NLP Processor',
            description: 'Extracts alpha signals from unstructured market text.',
            confidence: 0.85,
            urgency: 0.7,
            required_capabilities: ['NLP', 'FinancialModeling'],
            preferred_tool_type: 'analytical',
            evidence: [{ source_type: 'intent', summary: 'User requested deep financial analysis', confidence: 0.9, metadata: {} }],
            context: {},
            metadata: {}
        });
    }

    return needs;
  }
}

