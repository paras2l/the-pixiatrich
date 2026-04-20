// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Attention Controller (Workspace Symphony)
 * 
 * Capability:
 * - Focal Flow Conductor: Tracks user cursor and active files to manage cognitive focus.
 * - Distraction Shielding: Automatically hides irrelevant background events during deep work.
 */
export class PixiAttentionController {
  private currentFocus: string | null = null;
  private isDeepWork: boolean = false;

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Listen for user focus changes
    eventBus.on('ui:document:focused', (data) => {
      this.handleFocusShift(data.filePath);
    });

    // 2. Listen for "Deep Work" triggers
    eventBus.on('ui:interaction:intensive', () => {
      this.setFlowState(true);
    });
  }

  public handleFocusShift(filePath: string): void {
    this.currentFocus = filePath;
    console.log(`🧠 [WORKSPACE:ATTENTION] Focus shifted to: ${filePath}`);

    // Proactively pull related context for the new focus
    eventBus.emit('workspace:context:request', { filePath });
  }

  public setFlowState(active: boolean): void {
    this.isDeepWork = active;
    console.log(`🧠 [WORKSPACE:ATTENTION] Deep Work shield: ${active ? 'ACTIVE' : 'INACTIVE'}`);
    
    eventBus.emit('workspace:attention:state', { isDeepWork: active });
  }

  public getAttentionState(): any {
    return { focus: this.currentFocus, deepWork: this.isDeepWork };
  }
}

export const attentionController = new PixiAttentionController();
export default attentionController;

