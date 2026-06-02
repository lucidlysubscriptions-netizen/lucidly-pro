import type { Route } from "../types";

/** Breadcrumb title + subtitle per route (shown in the topbar). */
export const ROUTE_TITLES: Record<Route, [string, string]> = {
  vaults: ["Vaults", "All Lucidly Pro vaults"],
  library: ["Strategy Library", "Whitelisted strategies, pick or request"],
  overview: ["Overview", "Live portfolio health"],
  strategies: ["Strategies", "The Merkle-gated execution whitelist"],
  queue: ["Queue", "Asynchronous, illiquid-safe redemptions"],
  monitor: ["Monitor", "Live NAV, AUM, flows & alerts"],
  settings: ["Vault settings", "Roles, accountant & contracts"],
  deploy: ["Self-deploy", "CLI runbook for advanced users"],
};
