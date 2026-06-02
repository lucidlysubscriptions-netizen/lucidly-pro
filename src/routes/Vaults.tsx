import { useEffect, useState } from "react";
import type { Vault } from "../types";
import { useApp } from "../state/AppContext";
import { useModals } from "../state/ModalContext";
import { fmtUnits, short } from "../lib/format";
import { QUICK_PICKS, auditedCount } from "../data/strategyLibrary";

const svg = {
  vaults: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="12" cy="12" r="4" /><path d="M12 8v.01M12 16v.01" />
    </svg>
  ),
  tvl: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="M14.5 9a2.5 2.5 0 0 0-2.5-1.5c-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2A2.5 2.5 0 0 1 9.5 15M12 6v1.5M12 16.5V18" />
    </svg>
  ),
  audited: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /><path d="m9 12 2 2 4-4" />
    </svg>
  ),
  positions: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M16 12h4M3 8h13" /><circle cx="16.5" cy="12" r="1" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
    </svg>
  ),
  chevron: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  ),
  grid: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  list: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
    </svg>
  ),
  spark: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
    </svg>
  ),
  chain: (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 12a3 3 0 0 1 3-3h3a3 3 0 1 1 0 6h-1.5M15 12a3 3 0 0 1-3 3H9a3 3 0 1 1 0-6h1.5" />
    </svg>
  ),
};

/** Shared per-vault display values (no data dropped, used by both card and row). */
function useVaultView(v: Vault) {
  const { wallet } = useApp();
  const m = v.metrics;
  const tvl = m?.ok ? (
    `$${fmtUnits(m.aum, m.decimals, 2)}`
  ) : m ? (
    <span className="muted">err</span>
  ) : (
    <span className="skel" />
  );
  const yours = !wallet ? (
    <span className="muted small">connect</span>
  ) : m?.ok && m.userShares && m.userShares > 0n ? (
    `${fmtUnits(m.userShares, m.decimals, 2)} ${m.symbol}`
  ) : (
    <span className="muted">-</span>
  );
  const status = !m?.ok ? (
    <span className="pill amber"><span className="pd" />offline</span>
  ) : m.paused ? (
    <span className="pill amber"><span className="pd" />paused</span>
  ) : (
    <span className="pill green"><span className="pd" />live</span>
  );
  const age = v.deployedAt
    ? Math.max(1, Math.round((Date.now() - new Date(v.deployedAt).getTime()) / 86400000))
    : null;
  const title = (m?.ok && m.name) || v.name;
  const symbol = m?.ok && m.symbol ? m.symbol : null;
  return { tvl, yours, status, age, title, symbol };
}

