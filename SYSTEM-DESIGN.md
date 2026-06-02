# Lucidly Pro: System Design & Competitive Brief

*Institutional-grade vault execution engine for EVM, operable from a UI, an SDK, a CLI, and a prompt.*

Status: design draft v0.1 · Audience: product + engineering + design · Companion artifacts: the
hi-fi UI prototype and the docs portal are generated from this document.

---

## 1. The thesis

Tokenized, programmable vaults are becoming the default container for on-chain capital: treasuries,
RWAs, structured strategies, yield products. Two things are still hard for the people who run them:

1. **Safety at the execution layer.** A vault manager (or an agent acting for them) must be able to
   run real strategies without the operator being able to drain or misroute funds. The hard part is
   constraining *what* can be executed, not *whether* a transaction is signed.
2. **Operating the thing.** Deploying, wiring roles, seeding strategy permissions, handling
   redemptions when assets are illiquid, and monitoring NAV/flows is a multi-tool, expert-only chore.

**Lucidly Pro** is the institutional control surface over Lucidly's EVM vault engine (the Se7en-Seas
**Boring Vault** architecture: a minimal asset-holding vault, Merkle-gated strategy execution, an
exchange-rate accountant, multi-asset teller, and queued redemptions). It exposes the *same* engine
through four interchangeable surfaces (**UI, SDK, CLI, and a natural-language prompt console**), so
the same operation is one click, one function call, one command, or one sentence, with identical
safety guarantees underneath.

> **The wedge in one line:** GLAM brought institutional vault infrastructure to Solana; Lucidly Pro
> is that for **EVM (Boring Vault)**, with a Merkle-gated security model that is auditable
> leaf-by-leaf, redemptions that work even when the vault is illiquid, and a prompt-native control
> plane that is genuinely simpler than any peer.

---

## 2. Competitive landscape

### GLAM (`glam.systems`): closest analog, different chain

GLAM is "onchain infrastructure for institutional asset managers to launch and operate tokenized
investment products" on **Solana**. Primitives: **Vaults**, **Mints** (turn a vault into an
investable product with investor access/compliance/distribution), **Integrations** (Drift, Kamino,
Marinade, Jupiter, Sanctum, Meteora), **Policies**, and **Permissions/Delegation**. Developer
surface: TypeScript + Java SDK, CLI, API, plus an explicit "empower AI agents" thesis. Strong
institutional framing (managers, issuers, treasury teams, distributors).

What's good (and what we adopt): modular primitives, scoped on-chain permissions, delegated accounts,
SDK+CLI+API parity, the AI-agent angle.

Where Lucidly wins:
- **Chain.** GLAM is Solana-only; the deep institutional + RWA demand and the Boring Vault ecosystem
  live on **EVM**. Lucidly serves a market GLAM structurally cannot.
- **Security model.** GLAM gates by per-protocol bitflag permissions + policies. Lucidly gates every
  call by a **Merkle leaf** = `keccak256(decoder, target, valueIsNonZero, selector, packedArgs)`, a
  per-vault whitelist you can review leaf-by-leaf and diff in CI. A strategist (or agent) *physically
  cannot* execute anything outside the vault's root.
- **Onboarding friction.** GLAM's #1 documented error is "integration not enabled." Lucidly
  **auto-seeds a baseline strategy set** (the syUSD set, repointed to the new vault) at deploy and
  runs a **preflight** that catches misconfigurations before any broadcast.

### Herd (`herd.eco`): on-chain intelligence, not a vault protocol

Herd is an LLM-native block explorer + agent (Sage): contract/transaction/wallet pages with
LLM-interpreted summaries, "related contracts" graphs, **in-page function execution with
LLM-assisted input prep and simulation**, full transaction traces, an agent on every page, and an
**MCP** so the same intelligence is programmatically available.

