import type { DeploymentDecision } from "@ttalkak/report-schema";

export function decisionLabel(decision: DeploymentDecision): string {
  switch (decision) {
    case "block":
      return "배포 막기";
    case "fix":
      return "고치고 배포";
    case "review":
      return "확인 필요";
    case "pass":
      return "통과";
  }
}
