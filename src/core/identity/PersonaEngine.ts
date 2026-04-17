// [PIXI] Persona Engine — Reified
// Manages the active persona and provides visual identity signals to the UI.

import { SystemBus, eventBus } from '../event_bus';

export type PersonaId = 'PIXI' | 'PATRICK';

export class PersonaEngine {
  private currentPersona: PersonaId = 'PIXI';
  private bus: SystemBus;

  constructor(bus: SystemBus = eventBus) {
    this.bus = bus;
  }

  public getCurrent(): PersonaId {
    return this.currentPersona;
  }

  public setPersona(id: PersonaId): void {
    if (this.currentPersona === id) return;
    const from = this.currentPersona;
    this.currentPersona = id;

    this.bus.publishEvent('persona:changed', {
      from,
      to: id,
      timestamp: Date.now()
    });
  }

  public diagnostics(): Record<string, any> {
    return {
      current: this.currentPersona,
      available: ['PIXI', 'PATRICK']
    };
  }
}

export const personaEngine = new PersonaEngine();
export default personaEngine;
