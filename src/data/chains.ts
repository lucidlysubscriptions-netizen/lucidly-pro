import type { Chain } from "../types";

/**
 * Supported EVM chains (LayerZero-enabled). Surfaced as one-click options in the
 * wizard; users can also add custom chains at runtime (held in app state).
 */
export const SUPPORTED_CHAINS: Chain[] = [
  { id: "ethereum", name: "Ethereum", chainId: 1, eid: 30101, explorer: "https://etherscan.io" },
  { id: "base", name: "Base", chainId: 8453, eid: 30184, explorer: "https://basescan.org" },
  { id: "arbitrum", name: "Arbitrum", chainId: 42161, eid: 30110, explorer: "https://arbiscan.io" },
  { id: "optimism", name: "Optimism", chainId: 10, eid: 30111, explorer: "https://optimistic.etherscan.io" },
  { id: "katana", name: "Katana", chainId: 747474, eid: 30375, explorer: "https://katanascan.com" },
  { id: "tac", name: "TAC", chainId: 239, eid: 30377, explorer: "https://explorer.tac.build" },
];
