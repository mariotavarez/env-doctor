import type { EnvVar, ValidationIssue, CheckResult } from '../types.js';
import { toMap } from './parser.js';
import {
  PLACEHOLDER_PATTERNS,
  SECRET_KEY_PATTERNS,
  MIN_SECRET_LENGTH,
  LOCAL_HOST_KEY_PATTERNS,
  LOCALHOST_VALUE_PATTERNS,
} from './rules.js';

/** Check whether a value matches any of the placeholder patterns */
function isPlaceholder(value: string): boolean {
  return PLACEHOLDER_PATTERNS.some((re) => re.test(value));
}

/** Check whether a key name suggests it holds a secret */
function isSecretKey(key: string): boolean {
  return SECRET_KEY_PATTERNS.some((re) => re.test(key));
}

/** Check whether a key name suggests it holds a URL / host that shouldn't be localhost */
function isHostKey(key: string): boolean {
  return LOCAL_HOST_KEY_PATTERNS.some((re) => re.test(key));
}

/** Check whether a value contains a localhost reference */
function isLocalhost(value: string): boolean {
  return LOCALHOST_VALUE_PATTERNS.some((re) => re.test(value));
}

/**
 * Compute a 0-100 health score based on the issues found.
 * Errors carry the most weight, warnings moderate, info minimal.
 */
function computeScore(issues: ValidationIssue[], totalKeys: number): number {
  if (totalKeys === 0) return 100;

  const errorWeight = 15;
  const warningWeight = 5;
  const infoWeight = 1;

  let deductions = 0;
  for (const issue of issues) {
    if (issue.severity === 'error') deductions += errorWeight;
    else if (issue.severity === 'warning') deductions += warningWeight;
    else deductions += infoWeight;
  }

  const score = Math.max(0, 100 - deductions);
  return score;
}

/**
 * Run all validation checks against the parsed env vars.
 */
export function validate(
  envVars: EnvVar[],
  exampleVars: EnvVar[],
  envPath: string,
  examplePath: string
): CheckResult {
  const issues: ValidationIssue[] = [];
  const envMap = toMap(envVars);
  const exampleMap = toMap(exampleVars);

  // ──────────────────────────────────────────────────────────────────────────
  // 1. Missing vars — keys in .env.example not present in .env
  // ──────────────────────────────────────────────────────────────────────────
  for (const [key] of exampleMap) {
    if (!envMap.has(key)) {
      issues.push({
        type: 'missing',
        severity: 'error',
        key,
        message: 'Missing — required by .env.example',
      });
    }
  }

  // ──────────────────────────────────────────────────────────────────────────
  // 2. Extra vars — keys in .env not present in .env.example
  // ──────────────────────────────────────────────────────────────────────────
  for (const [key] of envMap) {
    if (!exampleMap.has(key)) {
      issues.push({
        type: 'extra',
        severity: 'info',
        key,
        message: 'Extra key — not in .env.example',
      });
    }
  }

  // Per-variable checks — only run on keys that are present in .env
  for (const [key, envVar] of envMap) {
    const { value } = envVar;

    // ────────────────────────────────────────────────────────────────────────
    // 3. Empty values
    // ────────────────────────────────────────────────────────────────────────
    if (value === '') {
      issues.push({
        type: 'empty',
        severity: 'warning',
        key,
        message: 'Value is empty',
      });
      // Skip further checks for this key — nothing else is meaningful
      continue;
    }

    // ────────────────────────────────────────────────────────────────────────
    // 4. Placeholder values
    // ────────────────────────────────────────────────────────────────────────
    if (isPlaceholder(value)) {
      issues.push({
        type: 'placeholder',
        severity: 'warning',
        key,
        message: `Looks like a placeholder: "${value}"`,
      });
    }

    // ────────────────────────────────────────────────────────────────────────
    // 5. Weak secrets — keys containing SECRET/KEY/TOKEN/PASSWORD
    //    must have values of at least MIN_SECRET_LENGTH characters
    // ────────────────────────────────────────────────────────────────────────
    if (isSecretKey(key) && value.length < MIN_SECRET_LENGTH) {
      issues.push({
        type: 'weak-secret',
        severity: 'warning',
        key,
        message: `Value too short (${value.length} chars) — use ${MIN_SECRET_LENGTH}+ for security`,
      });
    }

    // ────────────────────────────────────────────────────────────────────────
    // 6. Localhost in production-sensitive keys
    // ────────────────────────────────────────────────────────────────────────
    if (isHostKey(key) && isLocalhost(value)) {
      issues.push({
        type: 'suspicious',
        severity: 'info',
        key,
        message: `Points to localhost — common deployment mistake`,
      });
    }
  }

  // ──────────────────────────────────────────────────────────────────────────
  // Aggregate counts
  // ──────────────────────────────────────────────────────────────────────────
  const missingCount = issues.filter((i) => i.type === 'missing').length;
  const extraCount = issues.filter((i) => i.type === 'extra').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  const totalKeys = Math.max(envMap.size, exampleMap.size);
  const score = computeScore(issues, totalKeys);

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const passed = errorCount === 0;

  return {
    envPath,
    examplePath,
    issues,
    missingCount,
    extraCount,
    warningCount,
    score,
    passed,
  };
}
