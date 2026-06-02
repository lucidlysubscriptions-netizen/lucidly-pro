// Pull leaves from /Users/yashish/strats/leafs/<chain>/<file>.json for every real strategy
// (skipping the explicit test vaults), tag each with {family, chain}, then re-inline into
// index.html as the SYUSD_DESCRIPTIONS replacement (now called POLICY_DATA).
// Also: remove the Base Sepolia test vault, switch chain list, and update Quick Picks
// to one-per-strategy-family.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const HTML = fileURLToPath(new URL("./index.html", import.meta.url));
const LEAFS_DIR = fileURLToPath(new URL("../../strats/leafs/", import.meta.url));

// Map filename (without extension) → { family id, family label, chain inferred from dir, skip }
// Skip the explicit test vaults per user instruction.
const FAMILY_MAP = {
  // syUSD across chains — same vault family
  "SyUsdMainnetStrategistLeafs": { family:"syusd", label:"syUSD" },
  "SyUsdArbitrumStrategistLeafs": { family:"syusd", label:"syUSD" },
  "SyUsdBaseStrategyLeafs":       { family:"syusd", label:"syUSD" },
  "SyUsdKatanaLeafs":             { family:"syusd", label:"syUSD" },
  "SyUsdPlasmaStrategyLeafs":     { family:"syusd", label:"syUSD" },
  // syBTC on Arbitrum
  "SyBtcArbitrumStrategistLeafs": { family:"sybtc", label:"syBTC" },
  "SybtcStratAStrategistLeafs":   { family:"sybtc", label:"syBTC" },
  // dnhl-susde-loop / sUSDe leveraged loop on Ethereum
  "CreateSusdeLoopStrategistLeafs": { family:"dnhl-susde-loop", label:"DNHL — sUSDe leveraged loop" },
  // BTC carry on Base + Ethereum
  "BTCCarryStrategyLeafs":            { family:"btc-carry", label:"BTC carry" },
  "BTCUSDCarryClusterStrategyLeafs":  { family:"btc-carry", label:"BTC carry" },
  // ETH carry on Ethereum
  "ETHUSDCarryClusterStrategyLeafs":  { family:"eth-carry", label:"ETH USD carry" },
  // HyperCore / HyperEVM strategy (file is named "HlCoreTestVault" but the leaves are real HyperCore ops)
  "HlCoreTestVaultStrategyLeafs":     { family:"hypercore", label:"HyperCore / HyperEVM strategy" },
  // Aerodrome LP MM on Base (sister to wbtc/weth MM template)
  "AeroLpStrateigstLeaf":             { family:"aero-lp-mm", label:"Aerodrome LP market-making" },
  // Elsa Earn USDC on Base
  "ElsaEarnUsdcStrategyLeafs":        { family:"elsa-earn", label:"Elsa Earn USDC" },
  // Monad USDC LP
  "MonUsdcLpStrategistLeafs":         { family:"monad-usdc-lp", label:"Monad USDC LP" },
  // SKIP test vaults
  "TestVaultArbitrumStrategyLeafs": { skip:true },
  "TestVault1HyperevmLeafs":        { skip:true },
};

const CHAIN_DIR_MAP = { ethereum:"Ethereum", base:"Base", arbitrum:"Arbitrum", katana:"Katana", plasma:"Plasma", monad:"Monad", hyperevm:"HyperEVM" };

const policies = [];
let skipped = 0;
for (const chainDir of readdirSync(LEAFS_DIR)) {
  const chainLabel = CHAIN_DIR_MAP[chainDir]; if (!chainLabel) continue;
  for (const file of readdirSync(LEAFS_DIR + chainDir)) {
    if (!file.endsWith(".json")) continue;
    const stem = file.replace(/\.json$/, "");
    const fam = FAMILY_MAP[stem];
    if (!fam) { console.error("unknown file (skipped):", file); skipped++; continue; }
    if (fam.skip) { console.error("skipping test vault:", file); continue; }
    const j = JSON.parse(readFileSync(LEAFS_DIR + chainDir + "/" + file, "utf8"));
    const real = (j.leafs || j.leaves || []).filter((l) => l && (l.Description || l.description));
    console.error(`  ${stem.padEnd(40)}  ${String(real.length).padStart(4)} leaves  → ${fam.family} on ${chainLabel}`);
    for (const l of real) {
      policies.push({
        d: l.Description || l.description,
        f: fam.family,
        c: chainLabel,
        t: l.TargetAddress || l.target || "",
        s: l.FunctionSelector || l.selector || "",
      });
    }
  }
}
console.error(`\ntotal policies: ${policies.length}, skipped (unknown): ${skipped}`);

