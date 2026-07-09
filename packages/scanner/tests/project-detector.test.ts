import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createProjectContext } from "../src/project-context.js";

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
});
