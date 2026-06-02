import { useApp } from "../state/AppContext";
import { fmtUnits } from "../lib/format";
import { computeAlerts } from "../lib/alerts";
import {
  AlertRow,
  Badge,
  ErrorBanner,
  FlowsCard,
  Kpi,
  LiveNote,
  Loading,
} from "../components/ui";
import { Vaults } from "./Vaults";

export function Overview() {
  const { activeVault, live } = useApp();
  if (!activeVault) return <Vaults />;
  if (live.error) return <ErrorBanner />;
  if (!live.loaded || !live.data) return <Loading />;
  const v = activeVault;
  const d = live.data;
  return (
    <>
      <LiveNote />
      <h2 className="sec">Key metrics · live</h2>
      <div className="grid g4">
        <Kpi label="NAV / share" num={`${fmtUnits(d.rate, d.decimals, 6)} ${v.baseAsset}`} sub="accountant.getRate()" />
        <Kpi label="AUM" num={`${fmtUnits(d.aum, d.decimals, 2)} ${v.baseAsset}`} sub="supply × rate" />
        <Kpi label="Shares outstanding" num={`${fmtUnits(d.supply, d.decimals, 2)} ${d.symbol}`} sub="totalSupply()" />
        <Kpi label="USDC held by vault" num={`${fmtUnits(d.usdcBacking, 6, 2)} USDC`} sub="free redemption liquidity" />
      </div>
      <h2 className="sec">Health · live</h2>
      <div className="card" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Badge name="Accountant" ok={!d.acc.paused} />
        <Badge name="Teller" ok={!d.tellerPaused} />
        <Badge name="Queue" ok={!d.queuePaused} />
        <span className={`badge ${d.rootSeeded ? "ok" : "amber"}`}>
          <span className="d" />
          Manage root {d.rootSeeded ? "seeded" : "empty (seedMode: none)"}
        </span>
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <div>
          <h2 className="sec">Alerts</h2>
          {computeAlerts(d, v.baseAsset).map((a) => (
            <AlertRow key={a.code} alert={a} />
          ))}
        </div>
        <div>
          <h2 className="sec">Activity</h2>
          <FlowsCard />
        </div>
      </div>
    </>
  );
}
