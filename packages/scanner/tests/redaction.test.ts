import { describe, expect, it } from "vitest";
import { redactSensitiveText } from "../src/redaction.js";

describe("redactSensitiveText", () => {
  it("redacts likely secret assignments but keeps key names", () => {
    expect(redactSensitiveText("STRIPE_SECRET_KEY=sk_live_1234567890abcdef")).toBe(
      "STRIPE_SECRET_KEY=[REDACTED]"
    );
  });

  it("redacts bearer tokens", () => {
    expect(redactSensitiveText("Authorization: Bearer abcdef1234567890")).toBe(
      "Authorization: Bearer [REDACTED]"
    );
  });

  it("redacts standalone provider secret values", () => {
    expect(redactSensitiveText("const key = 'sk_live_1234567890abcdef';")).toBe(
      "const key = '[REDACTED]';"
    );
  });
});
