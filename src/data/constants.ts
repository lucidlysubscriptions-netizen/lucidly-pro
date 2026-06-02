// Platform-wide constants ported from the original SPA.

/** Receives the $200 creation fee + 0.05% mgmt fee, and owns every managed vault. */
export const LUCIDLY_TREASURY = "0x131d8D438C8Da6D4Cf3AE6877ab9F1181E12f636";

/** 0.05% = 5 bps on the 1e4 scale (Accountant.platformFee). */
export const PLATFORM_MGMT_FEE_BPS = 5;

/** USDC contract per chain (the asset the x402 fee is settled in). */
export const USDC_PER_CHAIN: Record<string, string> = {
  ethereum: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  base: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  arbitrum: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
  optimism: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
};

export const CATEGORIES = [
  "Lending",
  "Stables",
  "Swaps",
  "Approvals",
  "Bridging",
  "Admin",
] as const;

/** Tokens detected in policy descriptions, longest/most-specific first. */
export const ASSET_TOKENS = [
  "syrupUSDC", "syrupUSDT", "sUSDe", "sUSDS", "USDe", "USDS", "USDT", "USDC",
  "DAI", "RLUSD", "cUSD", "siUSD", "iUSD", "fxSAVE", "PYUSD", "WETH", "cbBTC",
  "WBTC", "BTC", "ETH", "ENA", "HYPE", "SOL", "UPUMP",
];

/** Function selectors used by the live RPC reads. */
export const SEL = {
  name: "0x06fdde03",
  symbol: "0x95d89b41",
  decimals: "0x313ce567",
  totalSupply: "0x18160ddd",
  getRate: "0x679aefce",
  accountantState: "0x433255de",
  isPaused: "0xb187bd26",
  shareLockPeriod: "0x9fdb11b6",
} as const;

/** Event topics scanned for flow history. */
export const TOPIC = {
  deposit: "0xe96d7872363f475d18b2f5390caaa5eaa96b2d38e42c62afe4ac08ebd2b13c3a",
  bulkWithdraw: "0xdcc60b41ff1c604459e6aa4a7299817416b19fc586a392f111646e26597c4af9",
  reqUpdated: "0x9537495a2390e1a29f5f7e71b8540f5140bba27065f173615b770ad79d2f7960",
  reqFulfilled: "0xa4e3f90ef19273220b37cbbbcfe402a6eadd9559c54813b9be52ea0c9612d6c9",
} as const;
