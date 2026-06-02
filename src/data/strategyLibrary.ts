import type { PolicyRecord, Strategy, QuickPick } from "../types";
import { ASSET_TOKENS } from "./constants";
import policiesJson from "./policies.json";
import familyLabelsJson from "./familyLabels.json";

export const POLICY_DATA = policiesJson as PolicyRecord[];
export const FAMILY_LABELS = familyLabelsJson as Record<string, string>;

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40);

function detectAssets(d: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of ASSET_TOKENS) {
    const re = new RegExp(
      "(^|[^A-Za-z])" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^A-Za-z]|$)",
    );
    if (re.test(d) && !seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out.slice(0, 4);
}

/** Map a policy description to a [category, protocol] pair. */
function categorize(d: string): [string, string] {
  if (/^bridge|ccip|^flashloan/i.test(d))
    return /flashloan/i.test(d) ? ["Lending", "Flashloan"] : ["Bridging", "Cross-chain"];
  if (/^update.*nav|update.*exchange rate|claim fees|^claim rewards/i.test(d)) return ["Admin", "Accountant"];
  if (/toggle/i.test(d)) return ["Admin", "Accountant"];
  if (/bulk withdraw|bulk deposit/i.test(d)) return ["Admin", "Teller"];
  if (/withdraw, from queue|self withdraw|self solving|replace .*withdraw|request withdraw|cancel.*withdraw|cancel.*request/i.test(d))
    return ["Admin", "AtomicQueue"];
  if (/^rescue tokens/i.test(d)) return ["Admin", "Adapter"];
  if (/place limit order|cancel order|hypercore/i.test(d)) return ["Swaps", "HyperCore perps"];
  if (/^call MorphoFlashLoan|call MorphoFlashLoanAdapter/i.test(d)) return ["Lending", "Morpho flashloan"];
  if (/^approve/i.test(d)) {
    let p = "Approval";
    if (/morho|morpho/i.test(d)) p = "Morpho Blue";
    else if (/aave/i.test(d)) p = "Aave V3";
    else if (/uniswap/i.test(d)) p = "Uniswap V3";
    else if (/magpie/i.test(d)) p = "Magpie";
    else if (/infini/i.test(d)) p = "Infini Gateway";
    else if (/\busds\b|spark|sky/i.test(d)) p = "Sky (USDS)";
    else if (/syrup/i.test(d)) p = "Maple";
    else if (/rlusd/i.test(d)) p = "Ripple (RLUSD)";
    else if (/ethena|\busde\b|susde/i.test(d)) p = "Ethena";
    else if (/cusd|cap/i.test(d)) p = "Cap Money";
    else if (/accountant/i.test(d)) p = "Accountant";
    else if (/ccip/i.test(d)) p = "Chainlink CCIP";
    else if (/balancer/i.test(d)) p = "Balancer";
    else if (/odos/i.test(d)) p = "Odos";
    else if (/aerodrome|aero/i.test(d)) p = "Aerodrome";
    else if (/curve/i.test(d)) p = "Curve";
    else if (/pendle/i.test(d)) p = "Pendle";
    else if (/fxsave|f\(x\)/i.test(d)) p = "f(x) Protocol";
    else if (/pyusd/i.test(d)) p = "PayPal (PYUSD)";
    return ["Approvals", p];
  }
  if (/morho|morpho/i.test(d)) return ["Lending", "Morpho Blue"];
  if (/aave/i.test(d)) return ["Lending", "Aave V3"];
  if (/magpie/i.test(d)) return ["Swaps", "Magpie aggregator"];
  if (/uniswap/i.test(d))
    return ["Swaps", /position manager|liquidity|collect/i.test(d) ? "Uniswap V3 LP" : "Uniswap V3"];
  if (/aerodrome|aero/i.test(d)) return ["Swaps", "Aerodrome"];
  if (/pendle/i.test(d)) return ["Stables", "Pendle"];
  if (/curve/i.test(d)) return ["Swaps", "Curve"];
  if (/^swap/i.test(d)) return ["Swaps", "DEX aggregator"];
  if (/siusd|infini/i.test(d)) return ["Stables", "Infini (siUSD)"];
  if (/\biusd\b/i.test(d)) return ["Stables", "Infini (iUSD)"];
  if (/rlusd/i.test(d)) return ["Stables", "Ripple (RLUSD)"];
  if (/\busds\b|susds|spark|sky/i.test(d)) return ["Stables", "Sky (USDS)"];
  if (/\busde\b|susde|ethena/i.test(d)) return ["Stables", "Ethena"];
  if (/cusd|cap/i.test(d)) return ["Stables", "Cap Money"];
  if (/syrup/i.test(d)) return ["Stables", "Maple (syrup)"];
  if (/fxsave/i.test(d)) return ["Stables", "f(x) Protocol"];
  if (/pyusd/i.test(d)) return ["Stables", "PayPal (PYUSD)"];
  if (/royco/i.test(d)) return ["Stables", "Royco"];
  return ["Other", "Other"];
}

