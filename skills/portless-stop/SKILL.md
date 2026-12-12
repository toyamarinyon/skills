---
name: portless-stop
description: Stop all development servers registered in the current Portless state while keeping the shared proxy running. Use when asked to stop or clean up running Portless dev servers.
---

# Portless Stop

Run `scripts/stop-portless` as the current user outside the sandbox, with the same Portless environment used to start the servers. Resolve the script path relative to this skill. Report the result from its output. If it exits nonzero, report which targets or checks failed and relay the script's diagnostic.
