import { useState, type ReactNode } from "react";
import type { Alert } from "../types";
import { useApp } from "../state/AppContext";

/** Inline "copy" affordance that copies text and shows a toast. */
export function CopyButton({ text }: { text: string }) {
  const { toast } = useApp();
  return (
    <span
      className="copy"
      onClick={() => navigator.clipboard.writeText(text).then(() => toast("Copied"))}
    >
      copy
    </span>
  );
}

export function Skeleton() {
  return <span className="skel" />;
}

export function Kpi({ label, num, sub }: { label: string; num: ReactNode; sub?: ReactNode }) {
  return (
    <div className="card kpi">
      <div className="lbl">{label}</div>
      <div className="num">{num}</div>
      <div className="sub">{sub || ""}</div>
    </div>
  );
}

export function Badge({ name, ok }: { name: string; ok: boolean }) {
  return (
    <span className={`badge ${ok ? "ok" : "bad"}`}>
      <span className="d" />
      {name}: {ok ? "live" : "paused"}
    </span>
  );
}

export function AlertRow({ alert }: { alert: Alert }) {
  return (
    <div className={`alert ${alert.level}`}>
      <span className="lv">{alert.level.toUpperCase()}</span>
      <span>
        <b className="mono" style={{ color: "var(--muted)" }}>
          {alert.code}
        </b>
        &nbsp;&nbsp;{alert.msg}
      </span>
    </div>
  );
}

export function Loading() {
  return (
    <div className="card">
      <Skeleton /> <span className="muted small">Reading live state…</span>
    </div>
  );
}

/** RPC error banner with a field to paste a working provider endpoint. */
export function ErrorBanner() {
  const { live, setRpcUrl } = useApp();
  const [val, setVal] = useState(live.rpcUrl);
  return (
    <>
      <div className="banner">
        <span>
          ⚠ RPC error ({live.error}). Many public RPCs block browser CORS, so paste a provider endpoint:
        </span>
        <input value={val} onChange={(e) => setVal(e.target.value)} />
        <button className="btn sm" onClick={() => setRpcUrl(val)}>
          Use
        </button>
      </div>
      <div className="muted small">
        No data is shown unless it is read live from chain. Nothing here is mocked.
      </div>
    </>
  );
}

/** Event-flow summary card (Overview + Monitor). */
export function FlowsCard() {
  const { live } = useApp();
  const f = live.flows;
  if (!f)
    return (
      <div className="card">
        <Skeleton /> <span className="muted small">scanning events…</span>
      </div>
    );
  if (!f.ok)
    return (
      <div className="card">
        <div className="muted small">
          Event history unavailable ({f.err || "range limit"}). Connect a provider RPC for full
          history.
        </div>
      </div>
    );
  const rows: [string, number][] = [
    ["Deposits", f.deposits],
    ["Withdrawals", f.withdrawals],
    ["Queue requests", f.reqs],
    ["Queue fills", f.fills],
  ];
  return (
    <div className="card" style={{ padding: "4px 14px" }}>
      {rows.map((r) => (
        <div
          key={r[0]}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "7px 0",
            borderBottom: "1px solid var(--line)",
          }}
        >
          <span className="pill blue">{r[0]}</span>
          <div style={{ flex: 1 }} />
          <b>{r[1]}</b>
        </div>
      ))}
    </div>
  );
}

export function LiveNote() {
  const { live, activeVault } = useApp();
  if (!activeVault) return null;
  return (
    <div className="muted small" style={{ marginBottom: 6 }}>
      Read-only via <span className="mono">{live.rpcUrl}</span> · block{" "}
      {live.block?.toLocaleString() || "-"} · updated{" "}
      {live.lastRefresh ? live.lastRefresh.toLocaleTimeString() : "-"} ·{" "}
      <a
        href={`${activeVault.explorer}/address/${activeVault.contracts.vault}`}
        target="_blank"
        rel="noopener"
      >
        vault on explorer ↗
      </a>
    </div>
  );
}
