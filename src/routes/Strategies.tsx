import { useApp } from "../state/AppContext";
import { short } from "../lib/format";
import { ErrorBanner, LiveNote, Loading } from "../components/ui";

export function Strategies() {
  const { activeVault, live, go } = useApp();
  if (live.error) return <ErrorBanner />;
  if (!live.loaded || !live.data || !activeVault) return <Loading />;
  const v = activeVault;
  const d = live.data;
  return (
    <>
      <LiveNote />
      <h2 className="sec">Manage root · live</h2>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
        <div>
          <div className="muted small">Root (manager.manageRoot(strategist))</div>
          <div className="addr">{d.root}</div>
        </div>
        <div>
          <div className="muted small">Strategist</div>
          <div className="mono">{short(v.strategist)}</div>
        </div>
        <div>
          <div className="muted small">Status</div>
          <div style={{ fontWeight: 700, color: d.rootSeeded ? "var(--green)" : "var(--amber)" }}>
            {d.rootSeeded ? "seeded" : "empty"}
          </div>
        </div>
        <div className="grow" />
        <button className="btn ghost sm" onClick={() => go("library")}>
          ＋ Add a strategy from Library
        </button>
      </div>
      {d.rootSeeded ? (
        <div className="interp" style={{ marginTop: 14 }}>
          This vault has a non-zero manage root. Leaves are off-chain (built by{" "}
          <span className="mono">@lucidly/sdk</span>) and proofs are verified against this root
          on-chain.
        </div>
      ) : (
        <div className="card" style={{ marginTop: 14, borderColor: "#ead9a8" }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>No strategies whitelisted yet</div>
          <div className="muted small">
            Root is <span className="mono">0x000…000</span>. Pick from the{" "}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                go("library");
              }}
            >
              Strategy Library
            </a>{" "}
            or request a new policy, and Lucidly governance (vault OWNER) adds it to the root.
          </div>
        </div>
      )}
      <h2 className="sec">How execution is gated</h2>
      <div className="card">
        <div className="codeblock">
          policy =
          keccak256(abi.encodePacked(decoder, target, valueIsNonZero, selector,
          packedArgumentAddresses))
        </div>
        <div className="muted small" style={{ marginTop: 8 }}>
          The decoder forces recipients &amp; onBehalfOf to the vault, so an approved call can never
          redirect funds. (On-chain this is technically a Merkle <i>leaf</i>; we call it a{" "}
          <i>policy</i> in the UI for clarity.)
        </div>
      </div>
    </>
  );
}
