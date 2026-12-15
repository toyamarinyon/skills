---
name: push-main
description: Use when the user asks to integrate changes directly into origin/main. Commit the requested changes and push them to origin/main.
---

# Push Main

Only in Claude Code, if the current worktree is different from the primary worktree (first in `git worktree list --porcelain`), skip the default workflow and use the Claude Code workflow below. Codex always uses the default workflow.

## Default workflow

1. Follow repository instructions. Verify the intended `origin` and that the primary worktree (first in `git worktree list --porcelain`) is on `main`. If working from another worktree, ensure the primary worktree is clean before updating it.
2. Review and verify the requested changes. Commit only those changes or reuse the existing commit. Record its SHA.
3. Fetch `origin/main`. Compare it with local `main` and the source commit. Stop if they diverge or if the push would publish unrelated commits. Fast-forward local `main` to the newest of the three tips with `git merge --ff-only <sha>` if needed.
4. Run `git push origin main` from the primary worktree. If the remote advanced, repeat the ancestry and scope checks before retrying. Stop if branch protection rejects the push. Never force-push.
5. Verify that the remote tip from `git ls-remote --exit-code origin refs/heads/main` equals local `main` and that the source commit is an ancestor of that tip. Report the verified SHA or the blocker.

## Claude Code in a linked worktree

Run all commands in the current worktree. Leave the primary worktree and local `main` untouched.

1. Follow repository instructions and verify the intended `origin`. Review and verify the requested changes. Commit only those changes or reuse the existing `HEAD`. Require a clean working tree before rebasing.
2. Run `git fetch origin refs/heads/main:refs/remotes/origin/main`. Review `git log --oneline origin/main..HEAD` and stop if it includes unrelated commits.
3. If `git rev-list --count HEAD..origin/main` is positive, run `git rebase --no-update-refs origin/main`. On conflict, stop and report the blocker without pushing. Recheck the outgoing commits and verify the rebased changes. Record the resulting `HEAD` SHA.
4. Run `git push origin HEAD:refs/heads/main`. If the remote advanced, repeat from step 2 before retrying. Stop if branch protection rejects the push. Never force-push.
5. Verify that `git ls-remote --exit-code origin refs/heads/main` returns the recorded SHA. Report any mismatch. On verified success, report the SHA and tell the user to run `git pull` on `main` in the primary worktree.
