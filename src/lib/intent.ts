export type Intent =
  | { kind: "create" }
  | { kind: "deploy" }
  | { kind: "list" }
  | { kind: "redeem"; asset: string }
  | { kind: "supply"; asset: string; amt: string }
  | { kind: "swap"; asset: string; amt: string }
  | { kind: "view" }
  | { kind: "unknown" };

/** Map a free-text prompt to a structured intent (best-effort, ported verbatim). */
export function parseIntent(input: string): Intent {
  const t = input.toLowerCase();
  const amt = (t.match(/([0-9][0-9,.]*)/) || [])[1] || "";
  const asset =
    ["usdc", "weth", "usdt", "wsteth"].find((a) => t.includes(a))?.toUpperCase() || "USDC";
  if (/(create|launch|spin up|new).*(vault)|i want.*vault/.test(t)) return { kind: "create" };
  if (/(deploy).*(vault|treasury)/.test(t)) return { kind: "deploy" };
  if (/(redeem|withdraw|exit).*(queue|illiquid|how)|how do .*redeem/.test(t))
    return { kind: "redeem", asset };
  if (/(supply|lend|allocate).*(aave)|aave/.test(t)) return { kind: "supply", asset, amt };
  if (/swap|trade/.test(t)) return { kind: "swap", asset, amt };
  if (/(nav|aum|rate|status|health|paused|fees|tvl)/.test(t)) return { kind: "view" };
  if (/(vault|list|all)/.test(t)) return { kind: "list" };
  return { kind: "unknown" };
}

export const INTENT_LABEL: Record<Intent["kind"], string> = {
  create: "Create a new vault",
  deploy: "Self-deploy (CLI)",
  supply: "Supply",
  swap: "Swap",
  redeem: "Queued redemption",
  view: "Vault status",
  list: "List all vaults",
  unknown: "Couldn't map to action",
};
