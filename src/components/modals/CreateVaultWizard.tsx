import { useEffect, useMemo, useState } from "react";
import { useApp } from "../../state/AppContext";
import { useModals } from "../../state/ModalContext";
import { CATEGORIES, LUCIDLY_TREASURY, PLATFORM_MGMT_FEE_BPS, USDC_PER_CHAIN } from "../../data/constants";
import { STRATEGY_LIBRARY, QUICK_PICKS, CATALOG_ID } from "../../data/strategyLibrary";
import { short } from "../../lib/format";
import { ModalBackdrop } from "./ModalBackdrop";
import { AddChainModal } from "./AddChainModal";

const CV_STEPS = ["Basics", "Strategy", "Bootstrap", "Review"];
const CV_CAPTION = [
  "Name your vault and choose its chains",
  "Pick the policies it can execute",
  "Seed it with an initial deposit",
  "Confirm and deploy",
];
const FEE_USDC = 200;
const QUICK_AMTS = ["1000", "10000", "50000", "100000"];

const CAT_COLOR: Record<string, { bg: string; fg: string }> = {
  Lending: { bg: "#e9e9fb", fg: "#4f46e5" },
  Stables: { bg: "var(--green-tint)", fg: "var(--green)" },
  Swaps: { bg: "var(--accent-tint)", fg: "var(--accent)" },
  Approvals: { bg: "#eef0f3", fg: "#64748b" },
  Bridging: { bg: "#fbeedd", fg: "#b4690e" },
  Admin: { bg: "#e2f0f3", fg: "#0e7490" },
};
const catColor = (c: string) => CAT_COLOR[c] || { bg: "var(--inset)", fg: "var(--muted)" };

const I = {
  check: (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4 12 5 5L20 6" />
    </svg>
  ),
  chev: (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
    </svg>
  ),
  bridge: (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 17V9M21 17V9M3 12c4-3 14-3 18 0M3 17h18" />
    </svg>
  ),
  spinner: (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="wz-spin" aria-hidden="true">
      <path d="M12 3a9 9 0 1 0 9 9" />
    </svg>
  ),
};

