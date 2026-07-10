import { readFile, stat } from "node:fs/promises";
import { spawn } from "node:child_process";
import { basename, join } from "node:path";
import fg from "fast-glob";
import { detectStacks } from "./project-detector.js";
import type { ProjectContext, ProjectFile, SkippedFile } from "./types.js";

export const MAX_FILE_SIZE_BYTES = 1024 * 1024;
const FILE_READ_BATCH_SIZE = 8;
const packageManagerMarkerNames = new Set([
  "pnpm-lock.yaml",
  "package-lock.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb"
]);

const includeGlobs = [
  "**/package.json",
  "**/pnpm-lock.yaml",
  "**/package-lock.json",
  "**/yarn.lock",
  "**/bun.lock",
  "**/bun.lockb",
  "**/next.config.*",
  "**/vite.config.*",
  "**/src/**/*.{ts,tsx,js,jsx,py}",
  "**/app/**/*.{ts,tsx,js,jsx,py}",
  "**/api/**/*.{ts,tsx,js,jsx,py}",
  "**/backend/**/*.{ts,tsx,js,jsx,py}",
  "**/server/**/*.{ts,tsx,js,jsx,py}",
  "**/pages/**/*.{ts,tsx,js,jsx}",
  "**/*.astro",
  "**/prisma/**/*",
  "**/schema.prisma",
  "**/drizzle/**/*",
  "**/drizzle.config.*",
  "**/settings.py",
  "**/manage.py",
  "**/main.py",
  "**/*.py",
  "middleware.{ts,js}",
  "**/.gitignore",
  "**/.github/workflows/*.{yml,yaml}",
  "**/{privacy,privacy-policy,terms,terms-of-service,개인정보}.{md,mdx,txt}",
  "**/.env",
  "**/.env.*"
];

const ignoreGlobs = [
  "**/node_modules/**",
  "**/.next/**",
  "**/dist/**",
  "**/build/**",
  "**/.git/**",
  "**/.venv/**",
  "**/venv/**",
  "**/__pycache__/**",
  "**/coverage/**",
  "**/.ttalkak/**",
  "**/.vercel/**",
  "**/.turbo/**",
  "**/.claude/worktrees/**",
  "**/.codex/worktrees/**",
  "**/out/**",
  "**/legacy/*-reference/**",
  "**/archive/**",
  "**/_archive/**",
  "**/fixture/**",
  "**/fixtures/**",
  "**/__fixtures__/**",
  "**/test/**",
  "**/tests/**",
  "**/__tests__/**",
  "**/e2e/**",
  "**/example/**",
  "**/examples/**",
  "**/*.{spec,test}.{ts,tsx,js,jsx,py}"
];

type PackageJson = NonNullable<ProjectContext["packageJson"]>;
type ProjectFileRead = {
  file?: ProjectFile;
  skippedFile?: SkippedFile;
};

function isProbablyBinary(content: Buffer): boolean {
  return content.includes(0);
}

function isPackageManagerMarker(path: string): boolean {
  return packageManagerMarkerNames.has(basename(path));
}

function skippedFileResult(
  path: string,
  absolutePath: string,
  reason: SkippedFile["reason"]
): ProjectFileRead {
  const skippedFile = { path, reason };

  if (isPackageManagerMarker(path)) {
    return {
      file: { path, absolutePath, text: "" },
      skippedFile
    };
  }

  return { skippedFile };
}

async function readProjectFile(root: string, path: string): Promise<ProjectFileRead> {
  const absolutePath = join(root, path);

  try {
    const metadata = await stat(absolutePath);

    if (metadata.size > MAX_FILE_SIZE_BYTES) {
      return skippedFileResult(path, absolutePath, "too_large");
    }

    const content = await readFile(absolutePath);

    if (isProbablyBinary(content)) {
      return skippedFileResult(path, absolutePath, "binary");
    }

    return {
      file: {
        path,
        absolutePath,
        text: content.toString("utf8")
      }
    };
  } catch {
    return skippedFileResult(path, absolutePath, "unreadable");
  }
}

function parsePackageJson(text: string): PackageJson | undefined {
  try {
    return JSON.parse(text) as PackageJson;
  } catch {
    return undefined;
  }
}

async function pathsIgnoredByGit(root: string, paths: string[]): Promise<Set<string>> {
  if (paths.length === 0) {
    return new Set();
  }

  return new Promise((resolve) => {
    const child = spawn("git", ["check-ignore", "-z", "--stdin"], {
      cwd: root,
      stdio: ["pipe", "pipe", "ignore"]
    });
    let output = "";

    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      output += chunk;
    });
    child.once("error", () => resolve(new Set()));
    child.once("close", (code) => {
      if (code !== 0 && code !== 1) {
        resolve(new Set());
        return;
      }

      resolve(new Set(output.split("\0").filter(Boolean)));
    });
    child.stdin.on("error", () => undefined);
    child.stdin.end(`${paths.join("\0")}\0`);
  });
}

function mergePackageJsons(rootPackageJson: PackageJson | undefined, files: ProjectFile[]): PackageJson | undefined {
  const packages = files
    .filter((file) => file.path.endsWith("package.json"))
    .map((file) => parsePackageJson(file.text))
    .filter((item): item is PackageJson => Boolean(item));

  if (!rootPackageJson && packages.length === 0) {
    return undefined;
  }

  const dependencies = Object.assign({}, ...packages.map((item) => item.dependencies ?? {}));
  const devDependencies = Object.assign({}, ...packages.map((item) => item.devDependencies ?? {}));
  const merged: PackageJson = {};

  if (rootPackageJson?.name) {
    merged.name = rootPackageJson.name;
  }
  if (rootPackageJson?.scripts) {
    merged.scripts = rootPackageJson.scripts;
  }
  if (Object.keys(dependencies).length > 0) {
    merged.dependencies = dependencies;
  }
  if (Object.keys(devDependencies).length > 0) {
    merged.devDependencies = devDependencies;
  }

  return merged;
}

export async function createProjectContext(root: string): Promise<ProjectContext> {
  const discoveredPaths = await fg(includeGlobs, {
    cwd: root,
    dot: true,
    onlyFiles: true,
    followSymbolicLinks: false,
    ignore: ignoreGlobs
  });
  const ignoredPaths = await pathsIgnoredByGit(root, discoveredPaths);
  const paths = discoveredPaths.filter((path) => !ignoredPaths.has(path)).sort();

  const files: ProjectFile[] = [];
  const skippedFiles: SkippedFile[] = [];

  for (let index = 0; index < paths.length; index += FILE_READ_BATCH_SIZE) {
    const batch = await Promise.all(
      paths.slice(index, index + FILE_READ_BATCH_SIZE).map((path) => readProjectFile(root, path))
    );

    for (const result of batch) {
      if (result.file) {
        files.push(result.file);
      }
      if (result.skippedFile) {
        skippedFiles.push(result.skippedFile);
      }
    }
  }

  const packageFile = files.find((file) => file.path === "package.json");
  const rootPackageJson = packageFile ? parsePackageJson(packageFile.text) : undefined;
  const packageJson = mergePackageJsons(rootPackageJson, files);
  const projectName = rootPackageJson?.name ?? basename(root);
  const detectedStacks = detectStacks(packageJson, paths);

  const context: ProjectContext = {
    root,
    projectName,
    detectedStacks,
    files,
    skippedFiles
  };

  if (packageJson) {
    context.packageJson = packageJson;
  }

  return context;
}
