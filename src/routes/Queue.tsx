import { useState, type ReactNode } from "react";
import { useApp } from "../state/AppContext";
import { fmtUnits } from "../lib/format";
import { readUserAtomicRequest } from "../lib/rpc";
import { Badge, CopyButton, ErrorBanner, LiveNote, Loading, Skeleton } from "../components/ui";

const CMD_REQUEST = "lucidly-cli queue request USDC <shares> --price 0.999 --deadline 3600";
const CMD_SOLVE = "lucidly-cli queue solve USDC <holder> --min-out 0.99";

export function Queue() {
  const { activeVault, live } = useApp();
  const [user, setUser] = useState("");
  const [result, setResult] = useState<ReactNode>(null);

  if (live.error) return <ErrorBanner />;
  if (!live.loaded || !live.data || !activeVault) return <Loading />;
  const v = activeVault;
  const d = live.data;
  const c = v.contracts;

  async function lookup() {
    if (!/^0x[0-9a-fA-F]{40}$/.test(user.trim())) {
      setResult(<span className="muted small">Enter a valid address.</span>);
      return;
    }
    setResult(<Skeleton />);
    try {
      const r = await readUserAtomicRequest(v, user.trim());
      if (r.amount === 0n) {
        setResult(<div className="interp">No open request for this holder (offerAmount = 0).</div>);
        return;
      }
      const liveReq = r.deadline > Math.floor(Date.now() / 1000);
      setResult(
        <div className="card" style={{ padding: 12 }}>
          <div>
            <b>
              {fmtUnits(r.amount, d.decimals, 2)} {d.symbol}
            </b>{" "}
            → USDC @ {fmtUnits(r.price, 6, 6)}/share
          </div>
          <div className="muted small" style={{ marginTop: 4 }}>
            deadline {new Date(r.deadline * 1000).toLocaleString()} ·{" "}
            {liveReq ? (
              <span style={{ color: "var(--green)" }}>live</span>
            ) : (
              <span style={{ color: "var(--red)" }}>expired</span>
            )}
            {r.inSolve ? " · in solve" : ""}
          </div>
        </div>,
      );
    } catch (e) {
      setResult(<span className="muted small">Lookup failed: {(e as Error).message}</span>);
    }
  }

  return (
    <>
      <LiveNote />
      <h2 className="sec">AtomicQueue · live</h2>
      <div className="card" style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
        <div>
          <div className="muted small">Queue</div>
          <div className="addr">{c.queue}</div>
        </div>
        <div>
          <div className="muted small">Redeem solver</div>
          <div className="addr">{c.redeemSolver}</div>
        </div>
        <div>
          <div className="muted small">Status</div>
          <Badge name="Queue" ok={!d.queuePaused} />
        </div>
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Check a holder's request</div>
          <div className="muted small" style={{ marginBottom: 10 }}>
            Live <span className="mono">getUserAtomicRequest(user, vault, USDC)</span>.
          </div>
          <div className="field">
            <input
              placeholder="0x holder address"
              value={user}
              onChange={(e) => setUser(e.target.value)}
            />
          </div>
          <button className="btn sm" onClick={lookup}>
            Look up live
          </button>
          <div style={{ marginTop: 12 }}>{result}</div>
        </div>
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Post / solve (real CLI commands)</div>
          <div className="codeblock">
            <CopyButton text={CMD_REQUEST} />
            {CMD_REQUEST}
          </div>
          <div className="codeblock">
            <CopyButton text={CMD_SOLVE} />
            {CMD_SOLVE}
          </div>
          <div className="interp">
            Instant Teller withdrawal works when the vault holds free {v.baseAsset} (
            <b>{fmtUnits(d.usdcBacking, 6, 2)} USDC</b> currently); the queue covers illiquid vaults.
          </div>
        </div>
      </div>
    </>
  );
}
