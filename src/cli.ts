#!/usr/bin/env node
import { Command } from 'commander';
import { runCheck } from './commands/check.js';
import { runDiff } from './commands/diff.js';

const program = new Command();

program
  .name('env-doctor')
  .description('Validate your .env file against .env.example — catch missing vars before they hit production')
  .version('1.0.0');

// ─────────────────────────────────────────────────────────────────────────────
// Default command: check
// ─────────────────────────────────────────────────────────────────────────────

program
  .option('--env <path>', 'path to your .env file', '.env')
  .option('--example <path>', 'path to your .env.example file', '.env.example')
  .option('--strict', 'treat warnings as errors (exit 1)', false)
  .option('--json', 'output results as JSON (machine-readable)', false)
  .action(async (options: { env: string; example: string; strict: boolean; json: boolean }) => {
    await runCheck(options);
  });

// ─────────────────────────────────────────────────────────────────────────────
// diff subcommand
// ─────────────────────────────────────────────────────────────────────────────

program
  .command('diff')
  .description('Show a side-by-side diff of keys between .env.example and .env')
  .option('--env <path>', 'path to your .env file', '.env')
  .option('--example <path>', 'path to your .env.example file', '.env.example')
  .action(async (options: { env: string; example: string }) => {
    await runDiff(options);
  });

program.parseAsync(process.argv).catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
