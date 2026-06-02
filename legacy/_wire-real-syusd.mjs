// One-shot rewrite: replace the hand-written STRATEGY_LIBRARY block in index.html
// with one that derives from the REAL on-chain syUSD leaf descriptions (vendored in
// lucidly-sdk/src/syusdBaseline.ts as the 227-entry SYUSD_LEAVES).
//
// We inline the 227 description strings (a tiny ~8.5KB JSON array), then the UI
// categorizes them at load time. Quick Picks are auto-derived from the real data.
import { readFileSync, writeFileSync } from "node:fs";

const HTML_PATH = new URL("./index.html", import.meta.url);
const SYUSD_PATH = new URL("../lucidly-sdk/src/syusdBaseline.ts", import.meta.url);

// Extract descriptions in order from the SDK
const sdkText = readFileSync(SYUSD_PATH, "utf8");
const descRe = /"description":"((?:[^"\\]|\\.)*)"/g;
const descriptions = [];
let m; while ((m = descRe.exec(sdkText)) !== null) descriptions.push(m[1]);
if (descriptions.length === 0) { console.error("FAILED: extracted 0 descriptions"); process.exit(1); }
console.error(`extracted ${descriptions.length} on-chain leaf descriptions`);

// Build the new JS block. JSON.stringify gives valid JS array literal for primitive strings.
const inlineJson = JSON.stringify(descriptions);
const NEW_BLOCK =
`const CATEGORIES = ["Lending","Stables","Swaps","Approvals","Bridging","Admin"];
// 227 on-chain syUSD policy descriptions, inlined verbatim from
// lucidly-sdk/src/syusdBaseline.ts (the production CreateSyUsdMerkleRoot.s.sol output).
// The UI categorizes them at runtime — see categorize() below. THIS IS THE REAL ON-CHAIN SET.
const SYUSD_DESCRIPTIONS = ${inlineJson};
const STRATEGY_LIBRARY = (() => {
  const ASSET_TOKENS = ["syrupUSDC","syrupUSDT","sUSDe","sUSDS","USDe","USDS","USDT","USDC","DAI","RLUSD","cUSD","siUSD","iUSD","fxSAVE","PYUSD","WETH","ENA"];
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'').slice(0,40);
  function detectAssets(d){
    const seen=new Set(),out=[];
    for(const t of ASSET_TOKENS){
      const re=new RegExp("(^|[^A-Za-z])"+t.replace(/[.*+?^\${}()|[\\]\\\\]/g,'\\\\$&')+"([^A-Za-z]|$)");
      if(re.test(d) && !seen.has(t)){ seen.add(t); out.push(t); }
    }
    return out.slice(0,4);
  }
  function morphoMarket(d){
    const mm=d.match(/([A-Za-z0-9]+)\\/([A-Za-z0-9]+)\\s+[\\d.]+\\s+LLTV/);
    return mm ? (mm[1]+"/"+mm[2]) : null;
  }
  function categorize(d){
    if(/^bridge|ccip/i.test(d)) return ["Bridging","Chainlink CCIP"];
    if(/^update.*nav|update.*exchange rate|claim fees|^claim rewards/i.test(d)) return ["Admin","Accountant"];
    if(/toggle/i.test(d)) return ["Admin","Accountant"];
    if(/bulk withdraw|bulk deposit/i.test(d)) return ["Admin","Teller"];
    if(/withdraw, from queue|self withdraw|self solving|replace .*withdraw|request withdraw|cancel.*withdraw|cancel.*request/i.test(d)) return ["Admin","AtomicQueue"];
    if(/^rescue tokens/i.test(d)) return ["Admin","Flashloan adapter"];
    if(/royco/i.test(d)) return ["Stables","Royco"];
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
      else if(/fxsave|f\\(x\\)/i.test(d)) p="f(x) Protocol";
      else if(/pyusd/i.test(d)) p="PayPal (PYUSD)";
      return ["Approvals",p];
    }
    if(/morho|morpho/i.test(d)) return ["Lending","Morpho Blue"];
    if(/aave/i.test(d)) return ["Lending","Aave V3"];
    if(/magpie/i.test(d)) return ["Swaps","Magpie aggregator"];
    if(/uniswap/i.test(d)) return ["Swaps", /position manager|liquidity|collect/i.test(d) ? "Uniswap V3 LP" : "Uniswap V3"];
    // All aggregator-routed swaps in the syUSD baseline go through Magpie (the only aggregator whitelisted).
    if(/^swap/i.test(d)) return ["Swaps","Magpie aggregator"];
    if(/siusd|infini/i.test(d)) return ["Stables","Infini (siUSD)"];
    if(/\\biusd\\b/i.test(d)) return ["Stables","Infini (iUSD)"];
    if(/rlusd/i.test(d)) return ["Stables","Ripple (RLUSD)"];
    if(/\\busds\\b|susds|spark|sky/i.test(d)) return ["Stables","Sky (USDS)"];
    if(/\\busde\\b|susde|ethena/i.test(d)) return ["Stables","Ethena"];
    if(/cusd|cap/i.test(d)) return ["Stables","Cap Money"];
    if(/syrup/i.test(d)) return ["Stables","Maple (syrup)"];
    if(/fxsave/i.test(d)) return ["Stables","f(x) Protocol"];
    if(/pyusd/i.test(d)) return ["Stables","PayPal (PYUSD)"];
    return ["Other","Other"];
  }
  return SYUSD_DESCRIPTIONS.map((d,i)=>{
    const [category,protocol]=categorize(d);
    const market=(/morho|morpho/i.test(d))?morphoMarket(d):null;
    return { id:"syusd-"+String(i).padStart(3,"0")+"-"+slug(d),
      name:d, description:"", category, protocol, market,
      assets:detectAssets(d), chains:["Ethereum"], policies:1, status:"audited" };
  });
})();
// Auto-derived Quick Picks — each one bundles all policies matching its filter.
const QUICK_PICK_RULES = [
  { id:"qp-siusd", name:"siUSD leveraged loop on Morpho", featured:true,
    description:"Mint siUSD via Infini Gateway, supply on Morpho Blue (siUSD/USDC market), use a Morpho flashloan to loop and build leverage.",
    match: d => /siusd|infini/i.test(d) || /MorhoBlue siUSD\\/USDC/i.test(d) || /^call MorphoFlashLoan.*USDC/i.test(d) },
  { id:"qp-usde", name:"USDe / sUSDe loop on Morpho",
    description:"Ethena USDe / sUSDe positions on Morpho with Morpho-flashloan looping.",
    match: d => (/\\busde\\b|susde|ethena/i.test(d) && !/\\busds\\b|susds/i.test(d)) },
  { id:"qp-rlusd", name:"RLUSD loop on Morpho",
    description:"Ripple's RLUSD positions on Morpho with looping.",
    match: d => /rlusd/i.test(d) },
  { id:"qp-usds", name:"USDS / Sky stablecoin set",
    description:"USDS and sUSDS supply / withdraw / swap routes (Sky + Spark).",
    match: d => /\\busds\\b|susds|spark|sky/i.test(d) },
  { id:"qp-aave", name:"Aave V3 stablecoin lending",
    description:"Aave V3 supply / withdraw / borrow / repay across stables.",
    match: d => /aave/i.test(d) },
  { id:"qp-magpie", name:"Magpie aggregator swap routes",
    description:"All Magpie aggregator approvals + the 72 swap routes whitelisted in syUSD (Magpie is the only aggregator in the baseline).",
    match: d => /magpie/i.test(d) || /^swap/i.test(d) },
];
const QUICK_PICKS = QUICK_PICK_RULES.map(r => ({
  id: r.id, name: r.name, description: r.description, featured: r.featured || false,
  ids: STRATEGY_LIBRARY.filter(p => r.match(p.name)).map(p => p.id),
}));
const CATALOG_ID = (id) => STRATEGY_LIBRARY.find(s => s.id === id);
const auditedCount = () => STRATEGY_LIBRARY.length;`;

const html = readFileSync(HTML_PATH, "utf8");
// idempotent: match either the original hand-written CATEGORIES or the new on-chain one
const startMatch = html.match(/const CATEGORIES = \[[^\]]*\];/);
if (!startMatch) { console.error("FAILED to find CATEGORIES start marker"); process.exit(1); }
const startIdx = startMatch.index;
// end marker — auditedCount declaration (any form)
const endRe = /const auditedCount = .+?;/;
const endMatch = html.slice(startIdx).match(endRe);
if (!endMatch) { console.error("FAILED to find auditedCount end marker"); process.exit(1); }
const endIdx = startIdx + endMatch.index + endMatch[0].length;
const out = html.slice(0, startIdx) + NEW_BLOCK + html.slice(endIdx);
writeFileSync(HTML_PATH, out);
console.error(`rewrote ${HTML_PATH.pathname}: ${out.length} bytes`);
