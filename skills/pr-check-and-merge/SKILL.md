---
name: pr-check-and-merge
description: Open or reuse a GitHub pull request, fix issues flagged by its checks, and merge after the latest commit passes. Use when the user asks to take a change or existing PR through CI and merge. Honor narrower requests to draft, review, or monitor a PR.
---

# PR Check and Merge

1. Identify the repository, intended changes, base branch, and target branch or PR. Read repository instructions and inspect the diff. Run relevant local verification. Commit only in-scope changes, push the branch, and open the PR with a summary and verification notes. Reuse an existing matching PR. Use GitHub tooling such as `gh`.
2. Check the latest PR head and its checks. With `gh`, use `gh pr view <pr> --json headRefOid,statusCheckRollup,reviewDecision,mergeStateStatus` and `gh pr checks <pr>`. While checks are pending, keep monitoring. If no checks are listed, verify whether checks are expected and whether they have appeared before treating the PR as ready.
3. For failures, read CI logs or annotations, reproduce locally when practical, fix in-scope causes, verify, and push. Repeat for the new head. Retry a transient infrastructure failure when appropriate. If an issue requires unrelated changes, permissions, or reviewer action, finish independent work and report the specific blocker.
4. Merge only after confirming all applicable checks have passed for the current head and GitHub's review and merge requirements are satisfied. Use the repository's permitted merge method and guard against the head changing between verification and merge. With `gh`, use `gh pr merge <pr> <merge-method-flag> --match-head-commit <verified-sha>` when the repository supports a direct merge. For a required merge queue, follow repository policy and monitor through merge. Respect branch protection. If merge-triggered effects such as deployment conflict with explicit instructions, obtain authorization before merging.
5. Verify the PR is merged and report its URL, the check results, any fixes, and the merge commit when available. If blocked, report the exact remaining condition and leave the PR available for follow-up.
