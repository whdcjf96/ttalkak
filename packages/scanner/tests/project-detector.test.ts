import { mkdir, mkdtemp, symlink, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it, vi } from "vitest";

const readFailure = vi.hoisted(() => ({ path: "" }));
const sortProbe = vi.hoisted(() => ({ reverse: false }));

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();

  return {
    ...actual,
    readFile: async (path: Parameters<typeof actual.readFile>[0], ...args: Parameters<typeof actual.readFile> extends [unknown, ...infer Rest] ? Rest : never) => {
      if (path === readFailure.path) {
        throw new Error("EACCES: sensitive local path");
      }

      return actual.readFile(path, ...args);
    }
  };
});

vi.mock("fast-glob", async (importOriginal) => {
  const actual = await importOriginal<typeof import("fast-glob")>();

  return {
    ...actual,
    default: async (...args: Parameters<typeof actual.default>) => {
      const paths = await actual.default(...args);
      return sortProbe.reverse ? [...paths].reverse() : paths;
    }
  };
});

import { detectProjectCommands } from "../src/command-runner.js";
import * as projectContext from "../src/project-context.js";

const { createProjectContext } = projectContext;
const execFileAsync = promisify(execFile);

describe("createProjectContext", () => {
  it("detects Next.js and Prisma from package and schema files", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-next-"));
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({
        name: "demo-next",
        dependencies: {
          next: "16.0.0",
          react: "19.0.0",
          prisma: "6.0.0"
        }
      })
    );
    await writeFile(join(root, "schema.prisma"), "model User { id String @id }");

    const context = await createProjectContext(root);

    expect(context.projectName).toBe("demo-next");
    expect(context.detectedStacks).toEqual(expect.arrayContaining(["nextjs", "react", "prisma"]));
  });

  it("detects Astro projects and includes Astro privacy pages", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-astro-"));
    await mkdir(join(root, "src", "pages"), { recursive: true });
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "astro-blog", dependencies: { astro: "5.0.0" } })
    );
    await writeFile(join(root, "src", "pages", "privacy.astro"), "<h1>Privacy</h1>");

    const context = await createProjectContext(root);

    expect(context.detectedStacks).toContain("astro");
    expect(context.files.map((file) => file.path)).toContain("src/pages/privacy.astro");
  });

  it("excludes gitignored files, generated output, worktrees, and co-located tests", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-ignore-"));
    await execFileAsync("git", ["init"], { cwd: root });
    await mkdir(join(root, "src"), { recursive: true });
    await mkdir(join(root, ".vercel", "output", "src"), { recursive: true });
    await mkdir(join(root, ".claude", "worktrees", "copy", "src"), { recursive: true });
    await mkdir(join(root, "legacy", "next-reference", "src"), { recursive: true });
    await mkdir(join(root, "src", "_archive"), { recursive: true });
    await writeFile(join(root, ".gitignore"), ".env\n");
    await writeFile(join(root, ".env"), "API_KEY=ignored-local-value");
    await writeFile(join(root, "src", "live.ts"), "export const live = true;");
    await writeFile(join(root, "src", "live.test.ts"), "export const test = true;");
    await writeFile(join(root, ".vercel", "output", "src", "generated.ts"), "export {};");
    await writeFile(
      join(root, ".claude", "worktrees", "copy", "src", "duplicate.ts"),
      "export {};"
    );
    await writeFile(join(root, "legacy", "next-reference", "src", "old.ts"), "export {};");
    await writeFile(join(root, "src", "_archive", "old.ts"), "export {};");

    const context = await createProjectContext(root);
    const paths = context.files.map((file) => file.path);

    expect(paths).toContain("src/live.ts");
    expect(paths).not.toEqual(
      expect.arrayContaining([
        ".env",
        "src/live.test.ts",
        ".vercel/output/src/generated.ts",
        ".claude/worktrees/copy/src/duplicate.ts",
        "legacy/next-reference/src/old.ts",
        "src/_archive/old.ts"
      ])
    );
  });

  it("keeps tracked files even when a gitignore pattern also matches them", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-tracked-env-"));
    await execFileAsync("git", ["init"], { cwd: root });
    await writeFile(join(root, ".gitignore"), ".env\n");
    await writeFile(join(root, ".env"), "API_KEY=tracked-secret-value");
    await execFileAsync("git", ["add", "-f", ".env"], { cwd: root });

    const context = await createProjectContext(root);

    expect(context.files.map((file) => file.path)).toContain(".env");
  });

  it("does not classify every Python project as FastAPI", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-django-"));
    await writeFile(join(root, "manage.py"), "");
    await writeFile(join(root, "settings.py"), "DEBUG = False");

    const context = await createProjectContext(root);

    expect(context.detectedStacks).toContain("django");
    expect(context.detectedStacks).not.toContain("fastapi");
  });

  it("detects nested workspace apps and ignores fixture-like directories by default", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-mono-"));
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "mono" }));

    await mkdir(join(root, "apps", "web", "app"), { recursive: true });
    await writeFile(
      join(root, "apps", "web", "package.json"),
      JSON.stringify({
        name: "web",
        dependencies: {
          next: "16.0.0",
          react: "19.0.0",
          "react-dom": "19.0.0"
        }
      })
    );
    await writeFile(join(root, "apps", "web", "next.config.mjs"), "export default {};");
    await writeFile(join(root, "apps", "web", "app", "page.tsx"), "export default function Page() {}");

    await mkdir(join(root, "fixtures", "django-risky-app", "project"), { recursive: true });
    await writeFile(
      join(root, "fixtures", "django-risky-app", "project", "settings.py"),
      "DEBUG = True"
    );

    const context = await createProjectContext(root);

    expect(context.detectedStacks).toEqual(expect.arrayContaining(["nextjs", "react"]));
    expect(context.detectedStacks).not.toContain("django");
    expect(context.files.map((file) => file.path)).not.toContain(
      "fixtures/django-risky-app/project/settings.py"
    );
  });

  it("includes deployment policy documents needed by ops checks", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-policy-"));
    await mkdir(join(root, "docs"), { recursive: true });
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "policy-demo" }));
    await writeFile(join(root, "docs", "privacy.md"), "# Privacy");

    const context = await createProjectContext(root);

    expect(context.files.map((file) => file.path)).toContain("docs/privacy.md");
  });

  it("includes ordinary Python modules and root middleware while preserving ignored directories", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-context-"));
    await mkdir(join(root, "routers"), { recursive: true });
    await mkdir(join(root, "users"), { recursive: true });
    await mkdir(join(root, "tests"), { recursive: true });
    await mkdir(join(root, "fixtures"), { recursive: true });
    await mkdir(join(root, "build"), { recursive: true });
    await mkdir(join(root, ".venv"), { recursive: true });
    await mkdir(join(root, "node_modules"), { recursive: true });
    await writeFile(join(root, "routers", "payment.py"), "def payment(): pass");
    await writeFile(join(root, "users", "views.py"), "def view(): pass");
    await writeFile(join(root, "middleware.ts"), "export function middleware() {}");
    await writeFile(join(root, "tests", "ignored.py"), "DEBUG = True");
    await writeFile(join(root, "fixtures", "ignored.py"), "DEBUG = True");
    await writeFile(join(root, "build", "ignored.py"), "DEBUG = True");
    await writeFile(join(root, ".venv", "ignored.py"), "DEBUG = True");
    await writeFile(join(root, "node_modules", "ignored.py"), "DEBUG = True");

    const context = await createProjectContext(root);
    const paths = context.files.map((file) => file.path);

    expect(paths).toEqual(expect.arrayContaining(["routers/payment.py", "users/views.py", "middleware.ts"]));
    expect(paths).not.toEqual(
      expect.arrayContaining([
        "tests/ignored.py",
        "fixtures/ignored.py",
        "build/ignored.py",
        ".venv/ignored.py",
        "node_modules/ignored.py"
      ])
    );
  });

  it("does not traverse symlinks to files or directories outside the project root", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-context-"));
    const outside = await mkdtemp(join(tmpdir(), "ttalkak-outside-"));
    await mkdir(join(root, "api"), { recursive: true });
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(outside, "outside.ts"), "export const outside = true;");
    await writeFile(join(outside, "outside.py"), "DEBUG = True");
    await symlink(join(outside, "outside.ts"), join(root, "api", "linked.ts"));
    await symlink(outside, join(root, "src", "external"));

    const context = await createProjectContext(root);
    const paths = context.files.map((file) => file.path);

    expect(paths).not.toContain("api/linked.ts");
    expect(paths).not.toContain("src/external/outside.py");
  });

  it("records oversized files as skipped without reading them", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-context-"));
    await mkdir(join(root, "routers"), { recursive: true });
    await writeFile(join(root, "routers", "oversized.py"), "x".repeat(1_048_577));

    const context = await createProjectContext(root);
    const skippedFiles = (context as { skippedFiles?: Array<{ path: string; reason: string }> })
      .skippedFiles;

    expect(projectContext.MAX_FILE_SIZE_BYTES).toBe(1_048_576);
    expect(context.files.map((file) => file.path)).not.toContain("routers/oversized.py");
    expect(skippedFiles).toContainEqual({ path: "routers/oversized.py", reason: "too_large" });
  });

  it("records read failures as a generalized skipped reason instead of an empty file", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-context-"));
    await mkdir(join(root, "api"), { recursive: true });
    const unreadablePath = join(root, "api", "unreadable.ts");
    await writeFile(unreadablePath, "export const value = true;");
    readFailure.path = unreadablePath;

    try {
      const context = await createProjectContext(root);
      const skippedFiles = (context as { skippedFiles?: Array<{ path: string; reason: string }> })
        .skippedFiles;

      expect(context.files.map((file) => file.path)).not.toContain("api/unreadable.ts");
      expect(skippedFiles).toContainEqual({ path: "api/unreadable.ts", reason: "unreadable" });
      expect(JSON.stringify(skippedFiles)).not.toContain("sensitive local path");
    } finally {
      readFailure.path = "";
    }
  });

  it("records binary source files as skipped instead of empty analyzed files", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-context-"));
    await mkdir(join(root, "api"), { recursive: true });
    await writeFile(join(root, "api", "binary.ts"), Buffer.from([0, 1, 2, 3]));

    const context = await createProjectContext(root);

    expect(context.files.map((file) => file.path)).not.toContain("api/binary.ts");
    expect(context.skippedFiles).toContainEqual({ path: "api/binary.ts", reason: "binary" });
  });

  it("keeps binary package-manager markers for detection while recording them as skipped", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-context-"));
    await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { build: "echo build" } }));
    await writeFile(join(root, "bun.lockb"), Buffer.from([0, 1, 2, 3]));

    const context = await createProjectContext(root);

    expect(context.files).toContainEqual(
      expect.objectContaining({ path: "bun.lockb", text: "" })
    );
    expect(context.skippedFiles).toContainEqual({ path: "bun.lockb", reason: "binary" });
    expect(detectProjectCommands(context)).toContainEqual({ name: "build", command: "bun build" });
  });

  it("keeps oversized pnpm lockfiles as markers while recording them as skipped", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-context-"));
    await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { build: "echo build" } }));
    await writeFile(join(root, "pnpm-lock.yaml"), "x".repeat(1_048_577));

    const context = await createProjectContext(root);

    expect(context.files).toContainEqual(
      expect.objectContaining({ path: "pnpm-lock.yaml", text: "" })
    );
    expect(context.skippedFiles).toContainEqual({ path: "pnpm-lock.yaml", reason: "too_large" });
    expect(detectProjectCommands(context)).toContainEqual({ name: "build", command: "pnpm build" });
  });

  it("keeps every lockfile marker when its content is binary", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-context-"));
    const markers = ["pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock", "bun.lockb"];
    await writeFile(join(root, "package.json"), JSON.stringify({ scripts: { build: "echo build" } }));
    await Promise.all(
      markers.map((marker) => writeFile(join(root, marker), Buffer.from([0, 1, 2, 3])))
    );

    const context = await createProjectContext(root);

    expect(context.files.map((file) => file.path)).toEqual(expect.arrayContaining(markers));
    expect(context.skippedFiles).toEqual(
      expect.arrayContaining(markers.map((path) => ({ path, reason: "binary" })))
    );
  });

  it("sorts collected files even when glob discovery order changes", async () => {
    const root = await mkdtemp(join(tmpdir(), "ttalkak-context-"));
    await mkdir(join(root, "routers"), { recursive: true });
    await writeFile(join(root, "routers", "b.py"), "def b(): pass");
    await writeFile(join(root, "routers", "a.py"), "def a(): pass");
    sortProbe.reverse = true;

    try {
      const context = await createProjectContext(root);
      expect(context.files.map((file) => file.path)).toEqual(["routers/a.py", "routers/b.py"]);
    } finally {
      sortProbe.reverse = false;
    }
  });
});
