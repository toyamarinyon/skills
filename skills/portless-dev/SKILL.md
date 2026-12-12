---
name: portless-dev
description: Start a project's local development server through Portless with a stable URL for primary, branch, and detached Git worktrees. Use when asked to launch or open a Portless dev server.
---

# Portless Dev

1. Run `scripts/start-portless` from the project's Portless entry directory in a persistent terminal session. Resolve the script path relative to this skill. Wait for the development server to be ready and identify the web URL in the output.
2. If the script reports `proxy not started`, tell the user the Portless proxy is down and ask them to run `portless proxy start`. If it reports `proxy status unknown`, tell the user the proxy could not be verified and suggest `portless doctor`.
3. In the Codex desktop app, open that URL in a visible [@Browser](plugin://browser@openai-bundled) tab. In Codex CLI, Claude, and other environments, leave Portless running and report the URL.
