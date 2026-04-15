# env-doctor

> **Catch missing env vars before they catch you in production.**

[![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-brightgreen?logo=node.js)](https://nodejs.org)
[![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)
[![npx ready](https://img.shields.io/badge/npx-ready-blueviolet)](https://www.npmjs.com/package/env-doctor)

<img src=".github/demo.svg" alt="env-doctor terminal demo" width="740"/>

---

## Features

- **Missing variable detection** — finds every key in `.env.example` that is absent from `.env`
- **Extra variable detection** — flags keys in `.env` that have no corresponding example entry
- **Empty value warnings** — catches keys that exist but have no value set
- **Placeholder detection** — recognises dummy values like `your_key_here`, `change_me`, `xxx`, `REPLACE_ME`, `todo`, and more
- **Weak secret detection** — enforces minimum length (16 chars) on keys containing `SECRET`, `TOKEN`, `KEY`, `PASSWORD`, etc.
- **Localhost leak detection** — warns when `DATABASE_URL`, `REDIS_URL`, and similar keys point to `localhost` or `127.0.0.1`
- **Health score** — 0–100 score so you can track env quality over time
- **Side-by-side diff** — `env-doctor diff` shows at a glance which keys are present, missing, or problematic
- **JSON output** — `--json` flag for CI pipelines and scripting
- **Strict mode** — `--strict` promotes warnings to errors (exit 1)

---

## Installation

```bash
# One-off with npx (no install needed)
npx env-doctor

# Global install
npm install -g env-doctor

# Local project install
npm install --save-dev env-doctor
```

---

## Usage

### Check `.env` against `.env.example` (default)

```bash
env-doctor
```

```
  Checking .env against .env.example
  ───────────────────────────────────────────────────────

  [error]  DATABASE_URL        Missing — required by .env.example
  [error]  STRIPE_SECRET_KEY   Missing — required by .env.example
  [warn]   JWT_SECRET          Value too short (8 chars) — use 16+ for security
  [warn]   API_KEY             Looks like a placeholder: "your_api_key_here"
  [info]   DEBUG               Extra key — not in .env.example

  ───────────────────────────────────────────────────────
  Score: 62/100   2 errors · 2 warnings · 1 info
  Fix the errors above before deploying.
```

### Custom file paths

```bash
env-doctor --env .env.staging --example .env.example
env-doctor --env .env.production --example .env.sample
```

### Strict mode (warnings = errors)

```bash
env-doctor --strict
```

### Machine-readable JSON output

```bash
env-doctor --json
env-doctor --json | jq '.score'
```

### Side-by-side diff

```bash
env-doctor diff
```

```
  .env.example vs .env
  ───────────────────────────────────────────────────────

  + DATABASE_URL         present
  + REDIS_URL            present
  − STRIPE_SECRET_KEY    MISSING
  ~ JWT_SECRET           present (weak value)
  ~ API_KEY              present (placeholder)
  ? DEBUG                extra (not in .env.example)
```

---

## All flags

| Flag | Default | Description |
|------|---------|-------------|
| `--env <path>` | `.env` | Path to your env file |
| `--example <path>` | `.env.example` | Path to your example file |
| `--strict` | off | Treat warnings as errors (exit code 1) |
| `--json` | off | Output results as JSON |

---

## What it checks

| Check | Severity | Trigger |
|-------|----------|---------|
| Missing variable | **error** | Key in `.env.example` absent from `.env` |
| Extra variable | info | Key in `.env` not in `.env.example` |
| Empty value | warning | Key present but value is `""` |
| Placeholder value | warning | Value matches `your_*_here`, `change_me`, `xxx`, `REPLACE_ME`, `todo`, `<PLACEHOLDER>`, etc. |
| Weak secret | warning | Key contains `SECRET`/`TOKEN`/`KEY`/`PASSWORD` and value is shorter than 16 characters |
| Localhost leak | info | `DATABASE_URL`, `REDIS_URL`, etc. pointing to `localhost` or `127.0.0.1` |

---

## Exit codes

| Code | Meaning |
|------|---------|
| `0` | All clear — no errors (or no errors + warnings in `--strict` mode) |
| `1` | One or more errors found (or warnings in `--strict` mode) |

---

## CI Integration

```yaml
# GitHub Actions example
- name: Validate environment
  run: |
    cp .env.example .env.ci
    # fill in test values ...
    npx env-doctor --env .env.ci --strict
```

---

## License

MIT © [Mario Tavarez](https://github.com/mariotavarez)
