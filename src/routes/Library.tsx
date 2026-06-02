import { useState } from "react";
import type { Strategy } from "../types";
import { useModals } from "../state/ModalContext";
import { CATEGORIES } from "../data/constants";
import { STRATEGY_LIBRARY, FAMILY_LABELS } from "../data/strategyLibrary";

const PER_GROUP = 48;

const ic = {
  policies: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
    </svg>
  ),
  families: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5M3 18l9 5 9-5" />
    </svg>
  ),
  chains: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 12a3 3 0 0 1 3-3h3a3 3 0 1 1 0 6h-1.5M15 12a3 3 0 0 1-3 3H9a3 3 0 1 1 0-6h1.5" />
    </svg>
  ),
  categories: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
    </svg>
  ),
  chev: (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4 12 5 5L20 6" />
    </svg>
  ),
};

/** Per-category icon + color, for instant visual scanning of the wall of policies. */
const CAT: Record<string, { bg: string; fg: string; icon: JSX.Element }> = {
  Lending: {
    bg: "#e9e9fb", fg: "#4f46e5",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9.5 12 4l9 5.5M5 10v8M19 10v8M9 10v8M15 10v8M3 21h18" /></svg>,
  },
  Stables: {
    bg: "var(--green-tint)", fg: "var(--green)",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M14.5 9.2a2.4 2.4 0 0 0-2.5-1.4c-1.5 0-2.5.8-2.5 1.9s1 1.6 2.5 1.9 2.5.8 2.5 1.9-1 1.9-2.5 1.9a2.4 2.4 0 0 1-2.5-1.4M12 6.2v1.6M12 16.2v1.6" /></svg>,
  },
  Swaps: {
    bg: "var(--accent-tint)", fg: "var(--accent)",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 4l3 3-3 3M20 7H8M7 20l-3-3 3-3M4 17h12" /></svg>,
  },
  Approvals: {
    bg: "#eef0f3", fg: "#64748b",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /><path d="m9 12 2 2 4-4" /></svg>,
  },
  Bridging: {
    bg: "#fbeedd", fg: "#b4690e",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17V9M21 17V9M3 12c4-3 14-3 18 0M3 17h18" /></svg>,
  },
  Admin: {
    bg: "#e2f0f3", fg: "#0e7490",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 6h14M5 12h14M5 18h14" /><circle cx="9" cy="6" r="2" fill="currentColor" stroke="none" /><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" /><circle cx="8" cy="18" r="2" fill="currentColor" stroke="none" /></svg>,
  },
};
const catStyle = (c: string) => CAT[c] || { bg: "var(--inset)", fg: "var(--muted)", icon: ic.policies };

function PolicyCard({ s }: { s: Strategy }) {
  const { openCreate } = useModals();
  const cs = catStyle(s.category);
  return (
    <button className="pol-card" onClick={() => openCreate([s.id])} aria-label={`Use policy ${s.name} in a new vault`}>
      <span className="pol-ico" style={{ background: cs.bg, color: cs.fg }} aria-hidden="true">
        {cs.icon}
      </span>
      <span className="pol-body">
        <span className="pol-head">
          <span className="pol-name">{s.name}</span>
          <span className="pol-chev" aria-hidden="true">{ic.chev}</span>
        </span>
        <span className="pol-meta">
          <span className="pol-proto">{s.protocol}</span>
          <span className="sep">·</span>
          <span>{s.chain}</span>
          <span className="pol-audit" title="Audited">{ic.check}</span>
        </span>
        {s.assets.length ? (
          <span className="pol-assets">
            {s.assets.slice(0, 4).map((a) => (
              <span key={a} className="pol-tag">{a}</span>
            ))}
          </span>
        ) : null}
      </span>
    </button>
  );
}

