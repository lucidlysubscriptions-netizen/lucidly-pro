# Lucidly Pro

Vault execution-engine dashboard. Read-only, live on-chain data via JSON-RPC.

Previously a single 340 KB `index.html`; now a Vite + React + TypeScript app split
into typed modules.

## Develop

```bash
npm install
npm run dev        # http://127.0.0.1:8080
npm run build      # typecheck + production build to dist/
npm run preview    # serve the production build
npm run typecheck
```

## Structure

```
src/
  main.tsx            entry, mounts providers + App
  App.tsx             layout shell + route switch + global keys (⌘K / Esc)
  types.ts            domain types
  data/               static data & constants
    policies.json     1,899 whitelisted policies (extracted from the old inline blob)
    familyLabels.json strategy-family display names
    chains.ts         supported EVM chains
    constants.ts      treasury, fees, selectors, event topics, categories
    strategyLibrary.ts derives STRATEGY_LIBRARY + QUICK_PICKS from the policy data
    routeMeta.ts      breadcrumb titles
    vaults.ts         vault registry (empty until the deployer service adds entries)
  lib/                pure logic
    rpc.ts            JSON-RPC transport + typed live-state loaders
    format.ts         bigint formatting + ABI hex decode helpers
    alerts.ts         derive live alerts from vault state
    intent.ts         prompt-console intent parser
  state/
    AppContext.tsx    vaults, active vault, wallet, route, live data, custom chains
    ModalContext.tsx  create-wizard / request / console open-state
  components/         chrome + shared UI + modals
  routes/             one component per view (Vaults, Library, Overview, …)
  styles/             tokens.css + global.css
```

`public/docs.html` is the static docs page (linked from the sidebar). The original
single-file app is preserved under `legacy/` for reference.
