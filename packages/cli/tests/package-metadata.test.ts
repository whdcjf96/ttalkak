import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const packageRoot = dirname(fileURLToPath(new URL("../package.json", import.meta.url)));

describe("package metadata", () => {
  it("is configured as an npx-ready public CLI package", async () => {
    const packageJson = JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8"));

    expect(packageJson.name).toBe("ttalkak");
    expect(packageJson.main).toBe("dist/index.cjs");
    expect(packageJson.bin).toEqual({ ttalkak: "dist/index.cjs" });
    expect(packageJson.files).toEqual(["dist/index.cjs", "dist/index.d.ts", "dist/index.d.ts.map"]);
    expect(packageJson.publishConfig).toEqual({ access: "public" });
  });

  it("does not publish workspace protocol dependencies", async () => {
    const packageJson = JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8"));
    const publishDependencies = {
      ...(packageJson.dependencies ?? {}),
      ...(packageJson.optionalDependencies ?? {}),
      ...(packageJson.peerDependencies ?? {})
    };

    expect(JSON.stringify(publishDependencies)).not.toContain("workspace:");
  });
});
