export { ruleCatalog, type RuleMeta } from "./catalog.js";

import { ruleCatalog, type RuleMeta } from "./catalog.js";

export function getRuleMeta(ruleId: string): RuleMeta {
  const rule = ruleCatalog.find((item) => item.ruleId === ruleId);

  if (!rule) {
    throw new Error(`Unknown rule id: ${ruleId}`);
  }

  return rule;
}
