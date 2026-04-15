import chalk from 'chalk';
import boxen from 'boxen';
import type { CheckResult, ValidationIssue, EnvVar } from '../types.js';

// ─────────────────────────────────────────────────────────────────────────────
// Severity badge helpers
// ─────────────────────────────────────────────────────────────────────────────

function errorBadge(): string {
  return chalk.bgRed.white.bold(' error ');
}

function warnBadge(): string {
  return chalk.bgYellow.black.bold(' warn  ');
}

function infoBadge(): string {
  return chalk.bgBlue.white.bold(' info  ');
}

function badge(severity: ValidationIssue['severity']): string {
  switch (severity) {
    case 'error':
      return errorBadge();
    case 'warning':
      return warnBadge();
    case 'info':
      return infoBadge();
  }
}

function colorKey(key: string, severity: ValidationIssue['severity']): string {
  switch (severity) {
    case 'error':
      return chalk.red.bold(key);
    case 'warning':
      return chalk.yellow.bold(key);
    case 'info':
      return chalk.blue.bold(key);
  }
}

function colorMessage(msg: string, severity: ValidationIssue['severity']): string {
  switch (severity) {
    case 'error':
      return chalk.red(msg);
    case 'warning':
      return chalk.yellow(msg);
    case 'info':
      return chalk.blue(msg);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Main check result formatter
// ─────────────────────────────────────────────────────────────────────────────

const DIVIDER = chalk.gray('  ' + '─'.repeat(55));

export function formatCheckResult(result: CheckResult, strict: boolean): string {
  const lines: string[] = [];

  lines.push('');
  lines.push(
    chalk.bold('  Checking ') +
      chalk.cyan(result.envPath) +
      chalk.bold(' against ') +
      chalk.cyan(result.examplePath)
  );
  lines.push(DIVIDER);
  lines.push('');

  if (result.issues.length === 0) {
    const totalVars = result.issues.length === 0 ? 'all variables' : 'all variables';
    lines.push(
      chalk.green('  ✓ All variables present and valid.')
    );
    lines.push('');
    lines.push(DIVIDER);
    lines.push(scoreLineClean(result.score));
    lines.push('');
    return lines.join('\n');
  }

  // Sort: errors first, then warnings, then info
  const sorted = [...result.issues].sort((a, b) => {
    const order = { error: 0, warning: 1, info: 2 };
    return order[a.severity] - order[b.severity];
  });

  // Calculate key column width for alignment
  const maxKeyLen = Math.max(...sorted.map((i) => i.key.length), 10);

  for (const issue of sorted) {
    const keyPadded = colorKey(issue.key.padEnd(maxKeyLen), issue.severity);
    const msg = colorMessage(issue.message, issue.severity);
    lines.push(`  ${badge(issue.severity)}  ${keyPadded}  ${msg}`);
  }

  lines.push('');
  lines.push(DIVIDER);
  lines.push(scoreLine(result, strict));
  lines.push('');

  return lines.join('\n');
}

function scoreLineClean(score: number): string {
  const scoreStr = chalk.green.bold(`Score: ${score}/100`);
  const msg = chalk.green('No issues found. ✓');
  return `  ${scoreStr}  ${msg}`;
}

function scoreLine(result: CheckResult, strict: boolean): string {
  const { score, issues, passed } = result;

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;

  const scoreColor = score >= 80 ? chalk.green : score >= 50 ? chalk.yellow : chalk.red;
  const scoreStr = scoreColor.bold(`Score: ${score}/100`);

  const parts: string[] = [];
  if (errorCount > 0) parts.push(chalk.red(`${errorCount} error${errorCount !== 1 ? 's' : ''}`));
  if (warningCount > 0) parts.push(chalk.yellow(`${warningCount} warning${warningCount !== 1 ? 's' : ''}`));
  if (infoCount > 0) parts.push(chalk.blue(`${infoCount} info`));

  const counts = parts.join(chalk.gray(' · '));

  const effectivePassed = strict
    ? issues.filter((i) => i.severity === 'error' || i.severity === 'warning').length === 0
    : passed;

  const verdict = effectivePassed
    ? chalk.green('  Looks good! Review the items above if needed.')
    : chalk.red('  Fix the errors above before deploying.');

  return `  ${scoreStr}   ${counts}\n${verdict}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Boxen summary banner
// ─────────────────────────────────────────────────────────────────────────────

export function formatSummaryBox(result: CheckResult, strict: boolean): string {
  const errorCount = result.issues.filter((i) => i.severity === 'error').length;
  const warningCount = result.issues.filter((i) => i.severity === 'warning').length;

  const effectivePassed = strict
    ? errorCount === 0 && warningCount === 0
    : result.passed;

  if (effectivePassed && result.issues.length === 0) {
    return boxen(chalk.green.bold('✓ All clear — ready to deploy!'), {
      padding: { top: 0, bottom: 0, left: 2, right: 2 },
      borderColor: 'green',
      borderStyle: 'round',
    });
  }

  if (!effectivePassed) {
    return boxen(chalk.red.bold('✗ Fix errors before deploying'), {
      padding: { top: 0, bottom: 0, left: 2, right: 2 },
      borderColor: 'red',
      borderStyle: 'round',
    });
  }

  return boxen(chalk.yellow.bold('⚠  Warnings found — review recommended'), {
    padding: { top: 0, bottom: 0, left: 2, right: 2 },
    borderColor: 'yellow',
    borderStyle: 'round',
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// JSON output
// ─────────────────────────────────────────────────────────────────────────────

export function formatJson(result: CheckResult): string {
  return JSON.stringify(result, null, 2);
}

// ─────────────────────────────────────────────────────────────────────────────
// Diff command formatter
// ─────────────────────────────────────────────────────────────────────────────

export interface DiffEntry {
  key: string;
  status: 'present' | 'missing' | 'weak' | 'placeholder' | 'empty';
}

export function formatDiff(
  exampleVars: EnvVar[],
  envVars: EnvVar[],
  result: CheckResult
): string {
  const lines: string[] = [];

  lines.push('');
  lines.push(
    chalk.bold('  ') +
      chalk.cyan('.env.example') +
      chalk.bold(' vs ') +
      chalk.cyan('.env')
  );
  lines.push(DIVIDER);
  lines.push('');

  const envMap = new Map(envVars.map((v) => [v.key, v]));
  const issueMap = new Map<string, string[]>();

  for (const issue of result.issues) {
    const existing = issueMap.get(issue.key) ?? [];
    existing.push(issue.type);
    issueMap.set(issue.key, existing);
  }

  const maxKeyLen = Math.max(...exampleVars.map((v) => v.key.length), 10);

  for (const exVar of exampleVars) {
    const { key } = exVar;
    const keyPadded = key.padEnd(maxKeyLen);
    const types = issueMap.get(key) ?? [];
    const inEnv = envMap.has(key);

    if (!inEnv) {
      lines.push(
        `  ${chalk.red('−')} ${chalk.red.bold(keyPadded)}   ${chalk.red('MISSING')}`
      );
    } else if (types.includes('weak-secret')) {
      lines.push(
        `  ${chalk.yellow('~')} ${chalk.yellow.bold(keyPadded)}   ${chalk.green('present')} ${chalk.yellow('(weak value)')}`
      );
    } else if (types.includes('placeholder')) {
      lines.push(
        `  ${chalk.yellow('~')} ${chalk.yellow.bold(keyPadded)}   ${chalk.green('present')} ${chalk.yellow('(placeholder)')}`
      );
    } else if (types.includes('empty')) {
      lines.push(
        `  ${chalk.yellow('~')} ${chalk.yellow.bold(keyPadded)}   ${chalk.green('present')} ${chalk.yellow('(empty)')}`
      );
    } else {
      lines.push(
        `  ${chalk.green('+')} ${chalk.green.bold(keyPadded)}   ${chalk.green('present')}`
      );
    }
  }

  // Extra vars only in .env
  const exampleKeys = new Set(exampleVars.map((v) => v.key));
  for (const envVar of envVars) {
    if (!exampleKeys.has(envVar.key)) {
      const keyPadded = envVar.key.padEnd(maxKeyLen);
      lines.push(
        `  ${chalk.blue('?')} ${chalk.blue.bold(keyPadded)}   ${chalk.blue('extra (not in .env.example)')}`
      );
    }
  }

  lines.push('');
  lines.push(DIVIDER);

  const total = exampleVars.length;
  const missing = exampleVars.filter((v) => !envMap.has(v.key)).length;
  const present = total - missing;

  lines.push(
    `\n  ${chalk.bold(`${present}/${total}`)} example keys present` +
      (missing > 0 ? chalk.red(`  ·  ${missing} missing`) : chalk.green('  ·  none missing'))
  );
  lines.push('');

  return lines.join('\n');
}
