// Data parsing utilities for PIXI AI System (TypeScript)

export function parseJson<T = any>(text: string): T {
  return JSON.parse(text);
}

