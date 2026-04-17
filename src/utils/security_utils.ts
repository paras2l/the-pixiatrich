// Security utilities for PIXI AI System (TypeScript)

import { resolve, join } from 'path';

export function redactSecret(value: string, visible: number = 4): string {
  if (value.length <= visible) {
    return '*'.repeat(value.length);
  }
  return value.slice(0, visible) + '*'.repeat(value.length - visible);
}

export function safeJoin(base: string, ...parts: string[]): string {
  return resolve(join(base, ...parts));
}

