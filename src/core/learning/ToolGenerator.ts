import * as fs from 'fs';
import * as path from 'path';
import { ToolNeed } from './ToolDetector';

export interface GeneratedToolArtifact {
  toolName: string;
  sourcePath: string;
  sourceCode: string;
  toolType: string;
  description: string;
  generatedAt: string;
  metadata: Record<string, any>;
}

/**
 * [PIXI] Tool Generator
 * 
 * Generates tool source code and optional runtime callables.
 */
export class ToolGenerator {
  private outputDir: string;

  constructor(outputDir = 'src/generated/tools') {
    this.outputDir = path.resolve(outputDir);
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  public async generate(need: ToolNeed): Promise<GeneratedToolArtifact> {
    const toolName = this.sanitizeName(need.toolName);
    const sourcePath = path.join(this.outputDir, `${toolName}.ts`);
    
    // In a real sovereign system, we would call an LLM-based CodeAgent here.
    // For now, mirroring the template-based fallback from legacy Python.
    const sourceCode = this.generateTemplate(need);

    const artifact: GeneratedToolArtifact = {
      toolName,
      sourcePath,
      sourceCode,
      toolType: need.preferredToolType,
      description: need.description,
      generatedAt: new Date().toISOString(),
      metadata: { ...need.metadata, needId: need.needId }
    };

    fs.writeFileSync(sourcePath, sourceCode, 'utf-8');
    return artifact;
  }

  private generateTemplate(need: ToolNeed): string {
    return `/**
 * Auto-generated tool: ${need.toolName}
 * Description: ${need.description}
 */

export const TOOL_NAME = "${need.toolName}";
export const TOOL_TYPE = "${need.preferredToolType}";

export async function execute(payload: any): Promise<any> {
    console.log(\`[TOOL: \${TOOL_NAME}] Executing task: \`, payload.task || payload.description);
    return {
        status: "ok",
        tool: TOOL_NAME,
        summary: \`Successfully handled requirement: \${need.description}\`,
        details: { category: "${need.category}" },
        confidence: 0.85
    };
}
`;
  }

  private sanitizeName(name: string): string {
    return name.replace(/[^a-zA-Z0-9_]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase();
  }
}