Herd isn't a competitor; it's the **UX north star** for Lucidly Pro's monitoring/explorer and
prompt console: every object (vault, strategy leaf, queue request, transaction) should carry a plain-
language interpretation, relationships should be one click away, and you should be able to *prepare,
simulate, and explain* an action in natural language before it executes.

### Positioning summary

| Capability | GLAM | Herd | **Lucidly Pro** |
| --- | --- | --- | --- |
| Chain(s) | Solana | Multi-chain (read) | **EVM: Ethereum, Base, Arbitrum (+ testnets)** |
| Core object | Vault + Mint | Contract/txn/wallet | **Boring Vault + queue** |
| Strategy safety | Protocol bitflags + policies | n/a (read-only) | **Merkle-gated decoder/sanitizer (per-call whitelist)** |
| Redemptions | Subscribe/redeem | n/a | **Instant teller + AtomicQueue (illiquid-safe)** |
| Surfaces | SDK/CLI/API | App + MCP | **UI + SDK + CLI + prompt (parity)** |
| Agent story | "AI agents on Solana" | NL explorer + MCP | **Prompt-native ops with a leaf-existence guard** |
| Onboarding | Enable-then-use | Search | **Preflight + auto-seeded baseline + 1-command finalize** |

---

## 3. Architecture

Lucidly Pro is four surfaces over one engine. Everything routes through the SDK, so safety and
behavior are identical regardless of how an operation is initiated.

```mermaid
flowchart TD
  subgraph Surfaces
    UI["Lucidly Pro UI<br/>(deploy · strategy · queue · monitor · prompt)"]
    CLI["lucidly-cli"]
    PROMPT["Prompt console / agent<br/>(NL → intent)"]
  end
  SDK["@lucidly/sdk<br/>(viem client + modules)"]
  subgraph Safety["Safety layer (shared)"]
    PRE["preflight()"]
    GUARD["leaf-existence guard<br/>hasLeaf()"]
    SLIP["slippage / minOut guards"]
  end
  subgraph Engine["Boring Vault engine (audited, pinned 0e23e7f)"]
    RA["RolesAuthority"]
    BV["BoringVault (ERC20 shares)"]
    MGR["Manager + MerkleVerification"]
    ACC["Accountant (NAV)"]
    TEL["Teller (deposit/withdraw)"]
    AQ["AtomicQueue + RedeemSolver"]
    DEC["DecoderAndSanitizer(s)"]
  end
  CHAIN["EVM chain"]

  UI --> SDK
  CLI --> SDK
  PROMPT --> SDK
  SDK --> PRE --> SDK
  SDK --> GUARD --> SDK
  SDK --> SLIP --> SDK
  SDK --> RA & BV & MGR & ACC & TEL & AQ & DEC
  RA & BV & MGR & ACC & TEL & AQ & DEC --> CHAIN
```

### Layer responsibilities

- **Engine (on-chain).** The pinned, audited Boring Vault stack. `RolesAuthority` (role IDs:
  MANAGER 1, MINTER 2, BURNER 3, MANAGER_INTERNAL 4, STRATEGIST 7, OWNER 8, UPDATE_EXCHANGE_RATE 11,
  SOLVER 12), `BoringVault` (a plain solmate ERC20 share token, *not* ERC4626), `Manager` with
  Merkle verification, `Accountant` (NAV via `getRate`/`getRateInQuote`), `Teller` (deposits +
  `bulkWithdraw`), `AtomicQueue` + `LucidlyRedeemSolver` (queued redemptions), and per-vault
  `DecoderAndSanitizer` contracts (one allowed function per selector, constraining address args).
- **SDK (`@lucidly/sdk`).** A viem-based client with modules: `vault` (deploy/finalize/view/aum),
  `accountant`, `teller`, `roles`, `integrations` (decoder deploy + Merkle root), `strategy`
  (leaf-verified verbs: Aave supply/withdraw, Uniswap swap), `queue` (AtomicQueue request/solve),
  `monitor` (snapshot/flows/alerts + `renderDashboard`), and `LucidlyAgent` (prompt → guarded
  action). Read methods work signer-less for dashboards.
