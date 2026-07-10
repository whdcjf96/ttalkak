import type { DetectedStack } from "./types.js";

type PackageLike = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

export function detectStacks(
  packageJson: PackageLike | undefined,
  filePaths: string[]
): DetectedStack[] {
  const deps = {
    ...packageJson?.dependencies,
    ...packageJson?.devDependencies
  };

  const stacks = new Set<DetectedStack>();

  if (deps.next || filePaths.some((path) => /(^|\/)next\.config\./.test(path))) {
    stacks.add("nextjs");
  }
  if (deps.vite || filePaths.some((path) => /(^|\/)vite\.config\./.test(path))) {
    stacks.add("vite");
  }
  if (deps.react || deps["react-dom"]) {
    stacks.add("react");
  }
  if (deps.astro || filePaths.some((path) => path.endsWith(".astro"))) {
    stacks.add("astro");
  }
  if (deps.prisma || filePaths.some((path) => path.endsWith("schema.prisma"))) {
    stacks.add("prisma");
  }
  if (deps["drizzle-orm"] || filePaths.some((path) => /(^|\/)drizzle\.config\./.test(path))) {
    stacks.add("drizzle");
  }
  if (filePaths.some((path) => path.includes("settings.py") || path.endsWith("manage.py"))) {
    stacks.add("django");
  }
  if (
    filePaths.some(
      (path) =>
        path.endsWith("main.py") ||
        path.endsWith("app.py") ||
        path.endsWith("api.py") ||
        path.toLowerCase().includes("fastapi")
    )
  ) {
    stacks.add("fastapi");
  }

  if (stacks.size === 0) {
    stacks.add("unknown");
  }

  return [...stacks];
}
