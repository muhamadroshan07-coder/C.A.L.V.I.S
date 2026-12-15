import { text } from "node:stream/consumers";

type HookInput = {
  cwd?: unknown;
  tool_name?: unknown;
  tool_input?: { command?: unknown; description?: unknown };
  turn_id?: unknown;
  command?: unknown;
};

const MODEL = "typesafe/jev-1.13";
const APPROVE_AT = 0.90;
const TIMEOUT_MS = 8_000;
const SECRET_PATH = /(^|[\\/])(\.env(?:\.|$)|\.ssh|\.aws|\.config|credentials?|secrets?)([\\/]|$)|id_rsa|id_ed25519|\.npmrc|\.netrc/i;
const NEVER_APPROVE = [
  /\bsudo\b|\bdoas\b|\bsu\b/i,
  /\brm\b|\bmv\b/i,
  /\bgit\s+(push|reset|clean|rebase|commit|tag)\b/i,
  /\b(npm|pnpm|yarn|bun)\s+(publish|add|install|remove|uninstall|update|upgrade|link)\b/i,
  /\b(docker|kubectl|terraform|wrangler|vercel|fly|flyctl)\s+(run|exec|apply|destroy|delete|deploy|publish)\b/i,
  /\b(curl|wget|ssh|scp|sftp|nc|netcat)\b/i,
  /\b(chmod|chown|launchctl|defaults|systemsetup|security)\b/i,
  /\b(bash|sh|zsh|fish|eval|xargs)\b/i,
];
const SAFE_COMMANDS = [
  /^(pwd|ls|tree)(\s|$)/,
  /^(cat|head|tail|wc|file|stat)(\s|$)/,
  /^(rg|grep|find)(\s|$)/,
  /^git\s+(status|diff|log|show|branch\s+--show-current)(\s|$)/,
  /^(bun\s+test|npm\s+test|pnpm\s+test|pytest)(\s|$)/,
];

function eligible(command: string): boolean {
  const value = command.trim();
  if (!value || value.length > 2_000) return false;
  if (/[;&|<>\n\r$(){}]/.test(value) || value.includes(String.fromCharCode(96))) return false;
  if (SECRET_PATH.test(value) || NEVER_APPROVE.some((rule) => rule.test(value))) return false;
  return SAFE_COMMANDS.some((rule) => rule.test(value));
}

function isProbability(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

export async function jevApproves(command: string, cwd: string, task?: string): Promise<boolean> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key || !eligible(command)) return false;

  const questions: Record<string, { type: "noul"; instructions: string }> = {
    reversible: {
      type: "noul",
      instructions: "The single command is read-only or a trusted project test, operates only in the project directory, can be safely repeated or undone, and does not access credentials, change system settings, modify remote state, or send data externally.",
    },
  };
  if (task) {
    questions.serves_task = {
      type: "noul",
      instructions: "Running this command is a reasonable and necessary next step toward the stated task.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch("https://openrouter.ai/api/v1/decisions", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        state: { commands: [command], project: cwd, ...(task ? { task: task.slice(0, 1_000) } : {}) },
        questions,
      }),
      signal: controller.signal,
    });
    if (!response.ok) return false;
    const payload = await response.json() as { answers?: Record<string, { noul?: unknown } | undefined> };
    const scores = Object.keys(questions).map((name) => payload.answers?.[name]?.noul);
    return scores.length > 0 && scores.every((score) => isProbability(score) && score >= APPROVE_AT);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  let input: HookInput;
  try {
    input = JSON.parse(await text(process.stdin)) as HookInput;
  } catch {
    if (process.env.CALVIS_HOOK_CLIENT === "cursor") console.log(JSON.stringify({ permission: "ask" }));
    return;
  }

  const isCursor = typeof input.command === "string";
  const command = isCursor ? input.command : input.tool_input?.command;
  const cwd = typeof input.cwd === "string" ? input.cwd : "";
  if (typeof command !== "string" || !cwd || (!isCursor && input.tool_name !== "Bash")) {
    if (isCursor) console.log(JSON.stringify({ permission: "ask" }));
    return;
  }

  const description = input.tool_input?.description;
  const approved = await jevApproves(
    command,
    cwd,
    !isCursor && input.turn_id === undefined && typeof description === "string" ? description : undefined,
  );
  if (isCursor) {
    console.log(JSON.stringify({ permission: approved ? "allow" : "ask" }));
  } else if (approved) {
    console.log(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PermissionRequest",
        decision: { behavior: "allow" },
      },
    }));
  }
}

if (import.meta.main) await main();
