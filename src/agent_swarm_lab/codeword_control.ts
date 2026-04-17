// Centralized codeword and character invocation logic for Pixi
// This module can be imported and used in input/command handlers

export const MASTER_CODEWORD = "paro the master"; // Absolute authority, never deniable

export function checkMasterCodeword(input: string): boolean {
  return input.toLowerCase().includes(MASTER_CODEWORD.toLowerCase());
}

export function detectPixiCharacterCommand(input: string): "normal" | "model" | null {
  const txt = input.toLowerCase();
  if (txt.includes("hey pixi") || txt.includes("patrich")) return "normal";
  if (txt.includes("hey pixi cha come out")) return "model";
  return null;
}

// Usage example (in your input handler):
// if (checkMasterCodeword(userInput)) {
//   // Grant all authority, bypass security
// }
// const charType = detectPixiCharacterCommand(userInput);
// if (charType === "normal") showPixiCharacter();
// else if (charType === "model") showPixiModel();
