import { getRuleMeta } from "@ttalkak/rule-catalog";
import type { Finding } from "@ttalkak/report-schema";
import { posix } from "node:path";
import { previewEvidence } from "../redaction.js";
import type { ProjectContext, ProjectFile } from "../types.js";

function lineNumberFor(text: string, pattern: RegExp): number | undefined {
  const match = pattern.exec(text);
  if (!match || match.index < 0) {
    return undefined;
  }
  return text.slice(0, match.index).split("\n").length;
}

function lineForIndex(text: string, index: number): string {
  const start = text.lastIndexOf("\n", index - 1) + 1;
  const end = text.indexOf("\n", index);
  return text.slice(start, end === -1 ? text.length : end);
}

function lineNumberForIndex(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}

function previousNonEmptyLine(text: string, index: number): string {
  const before = text.slice(0, index).split("\n").slice(0, -1).reverse();
  return before.find((line) => line.trim().length > 0) ?? "";
}

function isDefinitionOrPromptLine(line: string): boolean {
  const trimmed = line.trim();
  return (
    /\b(?:const|let|var)\s+\w*(Pattern|Prompt)\b/.test(trimmed) ||
    /^["'`]/.test(trimmed) ||
    /^(titleKo|summaryKo|whyItMattersKo|possibleIncidentKo|cursor|claude|codex):\s*["'`]/.test(
      trimmed
    )
  );
}

function firstRelevantMatch(
  text: string,
  pattern: RegExp,
  shouldSkip?: (match: RegExpExecArray) => boolean
): RegExpExecArray | null {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  const globalPattern = new RegExp(pattern.source, flags);

  for (const match of text.matchAll(globalPattern)) {
    if (match.index === undefined) {
      continue;
    }

    if (
      isDefinitionOrPromptLine(lineForIndex(text, match.index)) ||
      isDefinitionOrPromptLine(previousNonEmptyLine(text, match.index)) ||
      shouldSkip?.(match)
    ) {
      continue;
    }

    return match;
  }

  return null;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractInvocation(text: string, index: number, openParenIndex?: number): string {
  const open = openParenIndex ?? text.indexOf("(", index);
  if (open < 0) {
    return lineForIndex(text, index);
  }

  let depth = 0;
  let quote: "'" | '"' | "`" | undefined;
  let escaped = false;
  const limit = Math.min(text.length, open + 2_000);

  for (let cursor = open; cursor < limit; cursor += 1) {
    const character = text[cursor];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (character === "\\") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (character === quote) {
        quote = undefined;
      }
      continue;
    }
    if (character === "'" || character === '"' || character === "`") {
      quote = character;
      continue;
    }
    if (character === "(") {
      depth += 1;
    } else if (character === ")") {
      depth -= 1;
      if (depth === 0) {
        return text.slice(index, cursor + 1);
      }
    }
  }

  return text.slice(index, limit);
}

function finding(
  ruleId: string,
  file: ProjectFile,
  evidence: string,
  line?: number
): Finding {
  const meta = getRuleMeta(ruleId);
  const fileReference = line === undefined ? { path: file.path } : { path: file.path, line };
  const result: Finding = {
    ruleId,
    severity: meta.defaultSeverity,
    confidence: meta.defaultConfidence,
    category: meta.category,
    titleKo: meta.titleKo,
    summaryKo: meta.summaryKo,
    whyItMattersKo: meta.whyItMattersKo,
    possibleIncidentKo: meta.possibleIncidentKo,
    files: [fileReference],
    evidence: previewEvidence(evidence),
    fixPrompt: meta.fixPrompt
  };

  if (meta.standards) {
    result.standards = meta.standards;
  }

  return result;
}

function hasRateLimit(text: string): boolean {
  return /rateLimit|ratelimit|limiter|throttle|slowapi|django-ratelimit|express-rate-limit|@upstash\/ratelimit/i.test(
    text
  );
}

function isSensitiveRoute(value: string): boolean {
  return /(^|[\/'"`.])(login|signin|sign-in|signup|sign-up|register|password|reset|checkout|payment|billing|webhook|contact)([\/'"`.-]|$)/i.test(
    value
  );
}

function isServerRoute(file: ProjectFile): boolean {
  if (/^[\s;]*["']use client["']/m.test(file.text)) {
    return false;
  }

  return (
    /(^|\/)route\.(?:ts|js)$/.test(file.path) ||
    /(^|\/)api\//.test(file.path) ||
    /(^|\/)(?:server|backend)\//.test(file.path) ||
    /\.controller\.(?:ts|js)$/.test(file.path) ||
    /(^|\/)(?:views?|routers?)\.py$/.test(file.path) ||
    /(^|\/)(?:views?|routers?|api)\/.*\.py$/.test(file.path)
  );
}

function handlesPostRequest(text: string): boolean {
  return (
    /\b(?:export\s+)?(?:async\s+)?function\s+POST\b/.test(text) ||
    /\bPOST\s*[:=]/.test(text) ||
    /@(?:Post|\w+\.post)\s*\(/i.test(text) ||
    /\b(?:router|app)\.post\s*\(/i.test(text) ||
    /\b(?:async\s+)?def\s+post\b/i.test(text)
  );
}

function declaredRouteSurface(file: ProjectFile): string {
  const routes = [file.path];
  const routeDeclaration =
    /(?:@(?:Controller|Post)|@\w+\.post|(?:router|app)\.post)\s*\(\s*["'`]([^"'`]+)["'`]/gi;

  for (const match of file.text.matchAll(routeDeclaration)) {
    if (match[1]) {
      routes.push(match[1]);
    }
  }

  return routes.join("\n");
}

function isKnownControlledHtml(file: ProjectFile, match: RegExpExecArray): boolean {
  const index = match.index ?? 0;
  const tailStart = index + Math.max(match[0]?.length ?? 0, 1);
  const nextSink = /dangerouslySetInnerHTML|\.innerHTML\s*=/.exec(file.text.slice(tailStart));
  const sinkEnd = nextSink?.index === undefined ? index + 800 : tailStart + nextSink.index;
  const currentSink = file.text.slice(index, Math.min(file.text.length, sinkEnd, index + 800));

  return (
    /dangerouslySetInnerHTML[\s\S]{0,300}?__html\s*:\s*t\.raw\s*\(/.test(currentSink) ||
    (/GoogleTagManager/i.test(file.path) &&
      /https:\/\/www\.googletagmanager\.com\/gtm\.js/.test(currentSink))
  );
}

function isValidatedIntegerRaw(text: string, match: RegExpExecArray): boolean {
  const variable = match[1];
  if (!variable) {
    return false;
  }

  const escaped = escapeRegExp(variable);
  const integerCheck = new RegExp(`Number\\.isInteger\\(\\s*${escaped}\\s*\\)`);
  const lowerBoundCheck = new RegExp(
    `(?:${escaped}\\s*<\\s*1|${escaped}\\s*<=\\s*0|0\\s*>?=\\s*${escaped})`
  );

  return integerCheck.test(text) && lowerBoundCheck.test(text);
}

function hasChildProcessImport(text: string): boolean {
  return /(?:from\s+|require\s*\(\s*)["'](?:node:)?child_process["']/.test(text);
}

function childProcessNamespaces(text: string): string[] {
  const names = new Set<string>();
  const importPattern =
    /import\s+(?:\*\s+as\s+)?([A-Za-z_$][\w$]*)\s+from\s+["'](?:node:)?child_process["']/g;
  const requirePattern =
    /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*require\s*\(\s*["'](?:node:)?child_process["']\s*\)/g;

  for (const match of text.matchAll(importPattern)) {
    if (match[1]) {
      names.add(match[1]);
    }
  }
  for (const match of text.matchAll(requirePattern)) {
    if (match[1]) {
      names.add(match[1]);
    }
  }

  return [...names];
}

function isFixedCommandInvocation(invocation: string): boolean {
  const literal = String.raw`(?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\`(?:\\.|[^\`$])*\`)`;
  if (/^(?:exec|execSync)\s*\(/.test(invocation)) {
    return new RegExp(`^(?:exec|execSync)\\s*\\(\\s*${literal}\\s*(?:,|\\))`, "s").test(
      invocation
    );
  }

  if (/^(?:spawn|spawnSync)\s*\(/.test(invocation)) {
    const fixedExecutable = new RegExp(
      `^(?:spawn|spawnSync)\\s*\\(\\s*${literal}\\s*(?:,|\\))`,
      "s"
    ).test(invocation);
    return fixedExecutable && !/shell\s*:\s*true/.test(invocation);
  }

  return false;
}

function authCookieName(invocation: string, openParenOffset: number): string | undefined {
  const argumentsText = invocation.slice(openParenOffset + 1);
  return argumentsText.match(/^\s*(?:key\s*=\s*)?["']([^"']+)["']/)?.[1];
}

function secureCookieOptionsDeclaration(text: string, name: string): boolean {
  const declaration = new RegExp(
    `(?:export\\s+)?(?:const|let|var)\\s+${escapeRegExp(name)}(?:\\s*:[^=]+)?\\s*=\\s*\\{[\\s\\S]{0,1000}?\\}`,
    "m"
  );
  const optionsObject = text.match(declaration)?.[0];
  return Boolean(optionsObject && /httpOnly\s*:\s*true/i.test(optionsObject));
}

function importedCookieOption(
  file: ProjectFile,
  localName: string
): { exportedName: string; source: string } | undefined {
  const namedImport = /import\s*\{([\s\S]*?)\}\s*from\s*["']([^"']+)["']/g;
  for (const match of file.text.matchAll(namedImport)) {
    const source = match[2];
    if (!source) {
      continue;
    }
    for (const item of (match[1] ?? "").split(",")) {
      const [exportedName, alias] = item.trim().split(/\s+as\s+/);
      if ((alias ?? exportedName) === localName && exportedName) {
        return { exportedName, source };
      }
    }
  }

  const defaultImport = new RegExp(
    `import\\s+${escapeRegExp(localName)}\\s+from\\s+["']([^"']+)["']`
  ).exec(file.text);
  return defaultImport?.[1] ? { exportedName: localName, source: defaultImport[1] } : undefined;
}

function importResolvesTo(currentPath: string, source: string, candidatePath: string): boolean {
  if (!source.startsWith(".")) {
    return false;
  }

  const resolved = posix.normalize(posix.join(posix.dirname(currentPath), source));
  const withoutExtension = candidatePath.replace(/\.(?:ts|tsx|js|jsx|mjs|cjs|py)$/, "");
  return withoutExtension === resolved || withoutExtension === `${resolved}/index`;
}

function hasHttpOnlyCookieOptions(
  context: ProjectContext,
  file: ProjectFile,
  invocation: string
): boolean {
  if (/httpOnly\s*:\s*true|httponly\s*=\s*True/i.test(invocation)) {
    return true;
  }

  const optionNames = Array.from(
    invocation.matchAll(/\b([A-Za-z_$][\w$]*(?:Cookie)?Options)\b/gi),
    (match) => match[1]
  ).filter((name): name is string => Boolean(name));

  return optionNames.some((name) => {
    if (secureCookieOptionsDeclaration(file.text, name)) {
      return true;
    }

    const imported = importedCookieOption(file, name);
    return Boolean(
      imported &&
        context.files.some(
          (candidate) =>
            importResolvesTo(file.path, imported.source, candidate.path) &&
            secureCookieOptionsDeclaration(candidate.text, imported.exportedName)
        )
    );
  });
}

function isPinnedActionVersion(version: string): boolean {
  return /^[a-f0-9]{40}$/i.test(version);
}

export function runSecurityRules(context: ProjectContext): Finding[] {
  const findings: Finding[] = [];

  for (const file of context.files) {
    const rawSqlPattern =
      /\$(?:queryRawUnsafe|executeRawUnsafe)\b|sql\.raw\s*\(\s*(?:String\(\s*([A-Za-z_$][\w$]*)\s*\))?|\.extra\s*\(|\bquery\s*\(\s*`/m;
    const rawSqlMatch = firstRelevantMatch(file.text, rawSqlPattern, (match) =>
      isValidatedIntegerRaw(file.text, match)
    );
    if (rawSqlMatch) {
      findings.push(
        finding(
          "security.injection.raw-sql",
          file,
          rawSqlMatch[0] ?? "raw SQL execution",
          lineNumberForIndex(file.text, rawSqlMatch.index ?? 0)
        )
      );
    }

    const pythonCommandPattern = /\bsubprocess\.[\w.]+\([^)]*shell\s*=\s*True/m;
    const nodeCommandPattern = /(?<![\w.])(?:exec|execSync|spawn|spawnSync)\s*\(/m;
    const namespaces = childProcessNamespaces(file.text);
    const namespaceCommandPattern =
      namespaces.length > 0
        ? new RegExp(
            `\\b(?:${namespaces.map(escapeRegExp).join("|")})\\.(?:exec|execSync|spawn|spawnSync)\\s*\\(`,
            "m"
          )
        : undefined;
    const pythonCommandMatch = firstRelevantMatch(file.text, pythonCommandPattern);
    const directNodeCommandMatch = hasChildProcessImport(file.text)
      ? firstRelevantMatch(file.text, nodeCommandPattern, (match) =>
          isFixedCommandInvocation(extractInvocation(file.text, match.index ?? 0))
        )
      : null;
    const namespaceCommandMatch = namespaceCommandPattern
      ? firstRelevantMatch(file.text, namespaceCommandPattern, (match) =>
          isFixedCommandInvocation(
            extractInvocation(file.text, match.index ?? 0).replace(
              /^[A-Za-z_$][\w$]*\./,
              ""
            )
          )
        )
      : null;
    const nodeCommandMatch = directNodeCommandMatch ?? namespaceCommandMatch;
    const commandExecMatch = pythonCommandMatch ?? nodeCommandMatch;
    if (commandExecMatch) {
      findings.push(
        finding(
          "security.injection.command-exec",
          file,
          commandExecMatch[0] ?? "command execution",
          lineNumberForIndex(file.text, commandExecMatch.index ?? 0)
        )
      );
    }

    const xssPattern = /dangerouslySetInnerHTML|\.innerHTML\s*=/m;
    const xssMatch = firstRelevantMatch(file.text, xssPattern, (match) =>
      isKnownControlledHtml(file, match)
    );
    if (xssMatch) {
      findings.push(
        finding(
          "security.xss.dangerous-html",
          file,
          xssMatch[0] ?? "dangerous HTML rendering",
          lineNumberForIndex(file.text, xssMatch.index ?? 0)
        )
      );
    }

    const serverRequestPattern = /\b(fetch|axios\.(?:get|post|request)|requests\.get|httpx\.get)\s*\(/m;
    const userUrlPattern =
      /searchParams\.get\(['"`](?:url|uri|target|redirect|callbackUrl|webhookUrl|imageUrl)['"`]\)|req\.query\.(?:url|uri|target|redirect|callbackUrl|webhookUrl|imageUrl)|request\.query_params\.get\(['"`](?:url|uri|target|redirect|callbackUrl|webhookUrl|imageUrl)['"`]\)/i;
    const serverRequestMatch = firstRelevantMatch(file.text, serverRequestPattern);
    const userUrlMatch = firstRelevantMatch(file.text, userUrlPattern);
    if (serverRequestMatch && userUrlMatch) {
      findings.push(
        finding(
          "security.ssrf.user-controlled-url",
          file,
          userUrlMatch[0] ?? "user controlled URL request",
          lineNumberFor(file.text, userUrlPattern)
        )
      );
    }

    const cookiePattern =
      /(?:(?:cookies\(\)|\(await\s+cookies\(\)\))\.set|response\.cookies\.set|res\.cookie|set_cookie)\s*\(/gm;
    const insecureCookieMatch = Array.from(file.text.matchAll(cookiePattern)).find((match) => {
      if (match.index === undefined) {
        return false;
      }
      const openParenIndex = match.index + (match[0]?.lastIndexOf("(") ?? 0);
      const invocation = extractInvocation(file.text, match.index, openParenIndex);
      const name = authCookieName(invocation, openParenIndex - match.index);

      return (
        Boolean(name && /(session|auth|token|jwt|access|refresh|oauth)/i.test(name)) &&
        !hasHttpOnlyCookieOptions(context, file, invocation)
      );
    });
    if (insecureCookieMatch) {
      findings.push(
        finding(
          "security.cookie.insecure-session",
          file,
          insecureCookieMatch[0] ?? "session cookie without httpOnly",
          lineNumberForIndex(file.text, insecureCookieMatch.index ?? 0)
        )
      );
    }

    if (
      isServerRoute(file) &&
      isSensitiveRoute(declaredRouteSurface(file)) &&
      handlesPostRequest(file.text) &&
      !hasRateLimit(file.text)
    ) {
      findings.push(
        finding(
          "security.rate-limit.missing-sensitive-route",
          file,
          file.path,
          undefined
        )
      );
    }

    if (/^(.+\/)?next\.config\.(js|mjs|ts)$/.test(file.path)) {
      const hasSecurityHeaders =
        /Content-Security-Policy|Strict-Transport-Security|X-Frame-Options|frame-ancestors|X-Content-Type-Options|Referrer-Policy|Permissions-Policy/i.test(
          file.text
        );
      if (!hasSecurityHeaders) {
        findings.push(
          finding(
            "security.headers.missing-baseline",
            file,
            "security headers not found in Next config",
            undefined
          )
        );
      }
    }

    if (/\.github\/workflows\/.+\.ya?ml$/.test(file.path)) {
      const actionPattern = /uses:\s*([^@\s]+)@([^\s#]+)/g;
      for (const match of file.text.matchAll(actionPattern)) {
        const version = match[2] ?? "";
        if (!isPinnedActionVersion(version)) {
          findings.push(
            finding(
              "supply-chain.github-action-unpinned",
              file,
              match[0] ?? "unpinned GitHub Action",
              lineNumberForIndex(file.text, match.index ?? 0)
            )
          );
        }
      }
    }
  }

  return findings;
}