- **Safety layer (shared).** `preflight()` (blocking errors vs advisory warnings, EIP-7702-aware
  owner check, pinned-commit assertion), the **leaf-existence guard** (`strategy.hasLeaf` runs before
  any strategy tx is built, the property that makes single-prompt execution safe), and slippage
  guards (`minOut` required on mainnet swaps).
- **Surfaces.** UI, CLI, and prompt console are thin clients over the SDK. The prompt console parses
  natural language to a structured intent and routes it through the *same* guarded SDK calls.

---

## 4. Data model (what the UI renders)

| Object | Key fields | Source |
| --- | --- | --- |
| **Deployment** | rolesAuthority, vault, manager, accountant, teller, syUsdDecoder, queue, redeemSolver | `vault.deploy` |
| **Vault view** | name, symbol, decimals, totalSupply, rate (NAV) | `vault.view` |
| **Snapshot** | rate, AUM, supply, accountant{paused, fees, bounds, lastUpdate}, teller{paused, shareLock}, queue{paused} | `monitor.snapshot` |
| **Flow window** | deposits{count, assets}, withdrawals{count, shares}, queue{requested, fulfilled, wantPaid, pending}, netShareFlow | `monitor.flows` |
| **Strategy leaf** | decoder, target, selector, packedArgs, description | merkle module / syUSD baseline |
| **Manage root** | root, strategist, leaf count | `roles.getManageRoot` |
| **Queue request** | user, offer (shares), want, atomicPrice, offerAmount, deadline, valid | `queue.getRequest` / `isRequestValid` |
| **Alert** | level (info/warn/critical), code, message | `monitor.checkAlerts` |
| **Role grant** | user, roleId, roleName | `roles.hasRole` |

---

## 5. The four modules

Each module states its **job**, the **UX**, the **SDK/CLI mapping**, and the **states/edge cases**
the UI must handle. The prompt console can drive every one of them.

### 5.1 Deploy wizard

**Job:** take a manager from nothing to a finalized, address-owned vault with a seeded baseline,
safely, in minutes.

**UX:** a guided, 4-step flow: (1) *Basics* (name, symbol, base asset, chain), (2) *Economics*
(initial NAV, rate bounds ±bps + min-update delay, fees, anti-MEV share lock), (3) *Control*
(strategist, rate updater, solver, owner address, baseline seed mode), (4) *Review*, which renders
the **live preflight report** (errors block "Deploy"; warnings are acknowledged inline). A progress
rail shows the on-chain sequence as it executes (5 contracts → wire roles → configure teller → seed
baseline root → deploy + wire queue → finalize to owner address). Ends on a deployment record with copy-
able addresses and a "view on explorer" link.

**SDK/CLI:** `vault.preflight(params)` → `vault.deploy(params)` (+ `queue.deployQueue()`) →
`vault.finalize(ownerAddress)`; CLI `vault preflight|deploy`, `queue deploy`, `vault finalize`; or the
`deploy-live.mjs` runner end-to-end. Default `syUsdSeedMode: "repointed"` auto-deploys the vault's
own full syUSD decoder and seeds the regenerated baseline root.

**States:** preflight errors (blocking) vs warnings (acknowledge); EOA-owner warning (allowed,
EIP-7702-aware); testnet (`SEED_MODE=none`, no integration routers); finalize is irreversible →
explicit confirm; partial-deploy recovery (contracts owned by deployer until finalize).

### 5.2 Strategy builder

**Job:** define exactly what a strategist/agent may execute: visible and auditable.

**UX:** the **manage root** rendered as a browsable tree of leaves grouped by protocol (syUSD
baseline, Aave, Uniswap, …). Each leaf shows a Herd-style plain-language interpretation
("Supply USDC to Aave V3 on behalf of *this vault*"), the decoder, target, selector, and the
constrained address args. Enabling a protocol (`integrations.enable`) previews the leaves it adds and
the new root **diff** before writing it. A "simulate" affordance dry-runs a strategy call and shows
whether a matching leaf + proof exists *before* anything is signed.

