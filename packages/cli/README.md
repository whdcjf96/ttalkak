# ttalkak

딸깍 만든 코드, 딸깍 배포하기 전에.

`ttalkak` is the npm CLI package for 딸깍, a local-first pre-release QA scanner for AI/vibe-coded apps.

## Usage

```bash
npx ttalkak@latest scan .
```

Run build/typecheck/lint/test checks when available:

```bash
npx ttalkak@latest scan . --run-commands
```

Run dependency audit as an explicit opt-in:

```bash
npx ttalkak@latest scan . --with-vuln-audit
```

The scanner writes `.ttalkak/report.json` in the target project. Source code is scanned locally and is not uploaded by the CLI.

## Links

- Repository: https://github.com/whdcjf96/ttalkak
- Project notes: https://github.com/whdcjf96/ttalkak/blob/main/docs/project-management.md
- Privacy model: https://github.com/whdcjf96/ttalkak/blob/main/docs/privacy.md
