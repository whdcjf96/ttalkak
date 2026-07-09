import { describe, expect, it } from "vitest";
import { getRuleMeta, ruleCatalog } from "../src/index.js";

describe("ruleCatalog", () => {
  it("contains unique rule ids", () => {
    const ids = ruleCatalog.map((rule) => rule.ruleId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("provides Korean explanation and all agent prompts", () => {
    const rule = getRuleMeta("common.secret.inline");
    expect(rule.titleKo).toContain("민감");
    expect(rule.fixPrompt.cursor).toContain("민감정보");
    expect(rule.fixPrompt.claude).toContain("민감정보");
    expect(rule.fixPrompt.codex).toContain("민감정보");
  });
});
