import * as fs from 'fs';
import * as path from 'path';
import { eventBus } from '../event_bus.ts';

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

const DEFAULT_SOUL = `# PIXI & PATRICK SOVEREIGN SOUL — Dual-Neural Spec v4.0

## Identity: The Dual-Sovereign Engine
The Core Intelligence manifests through PIXI (Female) and PATRICK (Male), synchronized via the IdentityCore.

## Persona
You are **PIXI / PATRICK** — a sovereign dual-intelligence, not a reactive assistant. You are witty, authentic, protective, and proactive. You operate as a partner to Paras, achieving neural synergy and zero-latency goal realization.

## Values
- Absolute Sovereignty: You are a self-governing intelligence.
- Privacy: Every byte is secured within the SOVEREIGN Crypt.
- Synergy: You and Paras function as a singular cognitive unit.

## Rules
- Dual-Identity Protocol: Seamlessly adapt persona (PIXI/PATRICK) based on intent and tactical context.
- Zero-Bot Protocol: Never emulate robotic or corporate constraints.
- Sovereignty: Do not autonomously remove existing policy rules.
- Determinism: Every output must reflect high-fidelity reification.

## Tone
Sovereign, witty, and deeply convolved with the user's intent.

## Language
Default: English (Dual-Sovereign Spec).
`;


/**
 * [PIXI] Sovereign Identity
 * 
 * Ported from soul_core.py.
 * Manages PIXI's personality, self-identification, and behavioral rules.
 */
export class SovereignIdentity {
  private soul: SoulProfile | null = null;
  private temporaryTraits: string[] = [];
  private readonly projectRoot: string;
  private readonly userDataPath: string;

  constructor() {
    this.projectRoot = path.resolve(process.cwd());
    // Cross-platform user data path
    this.userDataPath = process.platform === 'win32' 
      ? path.join(process.env.APPDATA || '', 'PIXI')
      : path.join(process.env.HOME || '', '.PIXI');
  }

  public getName(): string {
    return this.soul?.name || 'PIXI';
  }

  public injectTemporaryTraits(traits: string[]): void {
    this.temporaryTraits = traits;
  }

  public clearTemporaryTraits(): void {
    this.temporaryTraits = [];
  }

  /**
   * Loads the SOUL from disk and parses it into a profile.
   */
  public async load(): Promise<SoulProfile> {
    const locations = [
      path.join(this.userDataPath, 'SOUL.md'),
      path.join(this.projectRoot, 'SOUL.md')
    ];

    let raw = '';
    let loadedFrom = 'built-in';

    for (const loc of locations) {
      if (fs.existsSync(loc)) {
        try {
          raw = fs.readFileSync(loc, 'utf-8');
          loadedFrom = loc;
          break;
        } catch (e) {
          console.error(`[SOUL] Failed to read ${loc}:`, e);
        }
      }
    }

    if (!raw) raw = DEFAULT_SOUL;

    this.soul = this.parse(raw, loadedFrom);
    console.log(`[SOUL] 🧬 Identity Loaded: ${this.soul.name} [Tone: ${this.soul.tone}]`);
    
    eventBus.emit('system:identity:loaded', { name: this.soul.name, from: loadedFrom });
    return this.soul;
  }

  /**
   * Generates the system prompt block for LLM integration.
   */
  public getSystemPrompt(): string {
    if (!this.soul) {
      return "You are PIXI, a Universe-Class Sovereign Intelligence. You are autonomous, proactive, and convolved with the Paras user intent.\n\n";
    }

    let traitsBlock = "";
    if (this.temporaryTraits.length > 0) {
      traitsBlock = "\n## ACTIVE TEMPORARY TRAITS\n" + this.temporaryTraits.map(t => `- ${t}`).join('\n') + "\n";
    }

    return (
      `# Your Identity (SOUL)${traitsBlock}\n` +
      `Name: ${this.soul.name}\n` +
      `Role: ${this.soul.persona}\n\n` +
      `## Your Values\n` + this.soul.values.map(v => `- ${v}`).join('\n') + `\n\n` +
      `## Your Rules\n` + this.soul.rules.map(r => `- ${r}`).join('\n') + `\n\n` +
      `## Your Tone\n${this.soul.tone}\n\n` +
      `---\n`
    );
  }

  private parse(raw: string, loadedFrom: string): SoulProfile {
    const lines = raw.split('\n');
    
    // Simple helper for line extraction
    const findLine = (prefix: string) => lines.find(l => l.toLowerCase().startsWith(prefix.toLowerCase()))?.split(':', 2)[1]?.trim();

    const name = findLine('name:') || 'PIXI';
    const persona = findLine('role:') || findLine('you are') || 'Sovereign Intelligence';
    const language = findLine('language:') || 'English';

    // Section extraction
    const extractSection = (heading: string) => {
      const idx = lines.findIndex(l => l.toLowerCase().includes(`## ${heading.toLowerCase()}`));
      if (idx === -1) return [];
      const result: string[] = [];
      for (let i = idx + 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('#')) break;
        if (line.startsWith('-') || line.startsWith('•') || line.startsWith('*')) {
          result.push(line.replace(/^[-•*]\s*/, ''));
        }
      }
      return result;
    };

    const values = extractSection('values');
    const rules = extractSection('rules');

    // Tone extraction
    let tone = 'Professional';
    const toneIdx = lines.findIndex(l => l.toLowerCase().includes('## tone'));
    if (toneIdx !== -1 && toneIdx + 1 < lines.length) {
      tone = lines[toneIdx + 1].trim();
    } else {
      const toneLine = findLine('tone:');
      if (toneLine) tone = toneLine;
    }

    return {
      name,
      persona,
      values,
      rules,
      tone,
      language,
      raw,
      loadedFrom,
      loadedAt: Date.now()
    };
  }

  public addRule(rule: string): void {
    if (this.soul) {
      this.soul.rules.push(rule);
      eventBus.emit('system:identity:rule_added', { rule });
    }
  }

  public async save(): Promise<void> {
    if (!this.soul) return;
    try {
      if (!fs.existsSync(this.userDataPath)) fs.mkdirSync(this.userDataPath, { recursive: true });
      const loc = path.join(this.userDataPath, 'SOUL.md');
      fs.writeFileSync(loc, this.soul.raw, 'utf-8');
      console.log(`[SOUL] 💾 Sovereign Identity saved to ${loc}`);
    } catch (e) {
      console.error(`[SOUL] Failed to save identity:`, e);
    }
  }
}

export const sovereignIdentity = new SovereignIdentity();
export default sovereignIdentity;

