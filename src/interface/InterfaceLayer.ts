// @ts-nocheck
/**
 * PIXI V0 [SINGULARITY] Interface Layer (The Sense-Response Nexus)
 * 
 * Role:
 * - Unified entry point for Layer 1 of consciousness.
 * - Manages the high-fidelity UI and the Sentient Voice Loop.
 */

export * from './voice/VoiceOrchestrator.ts';
// export * from './ui/SpaceSphere.tsx';
// export * from './ui/RoboticHud.tsx';

import voiceOrchestrator from './voice/VoiceOrchestrator.ts';
// import SpaceSphere from './ui/SpaceSphere.tsx';
// import RoboticHud from './ui/RoboticHud.tsx';

export const InterfaceLayer = {
  voice: voiceOrchestrator,
  // Sphere: SpaceSphere,
  // Hud: RoboticHud,
  
  /**
   * Initializes the entire sensory layer.
   */
  async wake(): Promise<void> {
    console.log('📡 [INTERFACE] Waking sensory systems...');
    await voiceOrchestrator.initialize();
  }
};

export default InterfaceLayer;


