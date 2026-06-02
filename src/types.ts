// Domain types for Lucidly Pro. Ported from the original single-file SPA.

/** Raw whitelisted-policy record as stored in data/policies.json. */
export interface PolicyRecord {
  /** description */ d: string;
  /** strategy family */ f: string;
  /** chain label */ c: string;
  /** target address */ t: string;
  /** selector */ s: string;
}

/** A derived, display-ready strategy/policy in the library. */
export interface Strategy {
  id: string;
  name: string;
  description: string;
  category: string;
  protocol: string;
  family: string;
  familyLabel: string;
  assets: string[];
  chains: string[];
  chain: string;
  target: string;
  selector: string;
  policies: number;
  status: "audited";
}

/** A one-click bundle of policies, one per strategy family. */
export interface QuickPick {
  id: string;
  name: string;
  featured: boolean;
  description: string;
  ids: string[];
  chains: string[];
}

/** An EVM chain the platform can deploy onto. */
export interface Chain {
  id: string;
  name: string;
  chainId: number;
  eid: number;
  explorer: string;
  rpc?: string;
  custom?: boolean;
}

/** On-chain contract set for a deployed vault. */
export interface VaultContracts {
  vault: string;
  accountant: string;
  teller: string;
  queue: string;
  manager: string;
  rolesAuthority: string;
  redeemSolver: string;
}

/** Per-vault summary used on the Vaults home (lazy-loaded). */
export type VaultMetrics =
  | {
      ok: true;
      name: string;
      symbol: string;
      decimals: number;
      supply: bigint;
      rate: bigint;
      aum: bigint;
      usdcBacking: bigint;
      paused: boolean;
      userShares?: bigint;
    }
  | { ok: false; err: string };

/** A platform vault. Registry is empty until the deployer service adds entries. */
export interface Vault {
  id: string;
  name: string;
  description?: string;
  strategist: string;
  owner: string;
  rpc: string;
  usdc: string;
  explorer: string;
  chainName: string;
  baseAsset: string;
  deployBlock: number;
  deployedAt?: string;
  contracts: VaultContracts;
  metrics?: VaultMetrics;
}

/** Accountant sub-state decoded from accountantState(). */
export interface AccountantState {
  payout: string;
  highwater: bigint;
  feesOwed: bigint;
  exchangeRate: bigint;
  upper: number;
  lower: number;
  lastUpdate: number;
  paused: boolean;
  minDelay: number;
  platformFee: number;
  perfFee: number;
}

/** Live read-only state for the active vault. */
export interface VaultLiveData {
  name: string;
  symbol: string;
  decimals: number;
  supply: bigint;
  rate: bigint;
  aum: bigint;
  usdcBacking: bigint;
  acc: AccountantState;
  tellerPaused: boolean;
  shareLock: number;
  queuePaused: boolean;
  root: string;
  rootSeeded: boolean;
  roles: {
    ownerOwns: boolean;
    stratStrat: boolean;
    stratSolver: boolean;
    solverSolver: boolean;
  };
}

/** Event-flow summary since deploy. */
export type Flows =
  | {
      ok: true;
      deposits: number;
      withdrawals: number;
      reqs: number;
      fills: number;
      recent: number[];
    }
  | { ok: false; err: string };

export type Route =
  | "vaults"
  | "library"
  | "overview"
  | "strategies"
  | "queue"
  | "monitor"
  | "settings"
  | "deploy";

export interface Alert {
  level: "critical" | "warn" | "info";
  code: string;
  msg: string;
}