export function CreateVaultWizard() {
  const { allChains, wallet, go, toast: appToast } = useApp();
  const { createOpen, createPreselect, closeCreate, openRequest } = useModals();

  const [step, setStep] = useState(0);
  const [basics, setBasics] = useState<Basics>({ name: "", ticker: "", description: "", chains: ["ethereum"] });
  const [strategyIds, setStrategyIds] = useState<string[]>([]);
  const [amount, setAmount] = useState("1000");
  const [addChainOpen, setAddChainOpen] = useState(false);
  const [deploying, setDeploying] = useState(false);

  useEffect(() => {
    if (createOpen) {
      setStep(0);
      setDeploying(false);
      if (createPreselect !== null) setStrategyIds(createPreselect);
      if (createPreselect && createPreselect.length) {
        const qp = QUICK_PICKS.find((q) => q.ids.length === createPreselect.length && q.ids.every((i) => createPreselect.includes(i)));
        if (qp) appToast(`Loaded "${qp.name}": ${createPreselect.length} policies pre-selected.`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createOpen]);

  function toggleChain(id: string, on: boolean) {
    setBasics((b) => ({
      ...b,
      chains: on ? (b.chains.includes(id) ? b.chains : [...b.chains, id]) : b.chains.filter((x) => x !== id),
    }));
  }

  function toggleStrat(id: string, on: boolean) {
    setStrategyIds((ids) => (on ? (ids.includes(id) ? ids : [...ids, id]) : ids.filter((x) => x !== id)));
  }

  function applyQuickPick(id: string) {
    const qp = QUICK_PICKS.find((x) => x.id === id);
    if (!qp) return;
    const ids = qp.ids.filter((i) => CATALOG_ID(i)?.status === "audited");
    setStrategyIds(ids);
    appToast(`Applied "${qp.name}": ${ids.length} policies selected.`);
  }

  function next() {
    if (step === 0) {
      if (basics.chains.length === 0) return appToast("Select at least one chain.");
      if (!basics.name.trim() || !basics.ticker.trim()) return appToast("Name and ticker are required.");
    }
    if (step === 1 && strategyIds.length === 0)
      return appToast("Pick at least one strategy, or request a new one.");
    if (step === 2 && (!amount.trim() || parseFloat(amount) <= 0))
      return appToast("Bootstrap amount must be > 0.");
    if (step === 3) {
      setDeploying(true);
      return;
    }
    setStep((s) => s + 1);
  }

  if (!createOpen) return null;

  return (
    <ModalBackdrop open={createOpen} onClose={closeCreate}>
      <div className="bigmodal wz">
        <header>
          <div>
            <h3>Create a Lucidly Pro vault</h3>
            <div className="wz-cap muted small">{deploying ? "Deploying your vault" : CV_CAPTION[step]}</div>
          </div>
          <span className="x" onClick={closeCreate} role="button" aria-label="Close">
            ×
          </span>
        </header>

        <div className="wz-steps">
          {CV_STEPS.map((s, i) => {
            const state = i === step ? "active" : i < step ? "done" : "todo";
            const clickable = i < step && !deploying;
            return (
              <button
                key={s}
                className={`wz-step ${state}`}
                disabled={!clickable}
                onClick={() => clickable && setStep(i)}
              >
                <span className="wz-num">{i < step ? I.check : i + 1}</span>
                <span className="wz-lbl">{s}</span>
              </button>
            );
          })}
        </div>

        <div className="modalbody">
          {deploying ? (
            <DeployProgress basics={basics} strategyCount={strategyIds.length} onClose={closeCreate} go={go} />
          ) : step === 0 ? (
            <BasicsStep basics={basics} setBasics={setBasics} allChains={allChains} toggleChain={toggleChain} onAddChain={() => setAddChainOpen(true)} />
          ) : step === 1 ? (
            <StrategyStep strategyIds={strategyIds} toggleStrat={toggleStrat} applyQuickPick={applyQuickPick} clear={() => setStrategyIds([])} onRequest={openRequest} />
          ) : step === 2 ? (
            <BootstrapStep ticker={basics.ticker} amount={amount} setAmount={setAmount} chains={basics.chains} allChains={allChains} />
          ) : (
            <ReviewStep basics={basics} strategyIds={strategyIds} amount={amount} wallet={wallet} allChains={allChains} />
          )}
        </div>

        {!deploying && (
          <div className="modalfoot">
            <button className="btn ghost" style={{ visibility: step === 0 ? "hidden" : "visible" }} onClick={() => setStep((s) => Math.max(0, s - 1))}>
              Back
            </button>
            <div className="grow" />
            <span className="muted small wz-foot-cap">
              Step {step + 1} of {CV_STEPS.length}
            </span>
            <button className="btn" onClick={next}>
              {step < 3 ? "Continue" : `Pay $${FEE_USDC} & Deploy`}
            </button>
          </div>
        )}
      </div>
      <AddChainModal open={addChainOpen} onClose={() => setAddChainOpen(false)} onAdded={(id) => toggleChain(id, true)} />
    </ModalBackdrop>
  );
}

interface Basics {
  name: string;
  ticker: string;
  description: string;
  chains: string[];
}

/* ---------------- Step 0: Basics ---------------- */
function BasicsStep({
  basics,
  setBasics,
  allChains,
  toggleChain,
  onAddChain,
}: {
  basics: Basics;
  setBasics: React.Dispatch<React.SetStateAction<Basics>>;
  allChains: ReturnType<typeof useApp>["allChains"];
  toggleChain: (id: string, on: boolean) => void;
  onAddChain: () => void;
}) {
  const selected = basics.chains;
  return (
    <>
      <div className="row">
        <div className="field">
          <label>Vault name</label>
          <input
            value={basics.name}
            placeholder="e.g. Treasury USDC Yield"
            onChange={(e) => setBasics((b) => ({ ...b, name: e.target.value }))}
          />
          <div className="hintline">Shown on the Vaults page and in the share token name.</div>
        </div>
        <div className="field">
          <label>Ticker</label>
          <div className="pref">
            <span className="prefix">luc</span>
            <input
              value={basics.ticker}
              placeholder="USDC"
              onChange={(e) => setBasics((b) => ({ ...b, ticker: e.target.value.toUpperCase().slice(0, 8) }))}
            />
          </div>
          <div className="hintline">
            Share token: <b style={{ color: "var(--txt)" }}>luc{basics.ticker || "TICKER"}</b>
          </div>
        </div>
      </div>
      <div className="field">
        <label>Description <span className="muted small" style={{ fontWeight: 400 }}>(1–2 sentences)</span></label>
        <textarea
          placeholder="What does this vault do and for whom?"
          value={basics.description}
          onChange={(e) => setBasics((b) => ({ ...b, description: e.target.value }))}
        />
      </div>
      <div className="field">
        <label>
          Chains{" "}
          <span className="muted small" style={{ fontWeight: 400 }}>
            (deploys to the same address on every selected chain via the LayerZero teller)
          </span>
        </label>
        <div className="chain-grid">
          {allChains.map((ch) => {
            const on = selected.includes(ch.id);
            return (
              <label key={ch.id} className={"chain-opt" + (on ? " on" : "")}>
                <input type="checkbox" checked={on} onChange={(e) => toggleChain(ch.id, e.target.checked)} />
                <span className="ck">{I.check}</span>
                <span className="chain-txt">
                  <span className="cn">
                    {ch.name}
                    {ch.custom ? <span className="pill purple" style={{ marginLeft: 6 }}>custom</span> : null}
                  </span>
                  <span className="cm">id {ch.chainId} · EID {ch.eid}</span>
                </span>
              </label>
            );
          })}
          <button className="chain-add" onClick={onAddChain} type="button">
            ＋ Add a custom chain
          </button>
        </div>
        {selected.length > 1 && (
          <div className="interp wz-note" style={{ marginTop: 10 }}>
            <span className="wz-note-ic">{I.bridge}</span>
            <span>
              <b>Multi-chain vault.</b> The same vault address is reserved on all {selected.length}{" "}
              chains via CREATE2, and the share token is a LayerZero <b>OFT</b> so holders can bridge
              between chains. Same model as syUSD across Ethereum, Base, Arbitrum and Katana.
            </span>
          </div>
        )}
      </div>
    </>
  );
}

/* ---------------- Step 1: Strategy ---------------- */
function StrategyStep({
  strategyIds,
  toggleStrat,
  applyQuickPick,
  clear,
  onRequest,
}: {
  strategyIds: string[];
  toggleStrat: (id: string, on: boolean) => void;
  applyQuickPick: (id: string) => void;
  clear: () => void;
  onRequest: () => void;
}) {
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("all");
  const PER_CAT = 8;

  const audited = useMemo(() => STRATEGY_LIBRARY.filter((s) => s.status === "audited"), []);
  const q = search.trim().toLowerCase();
  const filtered = audited.filter(
    (s) =>
      (cat === "all" || s.category === cat) &&
      (!q || s.name.toLowerCase().includes(q) || s.protocol.toLowerCase().includes(q) || s.assets.some((a) => a.toLowerCase().includes(q))),
  );
  const cats = CATEGORIES.filter((c) => audited.some((s) => s.category === c));
  const selectedSet = new Set(strategyIds);
  const groups = cats
    .map((c) => [c, filtered.filter((s) => s.category === c)] as [string, typeof filtered])
    .filter((g) => g[1].length);

  const matchedQuick = QUICK_PICKS.find(
    (qp) => qp.ids.length === strategyIds.length && qp.ids.every((i) => selectedSet.has(i)),
  );

  return (
    <>
      <div className="muted small" style={{ marginBottom: 12 }}>
        Pick the policies your vault can execute. Each is a Merkle-gated call, so your strategist (or
        an agent) cannot run anything outside this list. You can add more later from the Strategy
        Library.
      </div>

      <div className="wz-sub">Quick picks</div>
      <div className="qpick-row">
        {QUICK_PICKS.map((qp) => {
          const on = matchedQuick?.id === qp.id;
          return (
            <button key={qp.id} className={"qpick" + (on ? " on" : "")} onClick={() => applyQuickPick(qp.id)} type="button">
              <span className="qpick-name">{qp.name}</span>
              <span className="qpick-meta">{qp.ids.length} policies</span>
              <span className="qpick-cta">{on ? "✓ Applied" : "Apply"}</span>
            </button>
          );
        })}
      </div>

      <div className="wz-strat-bar">
        <div className="vh-searchwrap" style={{ flex: 1 }}>
          <span className="si">{I.search}</span>
          <input
            className="vh-search"
            style={{ width: "100%" }}
            placeholder="Search policies, protocols, assets…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className={`pill ${strategyIds.length ? "blue" : "gray"}`}>{strategyIds.length} selected</span>
        <button className="btn ghost sm" onClick={clear} disabled={!strategyIds.length}>
          Clear
        </button>
      </div>

      <div className="facet" style={{ margin: "10px 0 4px" }}>
        <button className={"fchip" + (cat === "all" ? " on" : "")} onClick={() => setCat("all")}>
          All
        </button>
        {cats.map((c) => (
          <button key={c} className={"fchip" + (cat === c ? " on" : "")} onClick={() => setCat(c)}>
            {c} <span className="ct">{audited.filter((s) => s.category === c).length}</span>
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <div className="vault-empty sm" style={{ marginTop: 12 }}>
          <p>No policies match. Try a different search or category.</p>
        </div>
      ) : (
        groups.map(([c, items]) => {
          const cc = catColor(c);
          const cap = q ? items.length : PER_CAT;
          return (
            <div key={c} style={{ marginTop: 14 }}>
              <div className="wz-cat-head">
                <span className="wz-cat-dot" style={{ background: cc.fg }} />
                {c}
                <span className="muted small" style={{ fontWeight: 400 }}>{items.length}</span>
              </div>
              <div className="pick-grid">
                {items.slice(0, cap).map((s) => {
                  const on = selectedSet.has(s.id);
                  return (
                    <label key={s.id} className={"pick-tile" + (on ? " on" : "")}>
                      <input type="checkbox" checked={on} onChange={(e) => toggleStrat(s.id, e.target.checked)} />
                      <span className="pk-check">{I.check}</span>
                      <span className="pk-body">
                        <span className="pk-name">{s.name}</span>
                        <span className="pk-meta">
                          <span className="pk-cdot" style={{ background: cc.fg }} />
                          {s.protocol} · {s.chain}
                          {s.assets.slice(0, 2).map((a) => (
                            <span key={a} className="pol-tag">{a}</span>
                          ))}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {!q && items.length > PER_CAT ? (
                <p className="muted small lib-more">
                  + {items.length - PER_CAT} more in {c} — search to narrow.
                </p>
              ) : null}
            </div>
          );
        })
      )}

      <div style={{ marginTop: 16 }}>
        <button className="btn ghost sm" onClick={onRequest}>
          ＋ Request a new strategy (not listed)
        </button>
      </div>
    </>
  );
}

/* ---------------- Step 2: Bootstrap ---------------- */
function BootstrapStep({
  ticker,
  amount,
  setAmount,
  chains,
  allChains,
}: {
  ticker: string;
  amount: string;
  setAmount: (v: string) => void;
  chains: string[];
  allChains: ReturnType<typeof useApp>["allChains"];
}) {
  const chainNames = chains.map((c) => allChains.find((x) => x.id === c)?.name || c).join(", ");
  const shares = parseFloat(amount) || 0;
  return (
    <>
      <div className="muted small" style={{ marginBottom: 14 }}>
        Seed your vault with an initial deposit. NAV starts at 1.00 of the base asset and you can add
        more anytime. A meaningful bootstrap ($1k+) signals trust to depositors.
      </div>
      <div className="row">
        <div className="field">
          <label>Asset</label>
          <select>
            <option>USDC</option>
          </select>
          <div className="hintline">For v1, vaults are denominated in USDC. WETH/USDT coming soon.</div>
        </div>
        <div className="field">
          <label>Amount</label>
          <div className="pref">
            <span className="prefix">$</span>
            <input type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="amt-chips">
            {QUICK_AMTS.map((a) => (
              <button key={a} type="button" className={"fchip" + (amount === a ? " on" : "")} onClick={() => setAmount(a)}>
                ${Number(a).toLocaleString()}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="boot-preview">
        <div className="bp-cell">
          <div className="muted small">You deposit</div>
          <div className="bp-v">${shares.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDC</div>
        </div>
        <span className="bp-arrow">{I.chev}</span>
        <div className="bp-cell">
          <div className="muted small">You receive (at NAV 1.00)</div>
          <div className="bp-v">
            ≈ {shares.toLocaleString(undefined, { maximumFractionDigits: 2 })}{" "}
            <span style={{ color: "var(--accent)" }}>luc{ticker || "TICKER"}</span>
          </div>
        </div>
      </div>

      <div className="interp" style={{ marginTop: 14 }}>
        <b>What happens on confirmation:</b> you pay ${FEE_USDC} USDC via <b>x402</b> to the Lucidly
        Treasury ({short(LUCIDLY_TREASURY)}). The x402 agent on this device receives the payment,
        triggers <span className="mono">lucidly_vault_deploy</span> on the local Lucidly MCP, which
        deploys the vault stack on {chains.length === 1 ? "1 chain" : chains.length + " chains"} (
        {chainNames}) at the same address via CREATE2, wires the LayerZero teller so shares bridge
        between chains, grants the Lucidly Treasury as OWNER plus your connected wallet as STRATEGIST
        and SOLVER, seeds the Merkle root with the policies you picked, and deposits your bootstrap.
        Lucidly covers deploy gas on every chain.
      </div>
    </>
  );
}

/* ---------------- Step 3: Review ---------------- */
function ReviewStep({
  basics,
  strategyIds,
  amount,
  wallet,
  allChains,
}: {
  basics: Basics;
  strategyIds: string[];
  amount: string;
  wallet: string | null;
  allChains: ReturnType<typeof useApp>["allChains"];
}) {
  const { closeCreate } = useModals();
  const { go } = useApp();
  const sList = strategyIds.map((id) => CATALOG_ID(id)).filter(Boolean) as NonNullable<ReturnType<typeof CATALOG_ID>>[];
  const policies = sList.reduce((a, s) => a + s.policies, 0);
  const total = (parseFloat(amount) || 0) + FEE_USDC;
  const primaryChain = basics.chains[0] || "base";
  const usdcAddr = USDC_PER_CHAIN[primaryChain] || USDC_PER_CHAIN.base;
  const chainCfg = allChains.find((c) => c.id === primaryChain);
  const x402 = {
    scheme: "exact",
    network: primaryChain,
    maxAmountRequired: String(FEE_USDC * 1_000_000),
    resource: "https://lucidly.pro/api/vaults/deploy",
    description: `Lucidly Pro vault creation fee for "${basics.name || "(unnamed)"}"`,
    payTo: LUCIDLY_TREASURY,
    asset: usdcAddr,
    extra: {
      chainId: chainCfg?.chainId,
      lzEid: chainCfg?.eid,
      params: {
        name: basics.name,
        ticker: basics.ticker,
        chains: basics.chains,
        strategyIds,
        bootstrap: { asset: "USDC", amount },
        strategist: wallet || null,
      },
    },
  };

  return (
    <>
      <div className="rv-card">
        <Row label="Name / ticker">
          <b>{basics.name || "-"}</b>{" "}
          {basics.ticker ? <span className="muted">(luc{basics.ticker})</span> : null}
        </Row>
        <Row label="Chains">
          {basics.chains.map((c) => {
            const cc = allChains.find((x) => x.id === c);
            return cc ? <span key={c} className="pill blue">{cc.name}</span> : <span key={c}>{c} </span>;
          })}{" "}
          <span className="muted small">
            {basics.chains.length > 1 ? "· same address via CREATE2 + LayerZero OFT" : "· single-chain deploy"}
          </span>
        </Row>
        <Row label="Strategies">
          <span className="rv-strats">
            {sList.length ? (
              sList.slice(0, 8).map((s) => <span key={s.id} className="pill green">{s.protocol}</span>)
            ) : (
              <span className="muted">none</span>
            )}
            {sList.length > 8 ? <span className="pill">+{sList.length - 8}</span> : null}
          </span>{" "}
          <span className="muted small">({policies} {policies === 1 ? "policy" : "policies"})</span>
        </Row>
        <Row label="Bootstrap">
          <b>{amount}</b> USDC
        </Row>
        <Row label="OWNER">
          <span className="addr">{short(LUCIDLY_TREASURY)}</span>{" "}
          <span className="muted small">· Lucidly Treasury (also receives the ${FEE_USDC} fee)</span>
        </Row>
        <Row label="STRATEGIST">
          {wallet ? (
            <>
              <span className="addr">{short(wallet)}</span> <span className="muted small">· your connected wallet</span>
            </>
          ) : (
            <span className="pill amber">connect a wallet first</span>
          )}
        </Row>
        <Row label="Platform fee">
          <b>{(PLATFORM_MGMT_FEE_BPS / 100).toFixed(2)}%</b> management on new deposits{" "}
          <span className="muted small">(Accountant.platformFee = {PLATFORM_MGMT_FEE_BPS} bps)</span>
        </Row>
      </div>

      <details className="rv-details">
        <summary>
          <span className="chev">{I.chev}</span>
          x402 payment request
          <span className="pill purple">HTTP 402 · agent-triggered deploy</span>
        </summary>
        <div className="muted small" style={{ margin: "10px 0 8px" }}>
          On <b>Pay & Deploy</b>, your wallet pays ${FEE_USDC} USDC to{" "}
          <span className="mono">{short(LUCIDLY_TREASURY)}</span> on {chainCfg?.name || primaryChain}. An
          x402 agent verifies the payment and calls the local Lucidly MCP with these params.
        </div>
        <pre className="codeblock" style={{ maxHeight: 200, overflow: "auto" }}>
          {JSON.stringify(x402, null, 2)}
        </pre>
      </details>

      <div className="rv-cost">
        <div className="rv-cost-grid">
          <div>
            <div className="muted small">Creation fee</div>
            <div className="rv-cost-v">${FEE_USDC}</div>
          </div>
          <div>
            <div className="muted small">Bootstrap</div>
            <div className="rv-cost-v">${amount}</div>
          </div>
          <div>
            <div className="muted small">Gas</div>
            <div className="rv-cost-v" style={{ color: "var(--green)" }}>covered</div>
          </div>
        </div>
        <div className="rv-total">
          <div className="muted small">Total you pay</div>
          <div className="rv-total-v">${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC</div>
        </div>
      </div>

      <div className="demo-note">
        <b>Preview build.</b> The on-platform deployer launches when Lucidly Pro goes live; this flow
        is the production design. To deploy a real vault today, use{" "}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            closeCreate();
            go("deploy");
          }}
        >
          Self-deploy (CLI)
        </a>
        . Same contracts, identical wiring, your keys, your gas.
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rv-row">
      <div className="rv-k">{label}</div>
      <div className="rv-v">{children}</div>
    </div>
  );
}

/* ---------------- Deploy animation ---------------- */
function DeployProgress({
  basics,
  strategyCount,
  onClose,
  go,
}: {
  basics: Basics;
  strategyCount: number;
  onClose: () => void;
  go: ReturnType<typeof useApp>["go"];
}) {
  const nChains = basics.chains.length;
  const plural = nChains === 1 ? "" : "s";
  const steps = [
    `Awaiting $${FEE_USDC} USDC + bootstrap payment from your wallet → ${short(LUCIDLY_TREASURY)}`,
    `x402 agent on this device verifies the on-chain payment receipt`,
    `Local Lucidly MCP invokes lucidly_vault_deploy on ${nChains} chain${plural} (CREATE2, same address everywhere)`,
    `Wiring LayerZero teller to share OFT bridges between chain${plural}`,
    `Granting roles: OWNER → Lucidly Treasury address, STRATEGIST → your wallet`,
    `Seeding the Merkle root with your ${strategyCount} selected polic${strategyCount === 1 ? "y" : "ies"}`,
    `Setting Accountant: ${(PLATFORM_MGMT_FEE_BPS / 100).toFixed(2)}% platform mgmt fee → Lucidly Treasury`,
    `Configuring AtomicQueue + redeem solver`,
    `Depositing your bootstrap into the new vault and adding it to your dashboard`,
  ];
  const [completed, setCompleted] = useState(0);
  const finished = completed >= steps.length;

  useEffect(() => {
    if (finished) return;
    const id = window.setTimeout(() => setCompleted((c) => c + 1), 520);
    return () => window.clearTimeout(id);
  }, [completed, finished]);

  const pct = Math.round((Math.min(completed, steps.length) / steps.length) * 100);

  return (
    <>
      <div className="dp-head">
        <div className="dp-title">{finished ? "Deploy complete" : "Deploying your vault…"}</div>
        <div className="dp-pct">{pct}%</div>
      </div>
      <div className="dp-bar">
        <div className="dp-bar-fill" style={{ width: pct + "%" }} />
      </div>
      <div className="dp-steps">
        {steps.map((s, i) => {
          const done = i < completed;
          const active = i === completed && !finished;
          return (
            <div key={i} className={"dp-step " + (done ? "done" : active ? "active" : "todo")}>
              <span className="dp-mark">{done ? I.check : active ? I.spinner : <span className="dp-dot" />}</span>
              <span>{s}</span>
            </div>
          );
        })}
      </div>
      {finished && (
        <>
          <div className="demo-note" style={{ marginTop: 14 }}>
            <b>Preview complete.</b> In production the x402 agent watches{" "}
            <span className="mono">{short(LUCIDLY_TREASURY)}</span>, verifies your ${FEE_USDC} USDC
            payment receipt, then triggers the local Lucidly MCP's{" "}
            <span className="mono">lucidly_vault_deploy</span> plus role / root / teller wiring tools.
            The deployed vault shows up in your dashboard under STRATEGIST. Owner is the Lucidly
            Treasury address, which also collects the {(PLATFORM_MGMT_FEE_BPS / 100).toFixed(2)}%
            platform management fee. Until the live deployer ships you can also use the Self-deploy
            (CLI) path. The wiring, safety guards, and Merkle root seeding are identical.
          </div>
          <div className="modalfoot" style={{ padding: "14px 0 0", borderTop: "none" }}>
            <div className="grow" />
            <button className="btn ghost" onClick={() => { onClose(); go("deploy"); }}>
              View self-deploy commands
            </button>
            <button className="btn" onClick={() => { onClose(); go("vaults"); }}>
              Back to Vaults
            </button>
          </div>
        </>
      )}
    </>
  );
}
