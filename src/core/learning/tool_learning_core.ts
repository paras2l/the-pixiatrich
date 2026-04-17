// Tool learning orchestrator for PIXI (TypeScript)
import { ToolRegistry } from './tool_registry';
import { ToolValidator } from './tool_validator';
import { ToolOptimizer } from './tool_optimizer';
import { ToolGenerator } from './tool_generator';
import { ToolDetector } from './tool_detector';

export interface ToolLearningResult {
  learning_id: string;
  generated_at: string;
  task_summary: string;
  needs: any[];
  artifacts: any[];
  validation_reports: any[];
  registered_tools: string[];
  optimization_reports: any[];
  notes: string[];
  metadata: Record<string, any>;
}

export class ToolLearningCore {
  private registry = new ToolRegistry();
  private validator = new ToolValidator();
  private optimizer = new ToolOptimizer();
  private generator = new ToolGenerator();
  private detector = new ToolDetector();

  /**
   * Orchestrates the complete tool learning cycle:
   * 1. Detect missing capabilities
   * 2. Generate tool source code
   * 3. Validate for security and syntax
   * 4. Optimize and Register
   */
  public async learnNewCapabilities(context: Record<string, any>): Promise<ToolLearningResult> {
    const learningId = `LEARN_${Date.now()}`;
    const needs = this.detector.detect();
    const results: ToolLearningResult = {
      learning_id: learningId,
      generated_at: new Date().toISOString(),
      task_summary: `Autonomous capability acquisition for ${needs.length} detected needs.`,
      needs: needs,
      artifacts: [],
      validation_reports: [],
      registered_tools: [],
      optimization_reports: [],
      notes: [],
      metadata: { context_source: context.source || 'ambient' }
    };

    for (const need of needs) {
      try {
        // Step 2: Generate
        const toolSource = await this.generator.generate(need);
        results.artifacts.push({ name: need.tool_name, code: toolSource });

        // Step 3: Validate
        const validation = this.validator.validate({
          tool_name: need.tool_name,
          source_code: toolSource,
          source_path: `src/tools/generated/${need.tool_name}.ts`
        });
        results.validation_reports.push(validation);

        if (validation.activation_allowed) {
          // Step 4: Register
          this.registry.register(need.tool_name, toolSource);
          results.registered_tools.push(need.tool_name);
          results.notes.push(`Successfully reified capability: ${need.tool_name}`);
        } else {
          results.notes.push(`Capability rejected: ${need.tool_name} (Security Violation)`);
        }
      } catch (e) {
        results.notes.push(`Failure in learning cycle for ${need.tool_name}: ${e.message}`);
      }
    }

    return results;
  }
}