export function Library() {
  const { openRequest } = useModals();
  const [groupBy, setGroupBy] = useState<"family" | "category">("family");
  const [libChain, setLibChain] = useState("all");
  const [libCategory, setLibCategory] = useState("all");
  const [libSearch, setLibSearch] = useState("");

  const q = libSearch.trim().toLowerCase();
  const list = STRATEGY_LIBRARY.filter(
    (s) =>
      (libChain === "all" || s.chain === libChain) &&
      (libCategory === "all" || s.category === libCategory) &&
      (!q ||
        s.name.toLowerCase().includes(q) ||
        s.protocol.toLowerCase().includes(q) ||
        s.assets.some((a) => a.toLowerCase().includes(q))),
  );

  const families = Object.entries(FAMILY_LABELS);
  const chains = [...new Set(STRATEGY_LIBRARY.map((s) => s.chain))].sort();
  const present = [...new Set(STRATEGY_LIBRARY.map((s) => s.category))];
  const cats = [
    ...CATEGORIES.filter((c) => present.includes(c)),
    ...present.filter((c) => !CATEGORIES.includes(c as (typeof CATEGORIES)[number])),
  ];
  const countBy = (key: "category" | "chain", v: string) =>
    STRATEGY_LIBRARY.filter((s) => s[key] === v).length;

  const filtered = libChain !== "all" || libCategory !== "all" || q !== "";

  let groups: [string, Strategy[]][];
  if (groupBy === "category") {
    groups = cats
      .map((c) => [c, list.filter((s) => s.category === c)] as [string, Strategy[]])
      .filter((g) => g[1].length);
  } else {
    groups = Object.keys(FAMILY_LABELS)
      .map((f) => [FAMILY_LABELS[f], list.filter((s) => s.family === f)] as [string, Strategy[]])
      .filter((g) => g[1].length);
  }

  const resetFilters = () => {
    setLibChain("all");
    setLibCategory("all");
    setLibSearch("");
  };

  return (
    <>
      <h1>Strategy Library</h1>
      <p className="lede">
        Whitelisted, audited policies you can compose into a vault. Each is a Merkle-gated call, so a
        strategist or agent physically cannot execute anything outside this list.
      </p>

      <div className="vh-stats" style={{ marginTop: 16 }}>
        <div className="vh-stat">
          <div className="ico acc">{ic.policies}</div>
          <div className="txt">
            <div className="v">{STRATEGY_LIBRARY.length.toLocaleString()}</div>
            <div className="l">Policies</div>
          </div>
        </div>
        <div className="vh-stat">
          <div className="ico">{ic.families}</div>
          <div className="txt">
            <div className="v">{families.length}</div>
            <div className="l">Strategy families</div>
          </div>
        </div>
        <div className="vh-stat">
          <div className="ico">{ic.chains}</div>
          <div className="txt">
            <div className="v">{chains.length}</div>
            <div className="l">Chains</div>
          </div>
        </div>
        <div className="vh-stat">
          <div className="ico grn">{ic.check}</div>
          <div className="txt">
            <div className="v">100%</div>
            <div className="l">Audited</div>
          </div>
        </div>
      </div>

      <div className="lib-toolbar">
        <div className="lib-tbar-top">
          <div className="vh-searchwrap" style={{ flex: 1 }}>
            <span className="si">{ic.search}</span>
            <input
              className="vh-search"
              style={{ width: "100%" }}
              placeholder="Search policies, protocols, assets…"
              aria-label="Search policies"
              value={libSearch}
              onChange={(e) => setLibSearch(e.target.value)}
            />
          </div>
          <div className="seg" role="group" aria-label="Group by">
            <span className="seg-cap">Group</span>
            <button className={groupBy === "family" ? "on" : ""} onClick={() => setGroupBy("family")}>
              Family
            </button>
            <button className={groupBy === "category" ? "on" : ""} onClick={() => setGroupBy("category")}>
              Category
            </button>
          </div>
          <button className="btn ghost" onClick={openRequest}>
            ＋ Request policy
          </button>
        </div>

        <div className="facet">
          <span className="flabel">Category</span>
          <button className={"fchip" + (libCategory === "all" ? " on" : "")} onClick={() => setLibCategory("all")}>
            All <span className="ct">{STRATEGY_LIBRARY.length}</span>
          </button>
          {cats.map((c) => (
            <button key={c} className={"fchip" + (libCategory === c ? " on" : "")} onClick={() => setLibCategory(c)}>
              {c} <span className="ct">{countBy("category", c)}</span>
            </button>
          ))}
        </div>

        <div className="facet">
          <span className="flabel">Chain</span>
          <button className={"fchip" + (libChain === "all" ? " on" : "")} onClick={() => setLibChain("all")}>
            All
          </button>
          {chains.map((c) => (
            <button key={c} className={"fchip" + (libChain === c ? " on" : "")} onClick={() => setLibChain(c)}>
              {c} <span className="ct">{countBy("chain", c)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="lib-results">
        <span className="muted small">
          Showing <b style={{ color: "var(--txt)" }}>{list.length.toLocaleString()}</b> of{" "}
          {STRATEGY_LIBRARY.length.toLocaleString()} · grouped by {groupBy}
        </span>
        {filtered ? (
          <a
            href="#"
            className="small"
            onClick={(e) => {
              e.preventDefault();
              resetFilters();
            }}
          >
            Clear filters
          </a>
        ) : null}
      </div>

      {list.length === 0 ? (
        <div className="vault-empty sm">
          <p>
            No policies match these filters.{" "}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                resetFilters();
              }}
            >
              Clear filters
            </a>
          </p>
        </div>
      ) : (
        groups.map(([label, items]) => (
          <div key={label} className="lib-group">
            <div className="lib-group-head">
              <h2 className="sec">{label}</h2>
              <span className="muted small">
                {items.length.toLocaleString()} {items.length === 1 ? "policy" : "policies"}
              </span>
            </div>
            <div className="pol-grid">
              {items.slice(0, PER_GROUP).map((s) => (
                <PolicyCard key={s.id} s={s} />
              ))}
            </div>
            {items.length > PER_GROUP ? (
              <p className="muted small lib-more">
                + {(items.length - PER_GROUP).toLocaleString()} more in this group — search or filter to narrow.
              </p>
            ) : null}
          </div>
        ))
      )}

      <div className="interp" style={{ marginTop: 24 }}>
        <b>How whitelisting works.</b> Each policy is a Merkle-gated entry:{" "}
        <code>policy = keccak256(decoder, target, selector, packedArgs)</code>. The decoder forces
        recipients/onBehalfOf to your vault, so an approved call can never redirect funds. Need a
        strategy that isn't here?{" "}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            openRequest();
          }}
        >
          Request a new policy →
        </a>{" "}
        (standard turnaround is 24 hours).
      </div>
    </>
  );
}
