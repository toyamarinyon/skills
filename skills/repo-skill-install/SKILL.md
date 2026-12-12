---
name: repo-skill-install
description: Install a GitHub skill for Codex and Claude Code within a Git worktree. Use when asked to add a Git-managed, repository-scoped, or project-scoped skill for either agent.
---

# Install a repository-scoped skill

Run the bundled `scripts/install.mts` with Node.js. Resolve the script path relative to this skill directory and run it from the target worktree, or append `--target <path>` for an explicitly requested worktree.

- Run `node <script> --repo <owner/repo>` to install all skills directly under the source repository’s root `skills/` directory.
- To select a specific skill or collection, append `--path <skill-directory>`. For a GitHub directory URL, pass its repository, directory, and ref as separate arguments. Append `--ref <ref>` when specified.
- For an OpenAI curated skill name, use `--repo openai/skills --path skills/.curated/<name>`.

Report the result in the user's language. On success, report the installed paths, the Claude Code links, and any Git status or ignore rules shown by the script. On failure, report the error. Stage or commit only when requested.
