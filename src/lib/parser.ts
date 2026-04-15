import { readFileSync, existsSync } from 'fs';
import type { EnvVar } from '../types.js';

/**
 * Strip surrounding quotes from a value string.
 * Handles single quotes, double quotes, and unquoted values.
 */
function stripQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/**
 * Parse a .env file and return an array of EnvVar.
 * - Skips blank lines
 * - Skips comment lines (# ...)
 * - Handles KEY=value, KEY="value", KEY='value'
 * - Inline comments after unquoted values are stripped
 */
export function parseEnvFile(filePath: string): EnvVar[] {
  if (!existsSync(filePath)) {
    return [];
  }

  const content = readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const vars: EnvVar[] = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const line = lines[i];

    // Skip blank lines
    if (line.trim() === '') continue;

    // Skip comment lines
    if (line.trim().startsWith('#')) continue;

    // Find the first = sign
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    if (!key) continue;

    // Everything after the = is the raw value
    const rawValue = line.slice(eqIndex + 1);
    const trimmedRaw = rawValue.trim();

    let value: string;

    // Check if the value is quoted
    if (
      (trimmedRaw.startsWith('"') && trimmedRaw.endsWith('"') && trimmedRaw.length >= 2) ||
      (trimmedRaw.startsWith("'") && trimmedRaw.endsWith("'") && trimmedRaw.length >= 2)
    ) {
      value = stripQuotes(trimmedRaw);
    } else {
      // Unquoted: strip inline comments
      const commentIndex = trimmedRaw.indexOf(' #');
      if (commentIndex !== -1) {
        value = trimmedRaw.slice(0, commentIndex).trim();
      } else {
        value = trimmedRaw;
      }
    }

    vars.push({ key, value, line: lineNumber });
  }

  return vars;
}

/**
 * Convert an array of EnvVar into a Map keyed by variable name.
 */
export function toMap(vars: EnvVar[]): Map<string, EnvVar> {
  const map = new Map<string, EnvVar>();
  for (const v of vars) {
    map.set(v.key, v);
  }
  return map;
}
