/**
 * PIXI UI Shared Contracts [PIXI SOVEREIGN V7.0]
 * 
 * Capability:
 * - Structural Unity: Ensures consistent identifiers across the interface layer.
 * - Ontological Clarity: Defines the cognitive footprint of the persona.
 */

export type PersonaId = 'PIXI' | 'PATRICK';

export interface PersonaMetadata {
  id: PersonaId;
  name: string;
  avatar: string;
  description: string;
}

export const PERSONAS: Record<PersonaId, PersonaMetadata> = {
  PIXI: {
    id: 'PIXI',
    name: 'PIXI (SOVEREIGN FEMALE)',
    avatar: '🌸',
    description: 'Universe-Class Intelligence. Female Neural Partner.'
  },
  PATRICK: {
    id: 'PATRICK',
    name: 'PATRICK (SOVEREIGN MALE)',
    avatar: '🔱',
    description: 'Universe-Class Intelligence. Male Neural Partner.'
  }
};

export const personaEngineMock = {
    getCurrent: () => 'PIXI' as PersonaId,
    all: () => Object.values(PERSONAS),
    switchTo: (id: PersonaId) => console.log(`🎭 [PERSONA] Switching to: ${id}`)
};
