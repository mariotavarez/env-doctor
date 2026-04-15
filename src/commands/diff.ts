import { existsSync } from 'fs';
import { resolve } from 'path';
import ora from 'ora';
import { parseEnvFile } from '../lib/parser.js';
import { validate } from '../lib/validator.js';
import { formatDiff } from '../lib/formatter.js';

export interface DiffOptions {
  env: string;
  example: string;
}

export async function runDiff(options: DiffOptions): Promise<void> {
  const envPath = resolve(process.cwd(), options.env);
  const examplePath = resolve(process.cwd(), options.example);

  const spinner = ora({ text: 'Loading files…', color: 'cyan' }).start();
  await new Promise((r) => setTimeout(r, 200));

  if (!existsSync(envPath)) {
    spinner.fail(`File not found: ${options.env}`);
    process.exit(1);
  }

  if (!existsSync(examplePath)) {
    spinner.fail(`Example file not found: ${options.example}`);
    console.log(
      '\n  Tip: Create a .env.example to document required variables.\n'
    );
    process.exit(1);
  }

  spinner.stop();

  const envVars = parseEnvFile(envPath);
  const exampleVars = parseEnvFile(examplePath);
  const result = validate(envVars, exampleVars, options.env, options.example);

  console.log(formatDiff(exampleVars, envVars, result));
}
