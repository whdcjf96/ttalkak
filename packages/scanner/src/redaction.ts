const assignmentPattern =
  /\b([A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY|DATABASE_URL|STRIPE|TOSS)[A-Z0-9_]*)\s*=\s*(?:"[^"]*"|'[^']*'|`[^`]*`|[^\s"'`]+)/gi;

const bearerPattern = /(Authorization:\s*Bearer\s+)([A-Za-z0-9._~+/=-]{12,})/gi;

const standaloneSecretPatterns = [
  /sk_live_[A-Za-z0-9_-]{12,}/gi,
  /AKIA[0-9A-Z]{16}/g,
  /xox[baprs]-[A-Za-z0-9-]{20,}/gi
];

export function redactSensitiveText(input: string): string {
  let output = input
    .replace(assignmentPattern, (_match, key: string) => `${key}=[REDACTED]`)
    .replace(bearerPattern, (_match, prefix: string) => `${prefix}[REDACTED]`);

  for (const pattern of standaloneSecretPatterns) {
    output = output.replace(pattern, "[REDACTED]");
  }

  return output;
}

export function previewEvidence(input: string, maxLength = 240): string {
  const redacted = redactSensitiveText(input).replace(/\s+/g, " ").trim();
  return redacted.length > maxLength ? `${redacted.slice(0, maxLength)}...` : redacted;
}
