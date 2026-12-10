---
name: push-main
description: Use when the user asks to integrate changes directly into origin/main. Commit the requested changes, fast-forward main, and push it to origin.
---

# Push Main

1. Follow repository instructions. Verify the intended `origin` and that the primary worktree (first in `git worktree list --porcelain`) is on `main`. If working from another worktree, ensure the primary worktree is clean before updating it.
2. Review and verify the requested changes. Commit only those changes or reuse the existing commit. Record its SHA.
3. Fetch `origin/main`. Compare it with local `main` and the source commit. Stop if they diverge or if the push would publish unrelated commits. Fast-forward local `main` to the newest of the three tips with `git merge --ff-only <sha>` if needed.
4. Run `git push origin main` from the primary worktree. If the remote advanced, repeat the ancestry and scope checks before retrying. Stop if branch protection rejects the push. Never force-push.
5. Verify that the remote tip from `git ls-remote --exit-code origin refs/heads/main` equals local `main` and that the source commit is an ancestor of that tip. Report the verified SHA or the blocker.