// Family label lookup (used by the UI)
const FAMILIES = {};
for (const [, v] of Object.entries(FAMILY_MAP)) { if (v.skip) continue; FAMILIES[v.family] = v.label; }

// ----- compose the replacement JS block -----
const inlinePolicies = JSON.stringify(policies);
const inlineFamilies = JSON.stringify(FAMILIES);
const inlineChains = JSON.stringify(Object.entries(CHAIN_DIR_MAP).map(([id,name]) => ({ id, name })));

const NEW_BLOCK =
`const CATEGORIES = ["Lending","Stables","Swaps","Approvals","Bridging","Admin"];
// Inlined from /Users/yashish/strats/leafs/<chain>/*.json (all production strategies).
// Each entry: d=description, f=strategy family, c=chain label, t=target address, s=selector.
const POLICY_DATA = ${inlinePolicies};
const FAMILY_LABELS = ${inlineFamilies};
const STRAT_CHAINS = ${inlineChains};
const STRATEGY_LIBRARY = (() => {
  const ASSET_TOKENS = ["syrupUSDC","syrupUSDT","sUSDe","sUSDS","USDe","USDS","USDT","USDC","DAI","RLUSD","cUSD","siUSD","iUSD","fxSAVE","PYUSD","WETH","cbBTC","WBTC","BTC","ETH","ENA","HYPE","SOL","UPUMP"];
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'').slice(0,40);
  function detectAssets(d){
    const seen=new Set(),out=[];
    for(const t of ASSET_TOKENS){
      const re=new RegExp("(^|[^A-Za-z])"+t.replace(/[.*+?^\${}()|[\\]\\\\]/g,'\\\\$&')+"([^A-Za-z]|$)");
      if(re.test(d) && !seen.has(t)){ seen.add(t); out.push(t); }
    }
    return out.slice(0,4);
  }
  function categorize(d){
    if(/^bridge|ccip|^flashloan/i.test(d)) return /flashloan/i.test(d) ? ["Lending","Flashloan"] : ["Bridging","Cross-chain"];
    if(/^update.*nav|update.*exchange rate|claim fees|^claim rewards/i.test(d)) return ["Admin","Accountant"];
    if(/toggle/i.test(d)) return ["Admin","Accountant"];
    if(/bulk withdraw|bulk deposit/i.test(d)) return ["Admin","Teller"];
    if(/withdraw, from queue|self withdraw|self solving|replace .*withdraw|request withdraw|cancel.*withdraw|cancel.*request/i.test(d)) return ["Admin","AtomicQueue"];
    if(/^rescue tokens/i.test(d)) return ["Admin","Adapter"];
    if(/place limit order|cancel order|hypercore/i.test(d)) return ["Swaps","HyperCore perps"];
    if(/^call MorphoFlashLoan|call MorphoFlashLoanAdapter/i.test(d)) return ["Lending","Morpho flashloan"];
    if(/^approve/i.test(d)){
      let p="Approval";
      if(/morho|morpho/i.test(d)) p="Morpho Blue";
      else if(/aave/i.test(d)) p="Aave V3";
      else if(/uniswap/i.test(d)) p="Uniswap V3";
      else if(/magpie/i.test(d)) p="Magpie";
      else if(/infini/i.test(d)) p="Infini Gateway";
      else if(/\\busds\\b|spark|sky/i.test(d)) p="Sky (USDS)";
      else if(/syrup/i.test(d)) p="Maple";
      else if(/rlusd/i.test(d)) p="Ripple (RLUSD)";
      else if(/ethena|\\busde\\b|susde/i.test(d)) p="Ethena";
      else if(/cusd|cap/i.test(d)) p="Cap Money";
      else if(/accountant/i.test(d)) p="Accountant";
      else if(/ccip/i.test(d)) p="Chainlink CCIP";
      else if(/balancer/i.test(d)) p="Balancer";
      else if(/odos/i.test(d)) p="Odos";
      else if(/aerodrome|aero/i.test(d)) p="Aerodrome";
      else if(/curve/i.test(d)) p="Curve";
      else if(/pendle/i.test(d)) p="Pendle";
      else if(/fxsave|f\\(x\\)/i.test(d)) p="f(x) Protocol";
      else if(/pyusd/i.test(d)) p="PayPal (PYUSD)";
      return ["Approvals",p];
    }
    if(/morho|morpho/i.test(d)) return ["Lending","Morpho Blue"];
    if(/aave/i.test(d)) return ["Lending","Aave V3"];
    if(/magpie/i.test(d)) return ["Swaps","Magpie aggregator"];
    if(/uniswap/i.test(d)) return ["Swaps", /position manager|liquidity|collect/i.test(d) ? "Uniswap V3 LP" : "Uniswap V3"];
    if(/aerodrome|aero/i.test(d)) return ["Swaps","Aerodrome"];
    if(/pendle/i.test(d)) return ["Stables","Pendle"];
    if(/curve/i.test(d)) return ["Swaps","Curve"];
    if(/^swap/i.test(d)) return ["Swaps","DEX aggregator"];
    if(/siusd|infini/i.test(d)) return ["Stables","Infini (siUSD)"];
    if(/\\biusd\\b/i.test(d)) return ["Stables","Infini (iUSD)"];
    if(/rlusd/i.test(d)) return ["Stables","Ripple (RLUSD)"];
    if(/\\busds\\b|susds|spark|sky/i.test(d)) return ["Stables","Sky (USDS)"];
    if(/\\busde\\b|susde|ethena/i.test(d)) return ["Stables","Ethena"];
    if(/cusd|cap/i.test(d)) return ["Stables","Cap Money"];
    if(/syrup/i.test(d)) return ["Stables","Maple (syrup)"];
    if(/fxsave/i.test(d)) return ["Stables","f(x) Protocol"];
    if(/pyusd/i.test(d)) return ["Stables","PayPal (PYUSD)"];
    if(/royco/i.test(d)) return ["Stables","Royco"];
    return ["Other","Other"];
  }
  return POLICY_DATA.map((p,i)=>{
    const [category,protocol]=categorize(p.d);
    return { id:"pol-"+String(i).padStart(4,"0")+"-"+slug(p.d),
      name:p.d, description:"", category, protocol,
      family:p.f, familyLabel:FAMILY_LABELS[p.f]||p.f,
      assets:detectAssets(p.d), chains:[p.c], chain:p.c,
      target:p.t, selector:p.s,
      policies:1, status:"audited" };
  });
})();

// Quick Picks — one per strategy family, auto-derived
const QUICK_PICKS = Object.entries(FAMILY_LABELS).map(([fam,label])=>{
  const items = STRATEGY_LIBRARY.filter(p => p.family === fam);
  const chainSet = new Set(items.map(p => p.chain));
  const chains = Array.from(chainSet);
  const featured = fam === "syusd";
  let desc = "";
  if (fam==="syusd") desc = "The flagship Lucidly stablecoin vault — multichain across Ethereum, Base, Arbitrum, Katana, and Plasma via the LayerZero teller. Includes Aave, Morpho, Magpie, Infini, Ethena, Sky, Ripple and more.";
  else if (fam==="sybtc") desc = "The flagship Lucidly BTC vault on Arbitrum — Morpho-collateralised cbBTC strategies + Magpie routing.";
  else if (fam==="dnhl-susde-loop") desc = "Delta-Neutral Hyperliquid — the on-chain sUSDe leveraged loop on Ethereum (Balancer flashloan + Odos + Ethena), paired with off-chain HL perp funding capture.";
  else if (fam==="hypercore") desc = "HyperEVM + HyperCore — limit-order / cancel / NAV updates against HyperCore perp markets, executed from a HyperEVM vault.";
  else if (fam==="btc-carry") desc = "BTC carry across Base + Ethereum — flashloan + CCIP bridge cbBTC, cross-venue carry.";
  else if (fam==="eth-carry") desc = "ETH/USD carry cluster on Ethereum — flashloan + CCIP bridge WETH, basis trading.";
  else if (fam==="aero-lp-mm") desc = "Concentrated Aerodrome LP market-making on Base (USDC/EURC pair) with active rebalancing.";
  else if (fam==="elsa-earn") desc = "Elsa Earn USDC on Base — automated USDC yield routing.";
  else if (fam==="monad-usdc-lp") desc = "USDC LP strategy on Monad.";
  return { id:"qp-"+fam, name:label, featured, description:desc,
    ids: items.map(p=>p.id), chains };
});
const CATALOG_ID = (id) => STRATEGY_LIBRARY.find(s => s.id === id);
const auditedCount = () => STRATEGY_LIBRARY.length;`;

// Splice into the HTML, replacing the existing CATEGORIES…auditedCount block
const html = readFileSync(HTML, "utf8");
const startMatch = html.match(/const CATEGORIES = \[[^\]]*\];/);
if (!startMatch) { console.error("FAILED to find CATEGORIES marker"); process.exit(1); }
const startIdx = startMatch.index;
const endMatch = html.slice(startIdx).match(/const auditedCount = .+?;/);
if (!endMatch) { console.error("FAILED to find auditedCount marker"); process.exit(1); }
const endIdx = startIdx + endMatch.index + endMatch[0].length;
const out = html.slice(0, startIdx) + NEW_BLOCK + html.slice(endIdx);
writeFileSync(HTML, out);
console.error(`\nrewrote ${HTML}: ${out.length} bytes`);
