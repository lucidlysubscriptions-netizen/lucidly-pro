import type { Vault } from "../types";

/**
 * Real platform vaults. Empty by default. The deployer service appends entries
 * here as users create vaults via the managed flow. Each entry needs `rpc`,
 * `usdc`, `explorer`, `chainName`, `baseAsset`, `deployBlock`, and a full
 * `contracts` set for the live RPC reads to work.
 */
export const INITIAL_VAULTS: Vault[] = [];
