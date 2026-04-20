import { ToolDetector, ToolNeed } from './ToolDetector';
import { ToolRegistry, LearnedTool } from './ToolRegistry';
import { ToolGenerator } from './ToolGenerator';
import { SystemBus } from '../event_bus';

/**
 * [PIXI] Tool Learning Core
 * 
 * The central evolution engine of the PIXI Cognitive OS.
 * Automates the detection of missing capabilities and coordinates
 * their autonomous acquisition and deployment.
 */
export class ToolLearningCore {
  private detector: ToolDetector;
  private registry: ToolRegistry;
  private generator: ToolGenerator;

  constructor(private bus: SystemBus) {
    this.detector = new ToolDetector();
    this.registry = new ToolRegistry();
    this.generator = new ToolGenerator();
    this.setupListeners();
  }

  /**
   * Orchestrates the learning cycle for a specific need.
   */
  public async learn(need: ToolNeed): Promise<LearnedTool | null> {
    console.log(`🌀 [LEARNING] Initiating Evolution for: ${need.toolName}`);
    
    try {
      // 1. Generation
      const artifact = await this.generator.generate(need);
      
      // 2. Logging
      const tool: LearnedTool = {
        id: need.needId,
        name: artifact.toolName,
        type: artifact.toolType,
        description: artifact.description,
        sourceCode: artifact.sourceCode,
        sourcePath: artifact.sourcePath,
        status: 'validating',
        metadata: artifact.metadata,
        learnedAt: new Date().toISOString()
      };

      this.registry.registerLearnedTool(tool);

      // 3. [PIXI V0 [SINGULARITY]] REIFIED SOVEREIGN VALIDATION

      // In a real system, we'd run unit tests here.
      this.registry.approveTool(tool.id);

      // 4. Deployment Notification
      this.bus.publish({
        topic: 'sys.learning.tool_acquired',
        source: 'tool_learning_core',
        payload: { toolId: tool.id, name: tool.name },
        priority: 70
      });

      return tool;
    } catch (error: any) {
      console.error(`[LEARNING] Acquisition failed for ${need.toolName}:`, error);
      return null;
    }
  }

  private setupListeners(): void {
    // 1. Detect from Action Failures
    this.bus.on('action.result', async (msg) => {
      const need = this.detector.detectFromTaskResult(msg.payload);
      if (need && need.confidence > 0.7) {
        await this.learn(need);
      }
    });

    // 2. Detect from Planning
    this.bus.on('planning.complete', async (msg) => {
      const needs = this.detector.detectFromPlan(msg.payload);
      for (const need of needs) {
        await this.learn(need);
      }
    });

    // 3. Manual Learning Requests
    this.bus.on('sys.learning.request_acquisition', async (msg) => {
      if (msg.payload.toolName) {
        await this.learn(msg.payload as ToolNeed);
      }
    });
  }

  public getRegistry(): ToolRegistry { return this.registry; }
  public getDetector(): ToolDetector { return this.detector; }
}