**SDK/CLI:** `integrations.enable([...], {assets})` (deploys the composite decoder, builds leaves,
sets root), `roles.setManageRoot`, `roles.getManageRoot`, `strategy.hasLeaf(...)`,
`strategy.aave.supply/withdraw`, `strategy.swap`; CLI `integration enable`, `roots show`,
`aave supply|withdraw`.

**States:** leaf-not-in-root → blocked with the exact "enable X first" remedy; root diff review;
mainnet swaps require `minOut`; recipients/onBehalfOf are decoder-forced to the vault (shown as a
safety badge).

### 5.3 Queue & redemptions

**Job:** let holders exit even when the vault is parked in illiquid positions (Pendle, locked LPs):
the syUSD-style asynchronous withdrawal.

**UX:** two panes. *Holder*: post a redemption request (offer shares, want asset, **limit price**,
deadline) with the price framed as "you'll receive at least X per share" and a NAV reference; a
status chip (valid / awaiting solve / share-locked / expired). *Solver/operator*: a queue table
(user, shares, price, deadline, validity) with batch select and a one-click **Solve** that unwinds
and fulfills atomically, showing the assets-out vs owed preview. Instant Teller withdrawal is offered
first when free liquidity exists, with a clear explanation when it can't be used.

**SDK/CLI:** `queue.deployQueue()`, `queue.request({want, amount, price, deadline})`,
`queue.getRequest`, `queue.isRequestValid`, `queue.solve({want, users, minAssetsOut, maxAssets})`;
CLI `queue deploy|request|solve|status`. Instant path: `teller.withdraw`.

**States:** share-lock not cleared → solve blocked with an unlock countdown; request valid/invalid
breakdown (approved/funded/live/nonzero); price-below-NAV protection; partial batch fills.

### 5.4 Monitoring + prompt console

**Job:** one screen to see vault health and to *act* in plain language.

**UX (monitor):** KPI cards (NAV, AUM, supply, fees owed), health badges (Accountant/Teller/Queue
live or paused), an alerts feed (pauses, rate moves vs prior snapshot, AUM drops, stale NAV), and a
flows chart (deposits/withdrawals/queue fills/pending). Built on the read-only client, so it needs no
signer. Exportable as the self-contained HTML dashboard.

**UX (prompt console):** a Herd-inspired command bar: "deploy a USDC vault on Base called Treasury",
"supply 1,000 USDC into Aave", "how do holders redeem?", "what's my NAV and AUM?". The console shows
the **parsed intent**, runs the **leaf-existence / preflight guard**, renders a **simulation/preview**
of the resulting call(s), and only then offers Execute. Blocked actions explain *why* and the exact
remedy. This is the unification of GLAM's agent thesis and Herd's NL explorer, but wired to guarded,
executable vault operations.

**SDK/CLI:** `monitor.snapshot/flows/checkAlerts`, `renderDashboard`, `LucidlyAgent.handle(prompt)`;
CLI `monitor snapshot|dashboard`, `agent "<prompt>"`.

**States:** read-only vs signer-connected; critical alert → surface at top + (optional) scheduled-
task hook; agent intent unknown → ask to clarify; agent action blocked by guard → show remedy.

---

## 6. Information architecture (UI)

```
Lucidly Pro
├── Overview            KPI cards, alerts, recent activity, active vault switcher
├── Deploy              4-step wizard + live preflight + progress rail
├── Strategies          manage-root tree, protocol enablement, leaf inspector, simulate
├── Queue               holder request pane + solver console + instant-withdraw path
├── Monitor             NAV/AUM/flows, health badges, alerts, dashboard export
├── Prompt (⌘K)         omnipresent NL console: parse → guard → simulate → execute
└── Vault settings      roles/delegation, accountant (rate/bounds/fees), finalize-to-address
```

