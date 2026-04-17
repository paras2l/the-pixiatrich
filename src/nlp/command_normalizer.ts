// @ts-nocheck
/**
 * PIXI NLP: Command Normalizer
 * 
 * Capability:
 * - Deterministic text sanitation
 * - Crucial keyword typo correction (Sovereign Dictionary)
 * - Punctuation stripping
 */

const TYPO_FIXES: Record<string, string> = {
  whtsapp: 'whatsapp',
  whatsap: 'whatsapp',
  cnva: 'canva',
  vsode: 'vscode',
  vsscode: 'vscode',
  chrume: 'chrome',
  googl: 'google',
  hyy: 'hey',
  helo: 'hello',
  wassup: 'whatsup',
};

export class CommandNormalizer {
  /**
   * Normalizes raw input into a clean, predictable string.
   */
  public normalize(raw: string): string {
    if (!raw) return '';

    // 1. Lowercase and trim
    let text = raw.toLowerCase().trim();

    // 2. Remove non-essential punctuation
    text = text.replace(/[.,!?;:()[\]{}"'`~]/g, ' ');

    // 3. Remove extra whitespace
    text = text.replace(/\s+/g, ' ').trim();

    // 4. Dictionary-based Typo Correction
    let tokens = text.split(' ').map((token) => TYPO_FIXES[token] || token);

    // 5. [PIXI SYNTHESIS] Levenshtein Fuzzy Matching for System Keys
    const systemKeys = Object.values(TYPO_FIXES);
    tokens = tokens.map((token) => {
      // If already a known key, skip
      if (systemKeys.includes(token)) return token;

      // Check for fuzzy matches in the canonical dictionary
      for (const key of systemKeys) {
        if (this.levenshtein(token, key) <= 1) { // 1 char tolerance
          return key;
        }
      }
      return token;
    });

    return tokens.join(' ').trim();
  }

  /**
   * [PIXI SYNTHESIS] Levenshtein Distance Algorithm
   * Extracted from PIXI/src/layers/perception/alias_normalizer.ts
   */
  private levenshtein(a: string, b: string): number {
    const tmp: number[][] = [];
    for (let i = 0; i <= a.length; i++) tmp[i] = [i];
    for (let j = 0; j <= b.length; j++) tmp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        tmp[i][j] = Math.min(
          tmp[i - 1][j] + 1,
          tmp[i][j - 1] + 1,
          tmp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
    }
    return tmp[a.length][b.length];
  }
}

export const commandNormalizer = new CommandNormalizer();
export default commandNormalizer;

