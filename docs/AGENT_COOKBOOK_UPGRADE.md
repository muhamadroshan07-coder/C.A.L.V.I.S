# C.A.L.V.I.S. Agent Cookbook Upgrade

This adapts selected OpenRouter Agent Cookbook patterns to the existing C.A.L.V.I.S. architecture. It does not replace the public no-login GitHub Pages app or expose local computer access through the public Edge Function.

## Included in this change

- Shared Jev Decisions API permission evaluator for Claude Code, Codex CLI and Cursor hooks.
- OpenCode permission plugin using the same evaluator.
- Deterministic pre-filter: only a narrow allowlist of read-only inspection commands and common project test commands are eligible for Jev review.
- High-risk commands, credential paths, shell composition, unknown commands, network commands, deployments, package installation/publishing and Git remote/destructive operations always remain on the normal approval path.
- Fail-closed behavior: missing key, timeout, API error, malformed response or low confidence means ask; Jev never overrides host deny rules.
- Configuration examples for supported coding-agent hooks.

## Install on the local Mac

1. Install Bun and verify bun --version.
2. Keep the local .env ignored by Git. Add OPENROUTER_API_KEY there; never commit it or paste it into chat.
3. Keep the coding agent's own permission prompts enabled. Do not enable unrestricted shell access.
4. Register only the hook for the coding agent you actually use.
5. Test harmless commands first. Verify risky commands still prompt and Jev outages also prompt.

The Jev Decisions API is paid per request even if the coding model uses a free route. Check current OpenRouter pricing and limits before enabling it.

## Claude Code

Add to project-local .claude/settings.json:

```json
{
  "hooks": {
    "PermissionRequest": [{
      "matcher": "Bash",
      "hooks": [{
        "type": "command",
        "command": "bun ./agent-guard/jev-guard.ts",
        "timeout": 15
      }]
    }]
  }
}
```

## Codex CLI

Add to project-local .codex/hooks.json:

```json
{
  "hooks": {
    "PermissionRequest": [{
      "matcher": "Bash",
      "hooks": [{
        "type": "command",
        "command": "bun ./agent-guard/jev-guard.ts",
        "statusMessage": "C.A.L.V.I.S. checking command safety",
        "timeout": 15
      }]
    }]
  }
}
```

Review and trust project-local hooks in Codex before relying on them.

## Cursor

Add to project-local .cursor/hooks.json:

```json
{
  "version": 1,
  "hooks": {
    "beforeShellExecution": [{
      "command": "CALVIS_HOOK_CLIENT=cursor bun ./agent-guard/jev-guard.ts",
      "timeout": 15,
      "failClosed": true
    }]
  }
}
```

## OpenCode

Keep shell permissions set to ask in opencode.json:

```json
{
  "permission": {
    "shell": "ask"
  }
}
```

Copy agent-guard/opencode-plugin.ts and agent-guard/jev-guard.ts into .opencode/plugins/. Install the matching OpenCode plugin type package in the local development environment for editor type-checking.

## Security boundaries

Jev is an advisory classifier, not a security boundary. The deterministic filter is the boundary for auto-approval, and it intentionally favors extra prompts over permissive parsing. A test command can still execute project code; use this only in repositories whose code and dependencies you trust. Keep the agent's own deny rules. Never auto-approve deletion, credential access, system settings, network transfer, external messages, deployments, Git pushes, package publishing, database mutations or other consequential actions.

This hook only evaluates shell permission requests. It does not grant the agent file-system, browser, camera, screen, account or network permissions by itself.

## Cookbook capabilities: implementation status

| Capability | Status in C.A.L.V.I.S. |
|---|---|
| Jev command permission hooks | Added for Claude Code, Codex CLI, Cursor and OpenCode as an optional local integration; requires local configuration and Jev API billing |
| Deterministic risk filtering | Added; only an allowlist of low-impact read/test commands is eligible for Jev review; unknown and consequential commands remain manual |
| Multi-model specialist routing | Hosted Assistant/Study/Coding/Research modes and local Planner/Researcher/Coder/Reviewer roles support server-side model IDs; default is openrouter/free with free-route fallback |
| Multi-agent workflow | Added bounded Planner → Specialist → Reviewer flow; at most three model calls and no autonomous shell/file actions |
| Automatic code review | Added local read-only endpoint for code explicitly submitted by the user; it does not execute tests or edit files |
| RAG and indexed document memory | Added local SQLite FTS5 chunk indexing and retrieval; lexical retrieval, not vector embeddings |
| Loop/stuck-agent detection | Added repeated-output fingerprint check plus a fixed three-call maximum |
| Personal diary/calendar/mood | Added browser-local diary entries, local reminders and self-reported mood check-ins; no Google/Apple account connection or automatic emotion inference |
| “Hey Thursday” wake phrase | Added as an opt-in browser speech-recognition mode; requires mic permission, supported browser, active tab and user action to arm |
| Image/audio/video generation | Not enabled by this change; provider/model availability and cost vary |

## What this does not do

The browser workspace cannot execute shell commands, access arbitrary Mac files, click websites or control the desktop. The local Agent Lab receives only text/code explicitly submitted by the user. The reviewer returns advice and does not auto-apply patches. The personal calendar is local-only; no Google/Apple Calendar OAuth integration or closed-browser notifications are included. Mood is self-reported and is not inferred from voice, face or writing.
## Validation checklist

- [x] GitHub Actions checked browser JavaScript syntax, Python compilation/tests and Edge Function types for the validated commit\n- [ ] Bun hooks and microphone/wake phrase still need testing on the target Mac
- [ ] Hook registration tested in the actual coding-agent client
- [ ] Harmless command passes only when Jev clears the threshold
- [ ] Git push, deploy, deletion, credential path and shell composition remain prompts
- [ ] Missing key, network failure, timeout and malformed response remain prompts
- [ ] Review audit logging and cost limits before broader use

No API keys are required in GitHub Actions or the public website for this local integration.
