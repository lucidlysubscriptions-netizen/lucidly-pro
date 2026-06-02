import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import { useApp } from "../state/AppContext";
import { fmtUnits } from "../lib/format";
import { computeAlerts } from "../lib/alerts";
import { AlertRow, Badge, ErrorBanner, FlowsCard, Kpi, LiveNote, Loading } from "../components/ui";

export function Monitor() {
  const { activeVault, live } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const flows = live.flows;

  useEffect(() => {
    const ctx = canvasRef.current;
    if (!ctx || !flows || !flows.ok) return;
    chartRef.current?.destroy();
    chartRef.current = new Chart(ctx, {
      type: "bar",
      data: {
        labels: ["Deposits", "Withdrawals", "Queue req", "Queue fills"],
        datasets: [
          {
            data: [flows.deposits, flows.withdrawals, flows.reqs, flows.fills],
            backgroundColor: ["#2c8e5e", "#dc2626", "#7f56d9", "#b7791f"],
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { ticks: { precision: 0, color: "#5a5a6b" }, grid: { color: "#e7e4f3" } },
          x: { ticks: { color: "#5a5a6b" }, grid: { display: false } },
        },
      },
    });
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [flows]);

  if (live.error) return <ErrorBanner />;
  if (!live.loaded || !live.data || !activeVault) return <Loading />;
  const v = activeVault;
  const d = live.data;
  const hasChart = flows?.ok;

  return (
    <>
      <LiveNote />
      <div style={{ display: "flex", alignItems: "center" }}>
        <h2 className="sec" style={{ marginTop: 4 }}>
          Monitor · read-only, live
        </h2>
        <div className="grow" />
      </div>
      <div className="grid g4">
        <Kpi label="NAV" num={fmtUnits(d.rate, d.decimals, 6)} sub={`±${(d.acc.upper - 10000) / 100}% bounds`} />
        <Kpi label="AUM" num={`${fmtUnits(d.aum, d.decimals, 2)} ${v.baseAsset}`} />
        <Kpi label="Supply" num={fmtUnits(d.supply, d.decimals, 2)} sub={d.symbol} />
        <Kpi label="Fees owed" num={fmtUnits(d.acc.feesOwed, d.decimals, 2)} sub={v.baseAsset} />
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <div className="card">
          <div style={{ fontWeight: 600, marginBottom: 10 }}>Flows since deploy</div>
          {hasChart ? <canvas ref={canvasRef} height={150} /> : <FlowsCard />}
        </div>
        <div>
          <div className="card" style={{ marginBottom: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Badge name="Accountant" ok={!d.acc.paused} />
            <Badge name="Teller" ok={!d.tellerPaused} />
            <Badge name="Queue" ok={!d.queuePaused} />
          </div>
          <div
            className="muted small"
            style={{ textTransform: "uppercase", letterSpacing: ".04em", margin: "0 0 8px" }}
          >
            Alerts
          </div>
          {computeAlerts(d, v.baseAsset).map((a) => (
            <AlertRow key={a.code} alert={a} />
          ))}
        </div>
      </div>
    </>
  );
}
