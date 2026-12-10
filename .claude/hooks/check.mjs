#!/usr/bin/env node
// Stop hook: runs `npm run check` (typecheck + unit tests) whenever Claude finishes a turn.
// Exit 2 with the output tail on stderr makes Claude keep working until the checks pass.
// If stop_hook_active is true, Claude is already continuing because of this hook: report, but allow the stop.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TAIL_LINES = 40;

let input = {};
try {
  const raw = readFileSync(0, "utf8");
  if (raw.trim()) input = JSON.parse(raw);
} catch {
  // No or invalid stdin: run the check anyway.
}

const projectDir =
  process.env.CLAUDE_PROJECT_DIR ?? resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const result = spawnSync("npm", ["run", "check"], {
  cwd: projectDir,
  encoding: "utf8",
  env: { ...process.env, FORCE_COLOR: "0" },
  maxBuffer: 64 * 1024 * 1024,
});

if (result.status === 0) process.exit(0);

const output = `${result.stdout ?? ""}${result.stderr ?? ""}${result.error ? String(result.error) : ""}`;
const tail = output.trimEnd().split("\n").slice(-TAIL_LINES).join("\n");

if (input.stop_hook_active === true) {
  process.stderr.write(`npm run check is still failing (stop allowed to avoid a loop):\n${tail}\n`);
  process.stdout.write(
    JSON.stringify({ systemMessage: "Stop hook: npm run check is still failing. See the output above." }) + "\n",
  );
  process.exit(0);
}

process.stderr.write(`npm run check failed. Fix it before stopping.\n${tail}\n`);
process.exit(2);