Cross-cutting: a global **active-vault switcher**, an **explorer link** on every address, a
plain-language **interpretation** on every object (leaf, request, tx), and the **prompt console**
reachable from anywhere (⌘K).

---

## 7. Design principles (why Lucidly Pro is simpler than peers)

1. **Safe by construction, not by trust.** Every strategy action is checked against the vault's
   Merkle root *before* a tx is built. The operator surface can't express an unsafe action.
2. **Preflight before broadcast.** Misconfigurations surface as readable errors/warnings, never as a
   reverted mainnet tx.
3. **Sensible defaults, auto-seeded.** New vaults get the syUSD baseline strategy set and a
   per-vault decoder automatically, no "enable 8 things before it works."
4. **One operation, four surfaces, identical guarantees.** UI click = SDK call = CLI command = prompt
   sentence. Learn once.
5. **Explain everything.** Borrowed from Herd: every object carries a plain-language interpretation;
   every blocked action states the remedy.
6. **Irreversible steps are loud.** Finalize-to-owner-address and root changes require explicit
   confirmation and revoke the deployer's residual control.

---

## 8. Security model (surfaced in the UI)

- **Merkle-gated execution.** Leaf = `keccak256(abi.encodePacked(decoder, target, valueIsNonZero,
  selector, packedArgumentAddresses))`; the contract only *verifies* proofs (never rebuilds the
  tree). The SDK builds leaves/proofs; only the root lives on-chain.
- **Decoder/sanitizer.** One function per allowed selector; returns constrained address args, forcing
  recipients/`onBehalfOf` to the vault. A leaf is executable only if the vault's decoder implements
  that selector.
- **Roles & delegation.** Least-privilege role grants via `RolesAuthority`; STRATEGIST executes the
  whitelist, OWNER (an owner address, by default the Lucidly Treasury) governs, SOLVER drives redemptions.
- **Preflight + pinned commit.** `PINNED_BORING_VAULT_COMMIT` asserts the audited engine; preflight
  flags un-finalized ownership, strategist==owner, zero/wide bounds, zero share-lock, high fees.
- **Anti-MEV share lock; queued redemptions** isolate illiquidity; **finalize** renounces deployer
  control to the owner address.

---

## 9. Build status & roadmap

**Already shipped (engine + SDK + CLI + agent), validated on Base forks and a live Base Sepolia
deploy:** vault deploy + finalize-to-owner-address, Merkle parity, Aave + Uniswap strategy verbs, syUSD
baseline auto-seeding + per-vault full decoder, AtomicQueue queued redemptions, read-only monitoring
+ HTML dashboard, preflight safety, the single-prompt agent guard, and the `deploy-live.mjs` runner.
10/10 capability evals green.

**Lucidly Pro (this initiative):**
- Phase 1: this system-design + competitive brief. *(in progress)*
- Phase 2: hi-fi interactive UI prototype (all 4 modules, realistic mock data).
- Phase 3: docs portal (UI/SDK/CLI) + copy-paste demos.

- **MCP connector: DONE** (`@lucidly/mcp`): a Model Context Protocol server (15 tools: reads
  signer-less, writes gated on `LUCIDLY_PK`) so Lucidly embeds into any MCP-capable agent (Claude,
  Cursor, Codex, OpenCode, Continue). This makes the prompt console a *portable* surface: the same
  guarded deploy/strategy/queue/monitor environment inside the user's preferred agent, alongside the
  Claude plugin, CLI, and SDK. Validated via a real MCP stdio handshake (`tools/list` → 15 tools).

**Beyond:** more protocols (Pendle, Morpho) in the strategy builder; mints/tokenized-product layer
(investor access + compliance, à la GLAM Mints) for distribution; multi-vault portfolio view.

> **Surfaces are now five:** UI, CLI, SDK, prompt console, and the MCP connector, all over one
> engine with one safety layer.
