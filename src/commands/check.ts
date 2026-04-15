import { existsSync } from 'fs';
import { resolve } from 'path';
import ora from 'ora';
import { parseEnvFile } from '../lib/parser.js';
import { validate } from '../lib/validator.js';
import { formatCheckResult, formatSummaryBox, formatJson } from '../lib/formatter.js';
import type { CheckResult } from '../types.js';

export interface CheckOptions {
  env: string;
  example: string;
  strict: boolean;
  json: boolean;
}

export async function runCheck(options: CheckOptions): Promise<void> {
  const envPath = resolve(process.cwd(), options.env);
  const examplePath = resolve(process.cwd(), options.example);

  // ── JSON mode — skip spinners, just output and exit ──────────────────────
  if (options.json) {
    if (!existsSync(envPath)) {
      const errResult: CheckResult = {
        envPath: options.env,
        examplePath: options.example,
        issues: [
          {
            type: 'missing',
            severity: 'error',
            key: '__file__',
            message: `File not found: ${options.env}`,
          },
        ],
        missingCount: 0,
        extraCount: 0,
        warningCount: 0,
        score: 0,
        passed: false,
      };
      process.stdout.write(formatJson(errResult) + '\n');
      process.exit(1);
    }

    if (!existsSync(examplePath)) {
      const errResult: CheckResult = {
        envPath: options.env,
        examplePath: options.example,
        issues: [
          {
            type: 'missing',
            severity: 'error',
            key: '__file__',
            message: `Example file not found: ${options.example}. Consider creating one.`,
          },
        ],
        missingCount: 0,
        extraCount: 0,
        warningCount: 0,
        score: 0,
        passed: false,
      };
      process.stdout.write(formatJson(errResult) + '\n');
      process.exit(1);
    }

    const envVars = parseEnvFile(envPath);
    const exampleVars = parseEnvFile(examplePath);
    const result = validate(envVars, exampleVars, options.env, options.example);
    process.stdout.write(formatJson(result) + '\n');

    const effectivePassed = options.strict
      ? result.issues.filter((i) => i.severity === 'error' || i.severity === 'warning').length === 0
      : result.passed;

    process.exit(effectivePassed ? 0 : 1);
  }

  // ── Interactive mode ─────────────────────────────────────────────────────
  const spinner = ora({
    text: `Scanning ${options.env}…`,
    color: 'cyan',
  }).start();

  // Small pause so the spinner is visible even on fast machines
  await new Promise((r) => setTimeout(r, 300));

  // Check if .env exists
  if (!existsSync(envPath)) {
    spinner.fail(`File not found: ${options.env}`);
    process.exit(1);
  }

  // Check if .env.example exists
  if (!existsSync(examplePath)) {
    spinner.warn(`Example file not found: ${options.example}`);
    console.log(
      '\n  Tip: Create a .env.example to document required variables.\n' +
        '       e.g.  cp .env .env.example  then blank out the secret values.\n'
    );
    process.exit(1);
  }

  spinner.text = 'Validating variables…';
  await new Promise((r) => setTimeout(r, 200));

  const envVars = parseEnvFile(envPath);
  const exampleVars = parseEnvFile(examplePath);
  const result = validate(envVars, exampleVars, options.env, options.example);

  spinner.stop();

  // Print main result block
  console.log(formatCheckResult(result, options.strict));

  // Print summary banner
  console.log(formatSummaryBox(result, options.strict));
  console.log();

  const effectivePassed = options.strict
    ? result.issues.filter((i) => i.severity === 'error' || i.severity === 'warning').length === 0
    : result.passed;

  process.exit(effectivePassed ? 0 : 1);
}
