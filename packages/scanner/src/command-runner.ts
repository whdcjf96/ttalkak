import { spawn } from "node:child_process";
import type { CommandResult } from "@ttalkak/report-schema";
import { redactSensitiveText } from "./redaction.js";
import type { ProjectContext } from "./types.js";

export type RunnableCommand = {
  name: CommandResult["name"];
  command: string;
};

function detectPackageManager(context: ProjectContext): "pnpm" | "npm" | "yarn" | "bun" {
  const filePaths = new Set(context.files.map((file) => file.path));

  if (filePaths.has("pnpm-lock.yaml")) {
    return "pnpm";
  }
  if (filePaths.has("yarn.lock")) {
    return "yarn";
  }
  if (filePaths.has("bun.lock") || filePaths.has("bun.lockb")) {
    return "bun";
  }
  return "npm";
}

function scriptCommand(packageManager: "pnpm" | "npm" | "yarn" | "bun", script: string): string {
  if (packageManager === "npm") {
    return `npm run ${script}`;
  }
  return `${packageManager} ${script}`;
}

export function detectProjectCommands(context: ProjectContext): RunnableCommand[] {
  const scripts = context.packageJson?.scripts ?? {};
  const packageManager = detectPackageManager(context);
  const candidates: Array<[CommandResult["name"], string]> = [
    ["build", "build"],
    ["typecheck", "typecheck"],
    ["lint", "lint"],
    ["test", "test"]
  ];

  return candidates
    .filter(([, script]) => Boolean(scripts[script]))
    .map(([name, script]) => ({
      name,
      command: scriptCommand(packageManager, script)
    }));
}

export function summarizeOutput(output: string, maxLength = 1200): string {
  const clean = redactSensitiveText(output).replace(/\u001b\[[0-9;]*m/g, "");
  return clean.length > maxLength ? `${clean.slice(0, maxLength)}...` : clean;
}

export async function runCommand(
  root: string,
  runnable: RunnableCommand,
  timeoutMs = 120_000
): Promise<CommandResult> {
  const startedAt = Date.now();

  return await new Promise<CommandResult>((resolve) => {
    const [bin, ...args] = runnable.command.split(" ");
    const child = spawn(bin ?? "pnpm", args, {
      cwd: root,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"]
    });

    let output = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      resolve({
        name: runnable.name,
        command: runnable.command,
        status: "timed_out",
        durationMs: Date.now() - startedAt,
        summary: `${runnable.name} timed out`,
        outputPreview: summarizeOutput(output)
      });
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      output += chunk.toString();
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        name: runnable.name,
        command: runnable.command,
        status: code === 0 ? "passed" : "failed",
        durationMs: Date.now() - startedAt,
        summary: code === 0 ? `${runnable.name} passed` : `${runnable.name} failed`,
        outputPreview: summarizeOutput(output)
      });
    });

    child.on("error", (error) => {
      clearTimeout(timer);
      resolve({
        name: runnable.name,
        command: runnable.command,
        status: "failed",
        durationMs: Date.now() - startedAt,
        summary: error.message,
        outputPreview: summarizeOutput(output)
      });
    });
  });
}
