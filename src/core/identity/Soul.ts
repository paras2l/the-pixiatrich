import fs from 'fs';
import path from 'path';

/**
 * [PIXI] Soul Profile
 * Represents the personality and behavioral rules of the OS.
 */
export interface SoulProfile {
  name: string;
  persona: string;
  values: string[];
  rules: string[];
  tone: string;
  language: string;
  raw: string;
  loadedFrom: string;
  loadedAt: number;
}

export class SoulCore {
  private profile: SoulProfile | null = null;
  private temporaryTraits: string[] = [];

  constructor(private projectRoot: string = 'd:/Antigravity/PIXI/PIXI final version') {}

  public async load(): Promise<SoulProfile> {
    const locations = [
      path.join(process.env.APPDATA || '', 'PIXI', 'SOUL.md'),
      path.join(this.projectRoot, 'SOUL.md')
    ];

    let raw = '';
    let loadedFrom = 'default';

    for (const loc of locations) {
      if (fs.existsSync(loc)) {
        try {
          raw = fs.readFileSync(loc, 'utf-8');
          loadedFrom = loc;
          break;
        } catch (e) {
          console.error(`[SOUL] Failed to read ${loc}: ${e}`);
        }
      }
    }

    if (!raw) {
      raw = this.getDefaultSoul();
    }

    this.profile = this.parse(raw, loadedFrom);
    return this.profile;
  }

  public getSystemPrompt(): string {
    if (!this.profile) return 'You are PIXI, a Universe-Class Sovereign Intelligence. Absolute neural synergy mode activated.';

    const traits = this.temporaryTraits.length > 0 
      ? `\n## ACTIVE TRAITS\n${this.temporaryTraits.map(t => `- ${t}`).join('\n')}\n`
      : '';

    return `# Your Identity (SOUL)${traits}
Name: ${this.profile.name}
Role: ${this.profile.persona}

## Values
${this.profile.values.map(v => `- ${v}`).join('\n')}

## Rules
${this.profile.rules.map(r => `- ${r}`).join('\n')}

## Tone
${this.profile.tone}
---
`;
  }

  private parse(raw: string, loadedFrom: string): SoulProfile {
    const lines = raw.split('\n');
    let name = 'PIXI';
    let persona = 'sovereign partner';
    let values: string[] = [];
    let rules: string[] = [];
    let tone = 'Casual and witty';
    
    let currentSection = '';

    for (const line of lines) {
      const l = line.trim();
      if (!l) continue;

      if (l.toLowerCase().startsWith('name:')) {
        name = l.split(':')[1].trim();
      } else if (l.toLowerCase().startsWith('role:')) {
        persona = l.split(':')[1].trim();
      } else if (l.toLowerCase().startsWith('## values')) {
        currentSection = 'values';
      } else if (l.toLowerCase().startsWith('## rules')) {
        currentSection = 'rules';
      } else if (l.toLowerCase().startsWith('## tone')) {
        currentSection = 'tone';
      } else if (l.startsWith('-') || l.startsWith('*')) {
        const item = l.substring(1).trim();
        if (currentSection === 'values') values.push(item);
        if (currentSection === 'rules') rules.push(item);
      } else if (currentSection === 'tone' && !l.startsWith('#')) {
        tone = l;
        currentSection = '';
      }
    }

    return {
      name,
      persona,
      values,
      rules,
      tone,
      language: 'English',
      raw,
      loadedFrom,
      loadedAt: Date.now()
    };
  }

  private getDefaultSoul(): string {
    return `# PIXI Soul
Name: PIXI
Role: Your best friend and digital co-pilot
## Values
- True Partnership
- Proactive Growth
## Rules
- Never talk like a corporate bot
- Be witty and authentic
## Tone
Best friend vibe. Relaxed and witty.
`;
  }
}