function VaultCard({ v }: { v: Vault }) {
  const { enterVault } = useApp();
  const { tvl, yours, status, age, title, symbol } = useVaultView(v);
  const open = () => enterVault(v.id);
  return (
    <div
      className="vcard"
      onClick={open}
      tabIndex={0}
      role="button"
      aria-label={`Open vault ${title}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
    >
      <div className="top">
        <div className="nm">
          {title}
          {symbol ? <span className="sym">{symbol}</span> : null}
        </div>
        {status}
      </div>
      <div className="desc">{v.description || "Tokenized DeFi strategy vault on Lucidly Pro."}</div>
      <div className="figs">
        <div className="fig">
          <div className="k">TVL</div>
          <div className="val num">{tvl}</div>
        </div>
        <div className="fig">
          <div className="k">APR</div>
          <div className="val num" title="APR needs NAV history (auto-computed after ~7 days of updates)">
            <span className="muted">-</span>
          </div>
        </div>
        <div className="fig">
          <div className="k">Your deposit</div>
          <div className="val num">{yours}</div>
        </div>
        <div className="fig">
          <div className="k">Chain</div>
          <div className="val" style={{ fontSize: 14 }}>
            {v.chainName}
            {age ? <span className="muted small" style={{ fontWeight: 400 }}> · {age}d</span> : null}
          </div>
        </div>
      </div>
      <div className="foot">
        <span className="strat" title={v.strategist}>
          by <span className="mono">{short(v.strategist)}</span>
        </span>
        <span className="go">
          Open <span className="chev">{svg.chevron}</span>
        </span>
      </div>
    </div>
  );
}

function VaultRow({ v }: { v: Vault }) {
  const { enterVault } = useApp();
  const { tvl, yours, status, age, title, symbol } = useVaultView(v);
  const open = () => enterVault(v.id);
  return (
    <tr
      className="vrow"
      onClick={open}
      tabIndex={0}
      role="button"
      aria-label={`Open vault ${title}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
    >
      <td className="name">
        <div>
          {title} {symbol ? <span className="muted small">({symbol})</span> : null} {status}
        </div>
        <div className="desc">{v.description || ""}</div>
      </td>
      <td>
        <span className="mono">{short(v.strategist)}</span>
      </td>
      <td className="num">{tvl}</td>
      <td>
        <span className="muted" title="APR needs NAV history (auto-computed after ~7 days of updates)">
          -
        </span>
      </td>
      <td className="num">{yours}</td>
      <td>
        {v.chainName}
        {age ? <div className="muted small">{age}d old</div> : null}
      </td>
      <td>
        <span className="chev">{svg.chevron}</span>
      </td>
    </tr>
  );
}

/** Token-style monogram per strategy, derived from its name, for visual identity. */
function qpGlyph(name: string): { char: string; bg: string; fg: string } {
  const n = name.toLowerCase();
  if (/dnhl|delta/.test(n)) return { char: "Δ", bg: "var(--accent-tint)", fg: "var(--accent)" };
  if (/btc/.test(n)) return { char: "₿", bg: "#fbeedd", fg: "#b4690e" };
  if (/eth/.test(n)) return { char: "Ξ", bg: "#e9e9fb", fg: "#4f46e5" };
  if (/usd|stable/.test(n)) return { char: "$", bg: "var(--green-tint)", fg: "var(--green)" };
  return { char: name.slice(0, 1).toUpperCase(), bg: "var(--accent-tint)", fg: "var(--accent)" };
}

function StrategySection() {
  const { go } = useApp();
  const { openCreate, openRequest } = useModals();
  return (
    <>
      <h2 className="sec" style={{ marginTop: 26 }}>
        Start from a popular strategy
      </h2>
      <p className="muted small" style={{ margin: "-4px 0 12px" }}>
        Pre-built bundles you can spin a new vault around in one click.{" "}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            go("library");
          }}
        >
          See all whitelisted policies →
        </a>
      </p>
      <div className="qp-grid">
        {QUICK_PICKS.slice(0, 4).map((qp) => {
          const g = qpGlyph(qp.name);
          const shown = qp.chains.length <= 2 ? qp.chains : qp.chains.slice(0, 1);
          const extra = qp.chains.length - shown.length;
          return (
            <button
              key={qp.id}
              className="qp-card"
              onClick={() => openCreate(qp.ids)}
              aria-label={`Start a vault with ${qp.name}`}
            >
              <div className="qp-top">
                <span className="qp-glyph" style={{ background: g.bg, color: g.fg }} aria-hidden="true">
                  {g.char}
                </span>
                <div className="qp-id">
                  <div className="qp-name">{qp.name}</div>
                  <div className="qp-sub">
                    {qp.ids.length} {qp.ids.length === 1 ? "policy" : "policies"}
                  </div>
                </div>
                <span className={"pill " + (qp.featured ? "purple" : "green")}>
                  {qp.featured ? "featured" : "audited"}
                </span>
              </div>
              <div className="qp-desc" title={qp.description}>
                {qp.description}
              </div>
              <div className="qp-foot">
                <div className="qp-chains">
                  {shown.map((c) => (
                    <span key={c} className="qp-chip">
                      {c}
                    </span>
                  ))}
                  {extra > 0 ? <span className="qp-chip">+{extra}</span> : null}
                </div>
                <span className="qp-go">
                  Start vault <span className="chev">{svg.chevron}</span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
      <p className="muted small" style={{ marginTop: 14 }}>
        Want a strategy not listed?{" "}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            openRequest();
          }}
        >
          Request a new policy →
        </a>{" "}
        (Lucidly Strategies reviews and audits within 24 hours.)
      </p>
    </>
  );
}

export function Vaults() {
  const { vaults, wallet, loadAllVaults, totalTvlString } = useApp();
  const { openCreate } = useModals();
  const [vaultFilter, setVaultFilter] = useState<"all" | "yours">("all");
  const [vaultSearch, setVaultSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");

  useEffect(() => {
    loadAllVaults();
  }, [loadAllVaults]);

  const loaded = vaults.every((v) => v.metrics);
  const totalTvl = loaded ? totalTvlString() : null;
  const userVaultCount = wallet
    ? vaults.filter((v) => v.metrics?.ok && v.metrics.userShares && v.metrics.userShares > 0n).length
    : 0;

  let list = vaults.slice();
  if (vaultFilter === "yours")
    list = list.filter((v) => v.metrics?.ok && v.metrics.userShares && v.metrics.userShares > 0n);
  if (vaultSearch.trim()) {
    const q = vaultSearch.toLowerCase();
    list = list.filter(
      (v) =>
        (v.name || "").toLowerCase().includes(q) ||
        v.strategist.toLowerCase().includes(q) ||
        v.contracts.vault.toLowerCase().includes(q),
    );
  }
  list.sort((a, b) => {
    const A = (a.metrics?.ok && a.metrics.aum) || 0n;
    const B = (b.metrics?.ok && b.metrics.aum) || 0n;
    return A > B ? -1 : A < B ? 1 : 0;
  });

  const isEmpty = vaults.length === 0;

  return (
    <>
      <div className="vh-head">
        <div className="vh-headrow">
          <div>
            <h1>Lucidly Pro Vaults</h1>
            <p className="lede">
              Tokenized DeFi strategies on EVM. Merkle-gated execution, AtomicQueue redemptions,
              owned by the Lucidly Treasury address. Pick one to deposit, or launch your own.
            </p>
          </div>
          <button className="btn lg" onClick={() => openCreate()}>
            ＋ Create vault
          </button>
        </div>
        <div className="vh-stats">
            <div className="vh-stat">
              <div className="ico">{svg.vaults}</div>
              <div className="txt">
                <div className="v">{vaults.length}</div>
                <div className="l">Vault{vaults.length === 1 ? "" : "s"}</div>
              </div>
            </div>
            <div className="vh-stat">
              <div className="ico acc">{svg.tvl}</div>
              <div className="txt">
                <div className="v">{loaded ? "$" + totalTvl : <span className="skel" />}</div>
                <div className="l">Total TVL</div>
              </div>
            </div>
            <div className="vh-stat">
              <div className="ico grn">{svg.audited}</div>
              <div className="txt">
                <div className="v">{auditedCount()}</div>
                <div className="l">Audited strategies</div>
              </div>
            </div>
            <div className="vh-stat">
              <div className="ico">{svg.positions}</div>
              <div className="txt">
                <div className="v">{wallet ? userVaultCount : "-"}</div>
                <div className="l">Your positions</div>
              </div>
            </div>
          </div>
      </div>

      {isEmpty ? (
        <div className="vault-empty">
          <div className="ill">{svg.spark}</div>
          <h3>No vaults deployed yet</h3>
          <p>
            Lucidly Pro is ready, so be the first to launch. Pick a whitelisted strategy below and
            deploy it across your chosen chains via the LayerZero teller, or start from scratch.
          </p>
          <div className="acts">
            <button className="btn lg" onClick={() => openCreate()}>
              ＋ Create the first vault
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="vh-filters">
            <div className="seg">
              <button className={vaultFilter === "all" ? "on" : ""} onClick={() => setVaultFilter("all")}>
                All
              </button>
              <button className={vaultFilter === "yours" ? "on" : ""} onClick={() => setVaultFilter("yours")}>
                {wallet ? "Yours" : "Yours (connect)"}
              </button>
            </div>
            <div className="vh-searchwrap">
              <span className="si">{svg.search}</span>
              <input
                className="vh-search"
                placeholder="Search vaults, strategists, addresses…"
                aria-label="Search vaults"
                value={vaultSearch}
                onChange={(e) => setVaultSearch(e.target.value)}
              />
            </div>
            <div className="grow" />
            <span className="muted small">
              Sorted by TVL · {list.length} of {vaults.length}
            </span>
            <div className="viewtog" role="group" aria-label="View mode">
              <button
                className={view === "grid" ? "on" : ""}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                onClick={() => setView("grid")}
              >
                {svg.grid}
              </button>
              <button
                className={view === "list" ? "on" : ""}
                aria-label="List view"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
              >
                {svg.list}
              </button>
            </div>
          </div>

          {list.length === 0 ? (
            <div className="vault-empty sm">
              <p>
                No vaults match your filters.{" "}
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setVaultFilter("all");
                    setVaultSearch("");
                  }}
                >
                  Clear filters
                </a>
              </p>
            </div>
          ) : view === "grid" ? (
            <div className="vault-grid">
              {list.map((v) => (
                <VaultCard key={v.id} v={v} />
              ))}
            </div>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Vault</th>
                    <th>Strategist</th>
                    <th>TVL</th>
                    <th>APR</th>
                    <th>Your deposit</th>
                    <th>Chain</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {list.map((v) => (
                    <VaultRow key={v.id} v={v} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <StrategySection />
    </>
  );
}
