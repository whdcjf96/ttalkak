import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import fg from "fast-glob";
import { detectStacks } from "./project-detector.js";
import type { ProjectContext, ProjectFile } from "./types.js";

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
  "**/prisma/**/*",
  "**/schema.prisma",
  "**/drizzle/**/*",
  "**/drizzle.config.*",
  "**/settings.py",
  "**/manage.py",
  "**/main.py",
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
  "**/fixture/**",
  "**/fixtures/**",
  "**/__fixtures__/**",
  "**/test/**",
  "**/tests/**",
  "**/__tests__/**",
  "**/e2e/**",
  "**/example/**",
  "**/examples/**"
];

type PackageJson = NonNullable<ProjectContext["packageJson"]>;

function parsePackageJson(text: string): PackageJson | undefined {
  try {
    return JSON.parse(text) as PackageJson;
  } catch {
    return undefined;
  }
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
  const paths = await fg(includeGlobs, {
    cwd: root,
    dot: true,
    onlyFiles: true,
    ignore: ignoreGlobs
  });

  const files: ProjectFile[] = [];

  for (const path of paths) {
    const absolutePath = join(root, path);
    const text = await readFile(absolutePath, "utf8").catch(() => "");
    files.push({ path, absolutePath, text });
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
    files
  };

  if (packageJson) {
    context.packageJson = packageJson;
  }

  return context;
}
