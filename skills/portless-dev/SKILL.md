---
name: portless-dev
description: Start a project's local development server through Portless with a stable URL for primary, branch, and detached Git worktrees. Use when asked to launch or open a Portless dev server.
---

# Portless Dev

1. Run `scripts/start-portless` as the current user outside the sandbox, in a persistent terminal session from the project's Portless entry directory. Resolve the script path relative to this skill. Wait for the development server to be ready and identify the web URL in the output.
2. If the script reports `proxy not started`, tell the user the Portless proxy is down and ask them to run `portless proxy start`. If it reports `proxy status unknown`, tell the user the proxy could not be verified and suggest `portless doctor`.
3. In the Codex desktop app, open that URL in a visible [@Browser](plugin://browser@openai-bundled) tab. In Codex CLI, Claude, and other environments, leave Portless running and report the URL.

## Why run outside the sandbox?

Inside the sandbox, `portless doctor --json` can report a different proxy port. In one observed run, it returned `https://127.0.0.1:1355` inside the sandbox and `https://127.0.0.1` (port 443) outside it. The script probed port 1355 and reported `proxy not started` even though the proxy was running on port 443.