export const STRATEGY_LIBRARY: Strategy[] = POLICY_DATA.map((p, i) => {
  const [category, protocol] = categorize(p.d);
  return {
    id: "pol-" + String(i).padStart(4, "0") + "-" + slug(p.d),
    name: p.d,
    description: "",
    category,
    protocol,
    family: p.f,
    familyLabel: FAMILY_LABELS[p.f] || p.f,
    assets: detectAssets(p.d),
    chains: [p.c],
    chain: p.c,
    target: p.t,
    selector: p.s,
    policies: 1,
    status: "audited",
  };
});

const QUICK_PICK_DESC: Record<string, string> = {
  syusd:
    "The flagship Lucidly stablecoin vault, multichain across Ethereum, Base, Arbitrum, Katana, and Plasma via the LayerZero teller. Includes Aave, Morpho, Magpie, Infini, Ethena, Sky, Ripple and more.",
  sybtc:
    "The flagship Lucidly BTC vault on Arbitrum, with Morpho-collateralised cbBTC strategies + Magpie routing.",
  "dnhl-susde-loop":
    "Delta-Neutral Hyperliquid: the on-chain sUSDe leveraged loop on Ethereum (Balancer flashloan + Odos + Ethena), paired with off-chain HL perp funding capture.",
  hypercore:
    "HyperEVM + HyperCore: limit-order / cancel / NAV updates against HyperCore perp markets, executed from a HyperEVM vault.",
  "btc-carry":
    "BTC carry across Base + Ethereum: flashloan + CCIP bridge cbBTC, cross-venue carry.",
  "eth-carry":
    "ETH/USD carry cluster on Ethereum: flashloan + CCIP bridge WETH, basis trading.",
  "aero-lp-mm":
    "Concentrated Aerodrome LP market-making on Base (USDC/EURC pair) with active rebalancing.",
  "elsa-earn": "Elsa Earn USDC on Base: automated USDC yield routing.",
  "monad-usdc-lp": "USDC LP strategy on Monad.",
};

/** One quick pick per strategy family, auto-derived. */
export const QUICK_PICKS: QuickPick[] = Object.entries(FAMILY_LABELS).map(([fam, label]) => {
  const items = STRATEGY_LIBRARY.filter((p) => p.family === fam);
  const chains = Array.from(new Set(items.map((p) => p.chain)));
  return {
    id: "qp-" + fam,
    name: label,
    featured: fam === "syusd",
    description: QUICK_PICK_DESC[fam] || "",
    ids: items.map((p) => p.id),
    chains,
  };
});

export const CATALOG_ID = (id: string) => STRATEGY_LIBRARY.find((s) => s.id === id);
export const auditedCount = () => STRATEGY_LIBRARY.length;
