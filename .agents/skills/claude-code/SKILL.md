---
name: claude-code
description: >-
  Guide and operational runbook for using Anthropic's Claude Code CLI tool, managing project CLAUDE.md files, running headless automation, and configuring tools and integrations.
---

# Claude Code Skill

This skill provides reference workflows and best practices for working with **Claude Code** (`@anthropic-ai/claude-code`), Anthropic's agentic command-line interface.

## Installation & Verification

Claude Code is installed globally via npm:

```bash
# Verify installation
claude --version

# Update to latest version
npm install -g --allow-scripts=@anthropic-ai/claude-code @anthropic-ai/claude-code
```

## Running Claude Code

### 1. Interactive Terminal Session
Run inside any project directory to start an interactive pair-programming session:
```bash
claude
```

### 2. Single-Prompt / Non-Interactive (Headless) Mode
To run a command and print output without opening the full interactive TUI:
```bash
claude -p "Run npm test and report any failing tests"
```

Useful flags:
* `-p, --print`: Evaluates the prompt and prints the response directly to stdout.
* `--verbose`: Shows detailed diagnostic logs and tool invocations.
* `--dangerously-skip-permissions`: Runs without interactive user confirmation prompts (use in automated CI/CD environments).

## Project Guidelines (`CLAUDE.md`)

Claude Code automatically reads a `CLAUDE.md` file located at the repository root before starting any work.

### Recommended `CLAUDE.md` Structure:
```markdown
# Project Overview
Brief description of the app, tech stack, and goals.

# Build & Test Commands
- Install: `npm install`
- Dev server: `npm run dev`
- Run tests: `npm test`
- Build: `npm run build`

# Architecture & Style Guidelines
- Code formatting conventions
- Core directories & state management
- Error handling & validation (e.g. Zod)
```

## Built-in Slash Commands in Claude Code

Inside an interactive `claude` session, use these commands:
* `/init`: Scans the repository and automatically generates a tailored `CLAUDE.md`.
* `/doctor`: Diagnoses terminal configuration, git state, and environment health.
* `/compact`: Compacts conversation history to free up context window.
* `/cost`: Displays token usage and total session cost.
* `/review`: Reviews unstaged git changes before committing.
* `/bug`: Reports an issue with Claude Code directly to Anthropic DevRel.

## Authentication & Environment

Claude Code requires an active Anthropic account or API key:
* Run `claude login` or set `ANTHROPIC_API_KEY` in your environment.
* Supports Bedrock, Vertex AI, and direct Anthropic API keys.

